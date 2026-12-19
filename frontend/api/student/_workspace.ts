import { randomUUID } from "node:crypto";
import { sql } from "../_db.js";
import type { PrivateStudyQuestion } from "../study/_sample-content.js";

/** Accounts stay closed until the deployment sets the flag on purpose. */
export function isWorkspaceOpen(): boolean {
  return process.env.STUDENT_WORKSPACE_OPEN === "true";
}

const EXAM_CODES = ["LCAT", "NET", "CSS", "MDCAT"];
const OPTION_RE = /^[A-F]$/;
const MAX_ANSWERS = 30;

export interface SessionAnswer {
  questionId: string;
  selectedOption: string;
  isCorrect: boolean;
}

export interface SessionDraft {
  examCode: string;
  subjectCode: string;
  answers: SessionAnswer[];
  correctCount: number;
}

export type SessionDraftResult =
  | { ok: true; value: SessionDraft }
  | { ok: false; error: string };

/**
 * A saved session is checked against the bank on the server. The client sends
 * only the option it picked, so a score cannot be claimed, and a question from
 * another exam or a made-up ID is refused instead of stored.
 */
export function parseSessionDraft(
  body: unknown,
  bank: Map<string, PrivateStudyQuestion>,
): SessionDraftResult {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { ok: false, error: "send a session object." };
  }
  const data = body as Record<string, unknown>;
  const examCode = typeof data.examCode === "string" ? data.examCode.trim().toUpperCase() : "";
  const subjectCode = typeof data.subjectCode === "string" ? data.subjectCode.trim().toUpperCase() : "";

  if (!bank.size) return { ok: false, error: "the question bank is empty." };
  if (!EXAM_CODES.includes(examCode)) {
    return { ok: false, error: "choose a supported exam." };
  }
  if (!subjectCode || subjectCode.length > 24 || !/^[A-Z0-9_-]+$/.test(subjectCode)) {
    return { ok: false, error: "enter a valid subject." };
  }
  if (!Array.isArray(data.answers) || data.answers.length === 0) {
    return { ok: false, error: "a session needs at least one answer." };
  }
  if (data.answers.length > MAX_ANSWERS) {
    return { ok: false, error: "a session holds at most " + MAX_ANSWERS + " answers." };
  }

  const answers: SessionAnswer[] = [];
  const seen = new Set<string>();
  let correctCount = 0;

  for (const raw of data.answers) {
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
      return { ok: false, error: "check the answers in this session." };
    }
    const entry = raw as Record<string, unknown>;
    const questionId = typeof entry.questionId === "string" ? entry.questionId.trim() : "";
    const selectedOption = typeof entry.selectedOption === "string"
      ? entry.selectedOption.trim().toUpperCase()
      : "";

    if (!questionId || questionId.length > 80) {
      return { ok: false, error: "every answer needs a question." };
    }
    if (seen.has(questionId)) {
      return { ok: false, error: "the same question appears twice in this session." };
    }
    if (!OPTION_RE.test(selectedOption)) {
      return { ok: false, error: "every answer needs one option, A to F." };
    }

    const question = bank.get(questionId);
    if (!question) return { ok: false, error: "this session names a question that does not exist." };
    if (question.examCode !== examCode) {
      return { ok: false, error: "this session mixes questions from another exam." };
    }
    if (!question.options.some((option) => option.key === selectedOption)) {
      return { ok: false, error: "an answer names an option the question does not have." };
    }

    const isCorrect = question.answer === selectedOption;
    if (isCorrect) correctCount += 1;
    seen.add(questionId);
    answers.push({ questionId, selectedOption, isCorrect });
  }

  return { ok: true, value: { examCode, subjectCode, answers, correctCount } };
}

/**
 * One session and its answers. The answer rows go in with a single statement, so
 * a half-saved session cannot be read back, and the session row is removed if
 * that statement fails.
 */
export async function saveStudySession(
  studentId: string,
  draft: SessionDraft,
): Promise<string> {
  const id = randomUUID();
  await sql`
    INSERT INTO study_sessions (
      id, student_id, exam_code, subject_code, status,
      question_count, answered_count, correct_count, started_at, completed_at, updated_at
    )
    VALUES (
      ${id}, ${studentId}, ${draft.examCode}, ${draft.subjectCode}, 'completed',
      ${draft.answers.length}, ${draft.answers.length}, ${draft.correctCount},
      now(), now(), now()
    )
  `;

  try {
    await sql`
      INSERT INTO study_answers (
        study_session_id, student_id, question_id, question_version,
        selected_option, is_correct, answered_at
      )
      SELECT ${id}::uuid, ${studentId}::uuid, seed.question_id, 1,
             seed.selected_option, seed.is_correct, now()
      FROM jsonb_to_recordset(${JSON.stringify(draft.answers.map((answer) => ({
        question_id: answer.questionId,
        selected_option: answer.selectedOption,
        is_correct: answer.isCorrect,
      })))}::jsonb) AS seed(question_id TEXT, selected_option TEXT, is_correct BOOLEAN)
    `;
  } catch (error) {
    await sql`DELETE FROM study_sessions WHERE id = ${id}::uuid`.catch(() => {});
    throw error;
  }

  return id;
}

export interface SavedSessionSummary {
  id: string;
  examCode: string;
  subjectCode: string;
  questionCount: number;
  answeredCount: number;
  correctCount: number;
  completedAt: string | null;
}

export async function listStudySessions(
  studentId: string,
  limit = 20,
): Promise<SavedSessionSummary[]> {
  const { rows } = await sql`
    SELECT id, exam_code, subject_code, question_count, answered_count,
           correct_count, completed_at
    FROM study_sessions
    WHERE student_id = ${studentId}::uuid
    ORDER BY started_at DESC
    LIMIT ${limit}
  `;
  return rows.map((row) => ({
    id: String(row.id),
    examCode: String(row.exam_code),
    subjectCode: String(row.subject_code),
    questionCount: Number(row.question_count),
    answeredCount: Number(row.answered_count),
    correctCount: Number(row.correct_count),
    completedAt: row.completed_at ? new Date(row.completed_at).toISOString() : null,
  }));
}

/**
 * The local account row for a verified identity. The provider subject is the
 * stable key; the email is kept current so a student can ask for their data.
 */
export async function provisionAccount(identity: {
  id: string;
  email: string;
  displayName: string;
}): Promise<string> {
  const { rows } = await sql`
    INSERT INTO student_accounts (
      id, email, display_name, auth_provider, provider_subject, email_verified_at
    )
    VALUES (
      ${randomUUID()}, ${identity.email}, ${identity.displayName || "Student"},
      'supabase', ${identity.id}, now()
    )
    ON CONFLICT (auth_provider, provider_subject) DO UPDATE
      SET email = EXCLUDED.email,
          display_name = EXCLUDED.display_name,
          email_verified_at = EXCLUDED.email_verified_at
    RETURNING id
  `;
  return String(rows[0].id);
}

export const SESSION_ANSWER_LIMIT = MAX_ANSWERS;

/** The only paid plan: self-paced practice at Rs. 999 per month, PKR cards only. */
export const SELF_PACED_PLAN = {
  code: "SELF_PACED",
  name: "Self-paced",
  pricePkr: 999,
  period: "month",
  currency: "PKR",
  cardsOnly: true,
} as const;

/** Only an https link from the environment is used. Empty means no link is set. */
export function paymentLinkUrl(): string | null {
  const raw = (process.env.SAFEPAY_PAYMENT_LINK ?? "").trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function planDetails() {
  return { ...SELF_PACED_PLAN, paymentLink: paymentLinkUrl() };
}
