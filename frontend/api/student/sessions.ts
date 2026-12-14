import type { VercelRequest, VercelResponse } from "@vercel/node";
import { checkRateLimit } from "../_rate_limit.js";
import { SAMPLE_QUESTIONS } from "../study/_sample-content.js";
import { authenticateStudent } from "./_supabase-auth.js";
import {
  isWorkspaceOpen,
  parseSessionDraft,
  provisionAccount,
  saveStudySession,
  listStudySessions,
} from "./_workspace.js";

const BANK = new Map(SAMPLE_QUESTIONS.map((question) => [question.id, question]));

function databaseUnavailable(res: VercelResponse) {
  return res.status(503).json({
    code: "database-unavailable",
    error: "Saved sessions are not available right now. Try again shortly.",
  });
}

/**
 * The signed-in student's practice history. A session is written from what the
 * student picked; the score is worked out here against the bank, never sent by
 * the page.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!["GET", "POST"].includes(req.method ?? "")) {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "method not allowed" });
  }

  res.setHeader("Cache-Control", "no-store");
  res.setHeader("Vary", "Authorization");

  if (!isWorkspaceOpen()) {
    return res.status(503).json({
      code: "closed",
      error: "Student accounts are not open yet.",
    });
  }

  const auth = await authenticateStudent(req);
  if (!auth.ok) {
    const status =
      auth.kind === "missing-token" || auth.kind === "invalid-token" ? 401 :
      auth.kind === "email-unverified" ? 403 : 503;
    return res.status(status).json({ code: auth.kind, error: auth.message });
  }

  if (!process.env.POSTGRES_URL) return databaseUnavailable(res);
  if (!(await checkRateLimit(req, res, "student-sessions", 60, 60))) return;

  try {
    if (req.method === "GET") {
      const studentId = await provisionAccount(auth.identity);
      const sessions = await listStudySessions(studentId);
      return res.status(200).json({ sessions });
    }

    const body = req.body && typeof req.body === "object" && !Array.isArray(req.body)
      ? req.body
      : {};
    const parsed = parseSessionDraft(body, BANK);
    if (!parsed.ok) return res.status(400).json({ code: "invalid-session", error: parsed.error });

    const studentId = await provisionAccount(auth.identity);
    const id = await saveStudySession(studentId, parsed.value);
    return res.status(201).json({
      session: {
        id,
        examCode: parsed.value.examCode,
        subjectCode: parsed.value.subjectCode,
        questionCount: parsed.value.answers.length,
        answeredCount: parsed.value.answers.length,
        correctCount: parsed.value.correctCount,
      },
    });
  } catch (error) {
    const err = error as { code?: string };
    // A second account holding this email is the one conflict a sign-in can hit.
    if (err?.code === "23505") {
      return res.status(409).json({
        code: "account-conflict",
        error: "This email is already linked to another sign-in. Contact us and we will join them.",
      });
    }
    console.error("student sessions failed", err?.code ?? error);
    return databaseUnavailable(res);
  }
}
