import { sql, isPermissionError } from "./_db.js";

/**
 * Question reports from practice.
 *
 * A student can flag a question as having a wrong answer or an unclear
 * explanation, without an account. Each row keeps a snapshot of the question
 * as the student saw it, so an admin can judge the report from the console
 * without hunting through the bank or old content versions.
 */

export const REPORT_REASONS = new Set(["wrong-answer", "unclear-explanation"]);
export const REPORT_STATUSES = new Set(["open", "resolved"]);
export const REPORT_NOTE_MAX = 500;

let ensured: Promise<void> | null = null;

export function ensureReportTable(): Promise<void> {
  if (!ensured) {
    ensured = sql`
      CREATE TABLE IF NOT EXISTS question_reports (
        id BIGSERIAL PRIMARY KEY,
        question_id TEXT NOT NULL,
        exam_code TEXT,
        subject_code TEXT,
        topic TEXT,
        prompt TEXT,
        options JSONB,
        answer_key TEXT,
        explanation TEXT,
        takeaway TEXT,
        reason TEXT NOT NULL,
        note TEXT,
        status TEXT NOT NULL DEFAULT 'open',
        created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
      );
    `
      .then(async () => {
        await sql`CREATE INDEX IF NOT EXISTS question_reports_status_idx ON question_reports (status, created_at DESC);`;
        await sql`CREATE INDEX IF NOT EXISTS question_reports_question_idx ON question_reports (question_id);`;
        await sql`ALTER TABLE question_reports ENABLE ROW LEVEL SECURITY;`;
        return undefined;
      })
      .catch((err) => {
        // A role that may write but not create can still use existing tables.
        if (isPermissionError(err)) {
          console.warn("question_reports table exists but cannot be created by this role; continuing");
          return;
        }
        ensured = null; // let the next request retry table creation
        throw err;
      });
  }
  return ensured;
}
