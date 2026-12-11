import type { VercelRequest, VercelResponse } from "@vercel/node";
import { checkRateLimit } from "./_rate_limit.js";
import {
  EVENT_NAMES,
  deviceFrom,
  isBot,
  normalizePath,
  recordEvent,
  sanitizeProps,
  visitorHash,
} from "./_telemetry.js";

/**
 * POST /api/track — the only public telemetry endpoint.
 *
 * Accepts the small set of event names the site actually emits. Unknown
 * names, oversized bodies and bot traffic are dropped rather than stored, so
 * this can't be used to wedge arbitrary text into the analytics tables.
 * Responds 204 even when storage is unavailable: a visitor shouldn't see a
 * failed beacon, and a missing database is not their problem.
 */

const MAX_BODY_BYTES = 2000;

function readPayload(req: VercelRequest): Record<string, unknown> {
  const body: unknown = req.body;
  if (body && typeof body === "object" && !Array.isArray(body) && !ArrayBuffer.isView(body)) {
    return body as Record<string, unknown>;
  }
  // sendBeacon may arrive as text or as an unparsed buffer depending on how the
  // platform reads the request; both carry the same little JSON object.
  let text = "";
  if (typeof body === "string") text = body;
  else if (ArrayBuffer.isView(body)) text = Buffer.from(body.buffer, body.byteOffset, body.byteLength).toString("utf8");
  if (!text || text.length > MAX_BODY_BYTES) return {};
  try {
    const parsed: unknown = JSON.parse(text);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) return parsed as Record<string, unknown>;
  } catch {
    return {};
  }
  return {};
}

function referrerHost(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const url = new URL(value.includes("://") ? value : `https://${value}`);
    return url.hostname.slice(0, 80) || null;
  } catch {
    return null;
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method not allowed" });
  }

  res.setHeader("Cache-Control", "no-store");

  // Generous and fail-open: a rate-limit outage must not take the site's own
  // instrumentation (or a page's loading time) down with it.
  if (!(await checkRateLimit(req, res, "telemetry", 240, 60))) return;

  const userAgent = String(req.headers["user-agent"] ?? "");
  if (isBot(userAgent)) return res.status(204).end();

  const payload = readPayload(req);
  const name = typeof payload.name === "string" ? payload.name : "";
  if (!EVENT_NAMES.has(name)) {
    return res.status(400).json({ error: "unknown event" });
  }

  const event = {
    name,
    path: normalizePath(payload.path),
    referrer: referrerHost(payload.referrer),
    device: deviceFrom(userAgent),
    visitor: visitorHash(req),
    props: sanitizeProps(payload.props),
  };

  if (process.env.POSTGRES_URL) {
    try {
      await recordEvent(event);
    } catch (err) {
      // Storage trouble is ours to notice, not the visitor's to experience.
      console.error("telemetry write failed", err);
    }
  }

  return res.status(204).end();
}
