/**
 * The readable side of the analytics tables: a small standalone page so an
 * administrator can open /api/admin/analytics in a browser and see the
 * numbers without a separate dashboard to build and host.
 *
 * Everything from the database is escaped on the way in — error messages are
 * the one field that can contain arbitrary text.
 */

export interface ReportStep {
  label: string;
  count: number;
  rate: number;
}

export interface AnalyticsReport {
  generatedAt: string;
  days: number;
  totals: {
    pageviews: number;
    visitors: number;
    conversions: number;
    clientErrors: number;
    ctaClicks: number;
  };
  pages: Array<{ path: string; views: number; visitors: number }>;
  funnels: Array<{ name: string; steps: ReportStep[] }>;
  daily: Array<{ day: string; views: number }>;
  errors: {
    groups: Array<{ route: string; method: string; status: number; hits: number; lastSeen: string; sample: string }>;
    recent: Array<{ route: string; method: string; status: number; message: string; at: string }>;
  };
}

const escape = (value: unknown) =>
  String(value).replace(/[&<>"]/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[char] as string);

function table(head: string[], rows: string[][]): string {
  const cells = rows
    .map((row) => `<tr>${row.map((cell) => `<td>${escape(cell)}</td>`).join("")}</tr>`)
    .join("");
  const empty = `<tr><td colspan="${head.length}">nothing recorded yet</td></tr>`;
  return `<table><thead><tr>${head.map((cell) => `<th>${escape(cell)}</th>`).join("")}</tr></thead><tbody>${
    rows.length ? cells : empty
  }</tbody></table>`;
}

export function renderAnalyticsReport(report: AnalyticsReport): string {
  const funnelTables = report.funnels
    .map(
      (funnel) =>
        `<h3>${escape(funnel.name)}</h3>` +
        table(
          ["step", "count", "of first step"],
          funnel.steps.map((step) => [step.label, String(step.count), `${step.rate}%`]),
        ),
    )
    .join("");

  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Arthic analytics — ${escape(report.days)} days</title>
<style>
  :root { color-scheme: light; }
  body { margin: 0 auto; padding: 32px 20px 64px; max-width: 960px; background: #fff; color: #1a1a1a;
         font: 15px/1.5 ui-sans-serif, system-ui, -apple-system, sans-serif; }
  h1 { font-size: 22px; margin: 0 0 4px; } h2 { font-size: 16px; margin: 32px 0 8px; }
  h3 { font-size: 14px; margin: 20px 0 6px; color: #444; }
  p.meta { margin: 0 0 8px; color: #555; font-size: 13px; }
  table { width: 100%; border-collapse: collapse; font-size: 13px; }
  th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid #e6e6e3; vertical-align: top; }
  th { font-weight: 600; color: #333; }
  td:first-child { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .totals { display: flex; gap: 28px; flex-wrap: wrap; margin: 16px 0 8px; }
  .totals div { font-size: 13px; color: #555; }
  .totals strong { display: block; font-size: 24px; color: #1a1a1a; font-weight: 600; }
</style></head><body>
<h1>Arthic analytics</h1>
<p class="meta">Last ${escape(report.days)} days · generated ${escape(report.generatedAt)} · cookie-less, counts only</p>
<div class="totals">
  <div><strong>${report.totals.visitors}</strong>visitors</div>
  <div><strong>${report.totals.pageviews}</strong>page views</div>
  <div><strong>${report.totals.conversions}</strong>form saves</div>
  <div><strong>${report.totals.ctaClicks}</strong>CTA clicks</div>
  <div><strong>${report.totals.clientErrors}</strong>client errors</div>
</div>
<h2>Pages</h2>
${table(["path", "views", "visitors"], report.pages.map((page) => [page.path, String(page.views), String(page.visitors)]))}
<h2>Funnels</h2>
${funnelTables}
<h2>Views per day</h2>
${table(["day", "views"], report.daily.map((day) => [day.day, String(day.views)]))}
<h2>API failures</h2>
${table(
  ["route", "method", "status", "hits", "last seen", "sample message"],
  report.errors.groups.map((group) => [
    group.route, group.method, String(group.status), String(group.hits), group.lastSeen, group.sample,
  ]),
)}
<h3>Most recent</h3>
${table(
  ["route", "status", "message", "at"],
  report.errors.recent.map((error) => [error.route, String(error.status), error.message, error.at]),
)}
</body></html>`;
}
