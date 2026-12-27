import type { VercelRequest, VercelResponse } from "@vercel/node";
import { sql, isPermissionError } from "./_db.js";

/**
 * Fixed-window rate limiting backed by the same Postgres database every
 * other endpoint already uses — not a new piece of infrastructure.
 * Vercel functions don't reliably share in-memory state between
 * invocations (different warm lambda instances, cold starts), so a
 * plain in-process Map can't actually rate-limit anything correctly;
 * this needs a shared store, and there's already one connected.
 *
 * Call at the top of a handler, after method/body checks but before
 * anything that costs money or writes data. If it returns false, a 429
 * has already been written to `res` and the caller should just return.
 */

let ensured: Promise<void> | null = null;

function ensureRateLimitTable(): Promise<void> {
  if (!ensured) {
    ensured = sql`
      CREATE TABLE IF NOT EXISTS rate_limits (
        key TEXT PRIMARY KEY,
        window_start TIMESTAMPTZ NOT NULL DEFAULT now(),
        count INTEGER NOT NULL DEFAULT 1
      );
    `
      .then(async () => {
        // Only the server connects through Postgres. RLS blocks Supabase's
        // public anon and authenticated keys from reading request counters.
        await sql`ALTER TABLE rate_limits ENABLE ROW LEVEL SECURITY;`;
      })
      .catch((err) => {
        // A role that may write but not create: the table can still be used.
        if (isPermissionError(err)) {
          console.warn("rate limit table exists but cannot be created by this role; continuing");
          return;
        }
        ensured = null; // let the next request retry table creation
        throw err;
      });
  }
  return ensured;
}

export function getClientIp(req: VercelRequest): string {
  // x-forwarded-for can be a comma-separated chain (client, proxy, proxy…)
  // when it passes through more than one hop — the first entry is the
  // original client. Vercel's own edge network sets this reliably.
  const platformHeader = req.headers["x-vercel-forwarded-for"];
  const forwardedHeader = req.headers["x-forwarded-for"];
  const platformValue = Array.isArray(platformHeader) ? platformHeader[0] : platformHeader;
  const forwardedValue = Array.isArray(forwardedHeader) ? forwardedHeader[0] : forwardedHeader;
  const raw = platformValue || forwardedValue;
  const ip = raw?.split(",")[0]?.trim().slice(0, 64);
  return ip || "unknown";
}

// When the database cannot answer, this process still counts what it sees.
// It is per instance and approximate, but it is better than the alternative:
// a shared limiter fault must never take a form or the admin console down.
const memoryWindows = new Map<string, { start: number; count: number }>();

function memoryLimit(key: string, limit: number, windowSeconds: number, cost = 1): boolean {
  const now = Date.now();
  const window = memoryWindows.get(key);
  if (!window || now - window.start > windowSeconds * 1000) {
    memoryWindows.set(key, { start: now, count: cost });
    if (memoryWindows.size > 5000) {
      for (const [entry, value] of memoryWindows) {
        if (now - value.start > windowSeconds * 1000) memoryWindows.delete(entry);
      }
    }
    return cost <= limit;
  }
  window.count += cost;
  return window.count <= limit;
}

let limiterWarned = false;

export async function checkRateLimit(
  req: VercelRequest,
  res: VercelResponse,
  bucket: string,
  limit: number,
  windowSeconds: number,
  cost = 1,
): Promise<boolean> {
  const key = `${bucket}:${getClientIp(req)}`;
  const interval = `${windowSeconds} seconds`;
  const weight = Math.max(1, Math.min(1000, Math.trunc(cost)));

  try {
    await ensureRateLimitTable();
    const { rows } = await sql`
      INSERT INTO rate_limits (key, window_start, count)
      VALUES (${key}, now(), ${weight})
      ON CONFLICT (key) DO UPDATE SET
        count = CASE
          WHEN rate_limits.window_start < now() - ${interval}::interval THEN ${weight}
          ELSE rate_limits.count + ${weight}
        END,
        window_start = CASE
          WHEN rate_limits.window_start < now() - ${interval}::interval THEN now()
          ELSE rate_limits.window_start
        END
      RETURNING count
    `;
    // Every caller leaves one row keyed by bucket and address, so the table
    // would grow without end. A window older than a day is finished: drop a
    // few at random rather than paying for a cleanup sweep on every request.
    if (Math.random() < 0.02) {
      await sql`DELETE FROM rate_limits WHERE window_start < now() - interval '1 day'`;
    }
    const count = (rows[0]?.count as number | undefined) ?? 1;
    if (count > limit) {
      res.setHeader("Retry-After", String(windowSeconds));
      res.status(429).json({ error: "too many requests — slow down a little and try again shortly." });
      return false;
    }
    return true;
  } catch (err) {
    // Log once per instance: a broken connection would otherwise write the
    // same stack on every request.
    if (!limiterWarned && process.env.POSTGRES_URL) {
      limiterWarned = true;
      console.error("rate limit store unavailable, falling back to per-instance counting", err);
    }
    // Never fail the request because the counter is unwell: an outage of
    // this one table used to return 503 to every form and to the admin
    // console, which is a worse failure than a looser limit.
    const allowed = memoryLimit(key, limit, windowSeconds, weight);
    if (!allowed) {
      res.setHeader("Retry-After", String(windowSeconds));
      res.status(429).json({ error: "too many requests — slow down a little and try again shortly." });
      return false;
    }
    return true;
  }
}
