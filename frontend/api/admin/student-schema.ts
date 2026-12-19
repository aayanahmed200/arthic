import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireAdmin } from "../_auth.js";
import { sql, isUnavailableError } from "../_db.js";
import { ensureStudentWorkspaceSchema } from "../_student-schema.js";
import { checkRateLimit } from "../_rate_limit.js";
import { SAMPLE_QUESTIONS } from "../study/_sample-content.js";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PLAN_ACTIONS = new Set(["activate", "deactivate"]);

type Row = Record<string, unknown>;

function toIso(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  const date = value instanceof Date ? value : new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

/**
 * Lists a student account for the admin plan panel. "active" means the student
 * is not disabled and paid_until is in the future.
 */
function mapStudent(row: Row) {
  const paidUntil = toIso(row.paid_until);
  const disabledAt = toIso(row.disabled_at);
  return {
    id: String(row.id ?? ""),
    email: String(row.email ?? ""),
    displayName: String(row.display_name ?? ""),
    createdAt: toIso(row.created_at),
    paidUntil,
    disabledAt,
    active: !disabledAt && paidUntil !== null && new Date(paidUntil).getTime() > Date.now(),
  };
}

/**
 * POST  — prepare the student workspace tables and seed sample questions.
 * GET   — list student accounts with their plan end date.
 * PATCH — { id, action: "activate" | "deactivate" } to add 30 days or clear access.
 *
 * Manual activation at first: an admin adds 30 days by hand after payment.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!["GET", "PATCH", "POST"].includes(req.method ?? "")) {
    res.setHeader("Allow", "GET, PATCH, POST");
    return res.status(405).json({ error: "method not allowed" });
  }

  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");

  if (!(await checkRateLimit(req, res, "admin-auth", 12, 60))) return;
  if (!requireAdmin(req, res)) return;

  if (!process.env.POSTGRES_URL) {
    return res.status(503).json({ error: "Postgres is not configured." });
  }

  if (req.method === "POST") {
    if (!(await checkRateLimit(req, res, "admin-schema-setup", 5, 300))) return;
    try {
      await ensureStudentWorkspaceSchema();
      return res.status(200).json({
        ok: true,
        schemaVersion: 5,
        seededDraftQuestions: SAMPLE_QUESTIONS.length,
        message: "Student workspace, progress and question-bank tables are ready. Sample questions were seeded as drafts.",
      });
    } catch (error) {
      console.error("student workspace schema setup failed", error);
      // The admin is the only reader, and the error class is the first thing
      // needed to tell "database unreachable" from "permission denied".
      const code = String((error as { code?: unknown })?.code ?? "");
      return res.status(500).json({
        error: "Could not prepare the student workspace schema.",
        reason: code || "unknown",
      });
    }
  }

  if (!(await checkRateLimit(req, res, "admin-students", 120, 60))) return;

  try {
    await ensureStudentWorkspaceSchema();

    if (req.method === "GET") {
      const { rows } = await sql`
        SELECT id, email, display_name, created_at, paid_until, disabled_at
        FROM student_accounts
        ORDER BY created_at DESC
        LIMIT 300
      `;
      return res.status(200).json({ students: (rows as Row[]).map(mapStudent) });
    }

    const body = req.body && typeof req.body === "object" && !Array.isArray(req.body)
      ? req.body as Record<string, unknown>
      : {};
    const id = typeof body.id === "string" ? body.id.trim() : "";
    const action = typeof body.action === "string" ? body.action : "";
    if (!UUID_RE.test(id) || !PLAN_ACTIONS.has(action)) {
      return res.status(400).json({ error: "provide a student ID and action: activate or deactivate." });
    }

    const { rows } = action === "activate"
      ? await sql`
          UPDATE student_accounts
          SET paid_until = GREATEST(COALESCE(paid_until, now()), now()) + interval '30 days'
          WHERE id = ${id}::uuid
          RETURNING id, email, display_name, created_at, paid_until, disabled_at
        `
      : await sql`
          UPDATE student_accounts
          SET paid_until = NULL
          WHERE id = ${id}::uuid
          RETURNING id, email, display_name, created_at, paid_until, disabled_at
        `;
    if (!rows[0]) return res.status(404).json({ error: "student not found." });
    return res.status(200).json({ student: mapStudent(rows[0] as Row) });
  } catch (error) {
    console.error("admin students request failed", error);
    if (isUnavailableError(error)) {
      return res.status(503).json({ error: "students can't be read right now — try again shortly." });
    }
    return res.status(500).json({ error: "students request failed." });
  }
}
