import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireAdmin } from "../_auth.js";
import { sql, isUnavailableError } from "../_db.js";
import { checkRateLimit } from "../_rate_limit.js";
import { ensureReportTable, REPORT_STATUSES } from "../_reports.js";

/**
 * GET /api/admin/reports?status=open|resolved|all — student question reports.
 * PATCH /api/admin/reports — { id, status } to mark one reviewed or reopen it.
 *
 * Basic auth, same credentials as the other admin endpoints.
 */

type Row = Record<string, unknown>;

function toIso(value: unknown): string {
  return value instanceof Date ? value.toISOString() : String(value ?? "");
}

function mapReport(row: Row) {
  let options: Array<{ key: string; text: string }> = [];
  const rawOptions = typeof row.options === "string" ? row.options : row.options;
  if (Array.isArray(rawOptions)) {
    options = rawOptions.map((raw) => {
      const option = raw as Record<string, unknown>;
      return { key: String(option.key ?? ""), text: String(option.text ?? "") };
    });
  }
  return {
    id: Number(row.id),
    questionId: String(row.question_id ?? ""),
    examCode: String(row.exam_code ?? ""),
    subjectCode: String(row.subject_code ?? ""),
    topic: String(row.topic ?? ""),
    reason: String(row.reason ?? ""),
    note: typeof row.note === "string" ? row.note : null,
    question: {
      prompt: String(row.prompt ?? ""),
      options,
      answer: String(row.answer_key ?? ""),
      explanation: String(row.explanation ?? ""),
      takeaway: String(row.takeaway ?? ""),
    },
    status: String(row.status ?? "open"),
    sameQuestionReports: Number(row.same_question_reports ?? 1),
    createdAt: toIso(row.created_at),
    updatedAt: toIso(row.updated_at),
  };
}

async function handle(req: VercelRequest, res: VercelResponse) {
  if (!["GET", "PATCH"].includes(req.method ?? "")) {
    res.setHeader("Allow", "GET, PATCH");
    return res.status(405).json({ error: "method not allowed" });
  }
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (!(await checkRateLimit(req, res, "admin-auth", 12, 60))) return;
  if (!requireAdmin(req, res)) return;
  if (!process.env.POSTGRES_URL) {
    return res.status(503).json({ error: "Postgres is not configured on the server." });
  }
  if (!(await checkRateLimit(req, res, "admin-reports", 120, 60))) return;

  try {
    await ensureReportTable();

    if (req.method === "GET") {
      const requested = String(req.query.status ?? "open");
      const status = requested === "all" || REPORT_STATUSES.has(requested) ? requested : "open";

      const { rows } = await sql`
        SELECT r.id, r.question_id, r.exam_code, r.subject_code, r.topic, r.prompt,
               r.options, r.answer_key, r.explanation, r.takeaway, r.reason, r.note,
               r.status, r.created_at, r.updated_at,
               (SELECT count(*)::int FROM question_reports d WHERE d.question_id = r.question_id) AS same_question_reports
        FROM question_reports r
        WHERE (${status} = 'all' OR r.status = ${status})
        ORDER BY (r.status = 'open') DESC, r.created_at DESC
        LIMIT 300
      `;
      const countsResult = await sql`
        SELECT count(*) FILTER (WHERE status = 'open')::int AS open,
               count(*) FILTER (WHERE status = 'resolved')::int AS resolved
        FROM question_reports
      `;
      const countsRow = (countsResult.rows[0] ?? {}) as Row;
      return res.status(200).json({
        reports: (rows as Row[]).map(mapReport),
        counts: {
          open: Number(countsRow.open ?? 0),
          resolved: Number(countsRow.resolved ?? 0),
        },
      });
    }

    const body = req.body && typeof req.body === "object" && !Array.isArray(req.body)
      ? req.body as Record<string, unknown>
      : {};
    const id = Number(body.id);
    const status = typeof body.status === "string" ? body.status : "";
    if (!Number.isSafeInteger(id) || id < 1 || !REPORT_STATUSES.has(status)) {
      return res.status(400).json({ error: "provide a report ID and status: open or resolved." });
    }
    const { rows } = await sql`
      UPDATE question_reports
      SET status = ${status}, updated_at = now()
      WHERE id = ${id}
      RETURNING id, question_id, exam_code, subject_code, topic, prompt, options,
                answer_key, explanation, takeaway, reason, note, status, created_at, updated_at
    `;
    if (!rows[0]) return res.status(404).json({ error: "report not found." });
    return res.status(200).json({ report: mapReport(rows[0] as Row) });
  } catch (error) {
    console.error("admin reports request failed", error);
    if (isUnavailableError(error)) {
      return res.status(503).json({ error: "reports can't be read right now — try again shortly." });
    }
    return res.status(500).json({ error: "reports request failed." });
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  return handle(req, res);
}
