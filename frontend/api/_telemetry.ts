import { createHash } from "node:crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { sql, isPermissionError } from "./_db.js";
import { getClientIp } from "./_rate_limit.js";

/**
 * Cookie-less product telemetry.
 *
 * Nothing here writes or reads a cookie, a localStorage key or a device ID.
 * A visitor is counted by hashing (daily salt + IP + user agent), so the hash
 * changes every day and cannot follow anyone across days, sessions or sites.
 * Only counts and event names land in Postgres — no emails, no free text.
 *
 * Two tables:
 *   analytics_events — page views and the handful of funnel events the
 *                      client sends through /api/track
 *   api_errors       — every 5xx the study API (and its siblings) produced,
 *                      so "the checker is down" is answerable after the fact
 *
 * Reads happen through /api/admin/analytics (Basic auth).
 */

export const EVENT_NAMES = new Set([
  "pageview",
  "cta_click",
  "form_start",
  "form_submit",
  "form_success",
  "form_error",
  "practice_start",
  "practice_answer",
  "practice_finish",
  "client_error",
  "web_vitals",
]);

const MAX_PROPS = 6;
const MAX_PROP_LENGTH = 60;
const MAX_PATH = 80;

/**
 * Paths arrive from the browser, so trim them to the site's own shape before
 * they become a row someone later reads in a report.
 */
export function normalizePath(value: unknown): string {
  const raw = typeof value === "string" ? value : "";
  const withoutQuery = raw.split(/[?#]/)[0].slice(0, MAX_PATH);
  if (!withoutQuery.startsWith("/") || !/^[A-Za-z0-9/._-]+$/.test(withoutQuery)) return "/";
  return withoutQuery;
}

export function sanitizeProps(raw: unknown): Record<string, string | number | boolean> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (Object.keys(clean).length >= MAX_PROPS) break;
    if (!/^[a-zA-Z][a-zA-Z0-9_]{0,20}$/.test(key)) continue;
    if (typeof value === "boolean") clean[key] = value;
    else if (typeof value === "number" && Number.isFinite(value)) clean[key] = value;
    else if (typeof value === "string" && value.trim()) {
      clean[key] = value.replace(/[\u0000-\u001f]/g, "").trim().slice(0, MAX_PROP_LENGTH);
    }
  }
  return clean;
}

export function deviceFrom(userAgent: string): string {
  if (/ipad|tablet|playbook|silk/i.test(userAgent)) return "tablet";
  if (/mobi|android|iphone/i.test(userAgent)) return "phone";
  return "desktop";
}

/** Bot and tooling traffic would swamp the counts; dropped at the door. */
export function isBot(userAgent: string): boolean {
  return !userAgent || /bot|crawler|spider|crawl|headless|lighthouse|monitor|preview|curl|wget|python-requests/i.test(userAgent);
}

/**
 * Daily-rotating visitor hash. Returns null when no salt is configured, in
 * which case events are still counted but never attributed to a visitor — the
 * safe default for a deployment that hasn't set TELEMETRY_SALT.
 */
export function visitorHash(req: VercelRequest): string | null {
  const salt = process.env.TELEMETRY_SALT;
  if (!salt) return null;
  const userAgent = String(req.headers["user-agent"] ?? "");
  const day = new Date().toISOString().slice(0, 10);
  return createHash("sha256").update(`${salt}|${day}|${getClientIp(req)}|${userAgent}`).digest("hex").slice(0, 16);
}

let ensured: Promise<void> | null = null;

export function ensureTelemetryTables(): Promise<void> {
  if (!ensured) {
    ensured = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS analytics_events (
          id BIGSERIAL PRIMARY KEY,
          name TEXT NOT NULL,
          path TEXT NOT NULL,
          referrer TEXT,
          device TEXT,
          visitor TEXT,
          props JSONB NOT NULL DEFAULT '{}'::jsonb,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `;
      await sql`CREATE INDEX IF NOT EXISTS analytics_events_created_idx ON analytics_events (created_at);`;
      await sql`CREATE INDEX IF NOT EXISTS analytics_events_name_idx ON analytics_events (name, created_at);`;
      await sql`
        CREATE TABLE IF NOT EXISTS api_errors (
          id BIGSERIAL PRIMARY KEY,
          route TEXT NOT NULL,
          method TEXT,
          status INTEGER,
          message TEXT,
          detail TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `;
      await sql`CREATE INDEX IF NOT EXISTS api_errors_created_idx ON api_errors (created_at);`;
      // Counts stay server-only; block public Supabase REST keys.
      await sql`ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;`;
      await sql`ALTER TABLE api_errors ENABLE ROW LEVEL SECURITY;`;
    })().catch((err) => {
      // A role that may write but not create can still use the tables.
      if (isPermissionError(err)) {
        console.warn("telemetry tables exist but cannot be created by this role; continuing");
        return;
      }
      ensured = null; // let the next request retry table creation
      throw err;
    });
  }
  return ensured;
}

export interface TelemetryEvent {
  name: string;
  path: string;
  referrer?: string | null;
  device?: string | null;
  visitor?: string | null;
  props?: Record<string, string | number | boolean>;
}

export async function recordEvent(event: TelemetryEvent): Promise<void> {
  await ensureTelemetryTables();
  await sql`
    INSERT INTO analytics_events (name, path, referrer, device, visitor, props)
    VALUES (${event.name}, ${event.path}, ${event.referrer ?? null}, ${event.device ?? null},
            ${event.visitor ?? null}, ${JSON.stringify(event.props ?? {})}::jsonb)
  `;
  // Keep the table bounded without a cron job: the occasional write also
  // clears anything past the retention window the privacy page promises.
  if (Math.random() < 0.02) {
    await sql`DELETE FROM analytics_events WHERE created_at < now() - interval '90 days'`;
    await sql`DELETE FROM api_errors WHERE created_at < now() - interval '90 days'`;
  }
}

async function sendAlert(error: {
  route: string;
  method?: string | null;
  status: number;
  message: string;
}): Promise<void> {
  const url = process.env.ALERT_WEBHOOK_URL;
  if (!url) return;
  try {
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: `Arthic API error: ${error.status} on ${error.route} (${error.method ?? "?"}): ${error.message}`,
      }),
      signal: AbortSignal.timeout(3000),
    });
  } catch (err) {
    console.error("alert webhook failed", err instanceof Error ? err.name : "unknown");
  }
}

export async function recordApiError(error: {
  route: string;
  method?: string | null;
  status: number;
  message: string;
  detail?: string | null;
}): Promise<void> {
  await ensureTelemetryTables();
  await sql`
    INSERT INTO api_errors (route, method, status, message, detail, created_at)
    VALUES (${error.route}, ${error.method ?? null}, ${error.status},
            ${error.message.slice(0, 300)}, ${(error.detail ?? "").slice(0, 1000) || null}, now())
  `;
  void sendAlert(error);
  if (Math.random() < 0.02) {
    await sql`DELETE FROM api_errors WHERE created_at < now() - interval '90 days'`;
  }
}

/**
 * Fire-and-forget wrapper for handlers: telemetry must never turn a working
 * request into a failing one, so every failure here is only logged.
 */
export function reportApiError(error: Parameters<typeof recordApiError>[0]): void {
  void recordApiError(error).catch((err) => {
    console.error("could not record api error", err);
  });
}

/**
 * Runs an API handler and records any failure for the admin report: both a
 * thrown error (which Vercel turns into a bare 500) and a handler that chose
 * to answer 5xx — a study-API outage is exactly the thing we want a record of.
 */
export async function guardApi(
  route: string,
  req: VercelRequest,
  res: VercelResponse,
  handler: () => Promise<unknown>,
): Promise<void> {
  try {
    await handler();
  } catch (error) {
    const err = error as Error;
    reportApiError({
      route,
      method: req.method,
      status: 500,
      message: err?.message ?? "unhandled error",
      detail: err?.stack ?? "",
    });
    throw error;
  }
  if (res.statusCode >= 500) {
    reportApiError({
      route,
      method: req.method,
      status: res.statusCode,
      message: `route answered ${res.statusCode}`,
    });
  }
}
