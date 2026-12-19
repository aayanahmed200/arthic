import type { VercelRequest, VercelResponse } from "@vercel/node";
import { sql } from "../_db.js";
import { ensureStudentWorkspaceSchema } from "../_student-schema.js";
import { authenticateStudent } from "./_supabase-auth.js";
import { isWorkspaceOpen, planDetails } from "./_workspace.js";

/**
 * Reads the plan end date for a verified student. This is read-only: it never
 * creates a row, and a database error answers "not active" instead of failing
 * the sign-in check.
 */
async function readAccess(providerSubject: string): Promise<{ active: boolean; paidUntil: string | null }> {
  if (!isWorkspaceOpen() || !process.env.POSTGRES_URL) return { active: false, paidUntil: null };
  try {
    await ensureStudentWorkspaceSchema();
    const { rows } = await sql`
      SELECT paid_until, disabled_at
      FROM student_accounts
      WHERE auth_provider = 'supabase' AND provider_subject = ${providerSubject}
      LIMIT 1
    `;
    const row = rows[0] as { paid_until?: unknown; disabled_at?: unknown } | undefined;
    if (!row || row.disabled_at || !row.paid_until) return { active: false, paidUntil: null };
    const paidUntil = new Date(String(row.paid_until));
    if (Number.isNaN(paidUntil.getTime())) return { active: false, paidUntil: null };
    return { active: paidUntil.getTime() > Date.now(), paidUntil: paidUntil.toISOString() };
  } catch (error) {
    console.error("student access check failed", (error as { code?: unknown })?.code ?? "unknown");
    return { active: false, paidUntil: null };
  }
}

/**
 * Auth verification only. This endpoint does not provision a student
 * profile, create a local session, or grant access to the closed workspace.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "method not allowed" });
  }

  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Vary", "Authorization");

  const result = await authenticateStudent(req);
  if (!result.ok) {
    const status =
      result.kind === "missing-token" || result.kind === "invalid-token" ? 401 :
      result.kind === "email-unverified" ? 403 : 503;
    return res.status(status).json({
      authenticated: false,
      code: result.kind,
      error: result.message,
    });
  }

  const access = await readAccess(result.identity.id);

  return res.status(200).json({
    authenticated: true,
    emailVerified: true,
    identity: {
      id: result.identity.id,
      email: result.identity.email,
      displayName: result.identity.displayName,
    },
    workspace: {
      available: isWorkspaceOpen(),
      reason: isWorkspaceOpen()
        ? "Student accounts are open. Your progress can sync across devices."
        : "Student workspace onboarding is not open yet.",
    },
    access,
    plan: planDetails(),
  });
}
