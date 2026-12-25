import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireAdmin } from "../_auth.js";
import { sql } from "../_db.js";
import { checkRateLimit } from "../_rate_limit.js";
import { ensureTelemetryTables } from "../_telemetry.js";
import { renderAnalyticsReport, type AnalyticsReport } from "../_analytics-report.js";

/**
 * GET /api/admin/analytics?days=7 — the read side of /api/track.
 *
 * Basic auth, same credentials as the other admin endpoints. Returns JSON, or
 * a plain HTML table set when opened in a browser, covering the three
 * questions the instrumentation exists to answer: which pages get seen, where
 * a funnel leaks, and which API routes are failing.
 */

const DEFAULT_DAYS = 7;
const MAX_DAYS = 90;

type Row = Record<string, unknown>;
const num = (value: unknown) => Number(value ?? 0);

function buildFunnel(steps: Array<{ label: string; count: number }>): { steps: AnalyticsReport["funnels"][number]["steps"] } {
  const first = steps[0]?.count ?? 0;
  return {
    steps: steps.map((step) => ({
      label: step.label,
      count: step.count,
      rate: first ? Math.round((step.count / first) * 1000) / 10 : 0,
    })),
  };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "method not allowed" });
  }
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Vary", "Accept");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (!(await checkRateLimit(req, res, "admin-auth", 12, 60))) return;
  if (!requireAdmin(req, res)) return;
  if (!process.env.POSTGRES_URL) {
    return res.status(503).json({ error: "Postgres is not configured on the server." });
  }
  if (!(await checkRateLimit(req, res, "admin-analytics", 60, 60))) return;

  const requested = Number.parseInt(String(req.query.days ?? DEFAULT_DAYS), 10);
  const days = Number.isFinite(requested) ? Math.min(Math.max(requested, 1), MAX_DAYS) : DEFAULT_DAYS;

  try {
    await ensureTelemetryTables();

    const pagesResult = await sql`
      SELECT path,
             count(*) FILTER (WHERE name = 'pageview')::int AS views,
             count(DISTINCT visitor) FILTER (WHERE name = 'pageview' AND visitor IS NOT NULL)::int AS visitors
      FROM analytics_events
      WHERE created_at >= now() - (${days}::int * interval '1 day')
      GROUP BY path
      HAVING count(*) FILTER (WHERE name = 'pageview') > 0
      ORDER BY views DESC
      LIMIT 40
    `;

    const eventsResult = await sql`
      SELECT name, props->>'form' AS form, count(*)::int AS total
      FROM analytics_events
      WHERE created_at >= now() - (${days}::int * interval '1 day')
        AND name IN ('form_start','form_submit','form_success','form_error',
                     'practice_start','practice_answer','practice_finish',
                     'cta_click','client_error','web_vitals')
      GROUP BY name, props->>'form'
    `;

    const totalsResult = await sql`
      SELECT count(*) FILTER (WHERE name = 'pageview')::int AS pageviews,
             count(DISTINCT visitor)::int AS visitors,
             count(*) FILTER (WHERE name = 'form_success')::int AS conversions
      FROM analytics_events
      WHERE created_at >= now() - (${days}::int * interval '1 day')
    `;

    const dailyResult = await sql`
      SELECT to_char(date_trunc('day', created_at), 'YYYY-MM-DD') AS day, count(*)::int AS views
      FROM analytics_events
      WHERE name = 'pageview' AND created_at >= now() - (${days}::int * interval '1 day')
      GROUP BY 1
      ORDER BY 1
    `;

    const errorGroupsResult = await sql`
      SELECT route, coalesce(method, '') AS method, status, count(*)::int AS hits,
             max(created_at) AS last_seen, min(message) AS sample
      FROM api_errors
      WHERE created_at >= now() - (${days}::int * interval '1 day')
      GROUP BY route, method, status
      ORDER BY hits DESC
      LIMIT 20
    `;

    const recentErrorsResult = await sql`
      SELECT route, coalesce(method, '') AS method, status, message, created_at
      FROM api_errors
      WHERE created_at >= now() - (${days}::int * interval '1 day')
      ORDER BY created_at DESC
      LIMIT 15
    `;

    const pages = (pagesResult.rows as Row[]).map((row) => ({
      path: String(row.path),
      views: num(row.views),
      visitors: num(row.visitors),
    }));

    const eventCount = (name: string, form?: string) =>
      (eventsResult.rows as Row[])
        .filter((row) => row.name === name && (form === undefined || row.form === form))
        .reduce((sum, row) => sum + num(row.total), 0);

    const viewsFor = (path: string) => pages.find((page) => page.path === path)?.views ?? 0;

    const funnels = [
      {
        name: "apply",
        ...buildFunnel([
          { label: "Opened /apply", count: viewsFor("/apply.html") },
          { label: "Started the form", count: eventCount("form_start", "apply") },
          { label: "Submitted", count: eventCount("form_submit", "apply") },
          { label: "Saved", count: eventCount("form_success", "apply") },
        ]),
      },
      {
        name: "waitlist",
        ...buildFunnel([
          { label: "Opened /waitlist", count: viewsFor("/waitlist.html") },
          { label: "Started the form", count: eventCount("form_start", "waitlist") },
          { label: "Submitted", count: eventCount("form_submit", "waitlist") },
          { label: "Saved", count: eventCount("form_success", "waitlist") },
        ]),
      },
      {
        name: "practice",
        ...buildFunnel([
          { label: "Started a session", count: eventCount("practice_start") },
          { label: "Checked an answer", count: eventCount("practice_answer") },
          { label: "Finished the set", count: eventCount("practice_finish") },
        ]),
      },
    ];

    const totals = {
      pageviews: num((totalsResult.rows[0] as Row | undefined)?.pageviews),
      visitors: num((totalsResult.rows[0] as Row | undefined)?.visitors),
      conversions: num((totalsResult.rows[0] as Row | undefined)?.conversions),
    };

    const report: AnalyticsReport = {
      generatedAt: new Date().toISOString(),
      days,
      totals: {
        ...totals,
        clientErrors: eventCount("client_error"),
        ctaClicks: eventCount("cta_click"),
      },
      pages,
      funnels,
      daily: (dailyResult.rows as Row[]).map((row) => ({ day: String(row.day), views: num(row.views) })),
      errors: {
        groups: (errorGroupsResult.rows as Row[]).map((row) => ({
          route: String(row.route),
          method: String(row.method),
          status: num(row.status),
          hits: num(row.hits),
          lastSeen: row.last_seen instanceof Date ? row.last_seen.toISOString() : String(row.last_seen ?? ""),
          sample: String(row.sample ?? ""),
        })),
        recent: (recentErrorsResult.rows as Row[]).map((row) => ({
          route: String(row.route),
          method: String(row.method),
          status: num(row.status),
          message: String(row.message ?? ""),
          at: row.created_at instanceof Date ? row.created_at.toISOString() : String(row.created_at ?? ""),
        })),
      },
    };

    const wantsHtml = String(req.headers.accept ?? "").includes("text/html");
    if (wantsHtml) {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      // The report quotes stored error text. Every value is escaped, and this
      // header means a missed case still cannot run script.
      res.setHeader(
        "Content-Security-Policy",
        "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      );
      res.setHeader("X-Frame-Options", "DENY");
      res.setHeader("Referrer-Policy", "no-referrer");
      return res.status(200).send(renderAnalyticsReport(report));
    }
    return res.status(200).json(report);
  } catch (err) {
    console.error("analytics report failed", err);
    return res.status(500).json({ error: "could not read telemetry" });
  }
}
