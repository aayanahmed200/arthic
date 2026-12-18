import type { VercelRequest, VercelResponse } from "@vercel/node";
import { checkRateLimit } from "../_rate_limit.js";
import { sql } from "../_db.js";
import { ensureStudentWorkspaceSchema } from "../_student-schema.js";
import { authenticateStudent } from "./_supabase-auth.js";
import { isWorkspaceOpen, provisionAccount } from "./_workspace.js";

/**
 * Practice progress for a signed-in student. The document is the same shape
 * the browser keeps in localStorage, so local-only use and account sync use
 * one format. The newest copy (by updatedAt) wins.
 */

const EXAM_CODES = new Set(["LCAT", "NET", "CSS", "MDCAT"]);
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MAX_ITEMS = 5000;
const MAX_ID = 100;
const MAX_STEP = 20;
const MAX_TIME = 4102444800000; // 2100-01-01

interface SyncReviewEntry {
  examCode: string;
  dueAt: number;
  step: number;
  lastResult: "wrong" | "correct";
  answeredAt?: number;
}

export interface SyncProgress {
  seen: Record<string, string>;
  wrong: Record<string, string>;
  review: Record<string, SyncReviewEntry>;
  examDates: Record<string, string>;
  updatedAt: number;
}

function emptyProgress(updatedAt = 0): SyncProgress {
  return { seen: {}, wrong: {}, review: {}, examDates: {}, updatedAt };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function validDate(value: string): boolean {
  const match = DATE_RE.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  return check.getUTCFullYear() === year && check.getUTCMonth() === month - 1 && check.getUTCDate() === day;
}

function parseExamMap(value: unknown): Record<string, string> | null {
  if (!isRecord(value)) return null;
  const entries = Object.entries(value);
  if (entries.length > MAX_ITEMS) return null;
  const map: Record<string, string> = {};
  for (const [rawKey, rawCode] of entries) {
    const key = rawKey.trim();
    if (!key || key.length > MAX_ID || typeof rawCode !== "string" || !EXAM_CODES.has(rawCode)) return null;
    map[key] = rawCode;
  }
  return map;
}

function parseReview(value: unknown): Record<string, SyncReviewEntry> | null {
  if (typeof value === "undefined") return {};
  if (!isRecord(value)) return null;
  const entries = Object.entries(value);
  if (entries.length > MAX_ITEMS) return null;
  const review: Record<string, SyncReviewEntry> = {};
  for (const [rawKey, raw] of entries) {
    const key = rawKey.trim();
    if (!key || key.length > MAX_ID || !isRecord(raw)) return null;
    const { examCode, dueAt, step, lastResult, answeredAt } = raw;
    if (typeof examCode !== "string" || !EXAM_CODES.has(examCode)) return null;
    if (typeof dueAt !== "number" || !Number.isFinite(dueAt) || dueAt < 0 || dueAt > MAX_TIME) return null;
    if (typeof step !== "number" || !Number.isInteger(step) || step < 0 || step > MAX_STEP) return null;
    if (lastResult !== "wrong" && lastResult !== "correct") return null;
    if (typeof answeredAt !== "undefined" && (typeof answeredAt !== "number" || !Number.isFinite(answeredAt) || answeredAt < 0)) {
      return null;
    }
    const entry: SyncReviewEntry = { examCode, dueAt, step, lastResult };
    if (typeof answeredAt === "number") entry.answeredAt = answeredAt;
    review[key] = entry;
  }
  return review;
}

function parseExamDates(value: unknown): Record<string, string> | null {
  if (typeof value === "undefined") return {};
  if (!isRecord(value)) return null;
  const dates: Record<string, string> = {};
  for (const [examCode, raw] of Object.entries(value)) {
    if (!EXAM_CODES.has(examCode) || typeof raw !== "string" || !validDate(raw)) return null;
    dates[examCode] = raw;
  }
  return dates;
}

/** Check and clean an incoming progress document. Bad data is refused whole. */
export function parseProgress(value: unknown): SyncProgress | null {
  if (!isRecord(value)) return null;
  const seen = parseExamMap(value.seen);
  const wrong = parseExamMap(value.wrong);
  const review = parseReview(value.review);
  const examDates = parseExamDates(value.examDates);
  if (!seen || !wrong || !review || !examDates) return null;
  const updatedAt = typeof value.updatedAt === "number" && Number.isFinite(value.updatedAt) && value.updatedAt >= 0
    ? Math.floor(value.updatedAt)
    : 0;
  return { seen, wrong, review, examDates, updatedAt };
}

async function loadSaved(studentId: string): Promise<SyncProgress> {
  const { rows } = await sql`
    SELECT progress FROM student_progress WHERE student_id = ${studentId}::uuid
  `;
  const row = rows[0] as { progress?: unknown } | undefined;
  return parseProgress(row?.progress) ?? emptyProgress(0);
}

async function writeSaved(studentId: string, progress: SyncProgress): Promise<void> {
  await sql`
    INSERT INTO student_progress (student_id, progress, updated_at)
    VALUES (${studentId}::uuid, ${JSON.stringify(progress)}::jsonb, now())
    ON CONFLICT (student_id) DO UPDATE
      SET progress = EXCLUDED.progress, updated_at = now()
  `;
}

function databaseUnavailable(res: VercelResponse) {
  return res.status(503).json({
    code: "database-unavailable",
    error: "Saved progress is not available right now. Try again shortly.",
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!["GET", "PUT"].includes(req.method ?? "")) {
    res.setHeader("Allow", "GET, PUT");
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
  if (!(await checkRateLimit(req, res, "student-progress", 120, 60))) return;

  try {
    await ensureStudentWorkspaceSchema();

    if (req.method === "GET") {
      const studentId = await provisionAccount(auth.identity);
      const progress = await loadSaved(studentId);
      return res.status(200).json({ progress });
    }

    const incoming = parseProgress(req.body);
    if (!incoming) {
      return res.status(400).json({ code: "invalid-progress", error: "Check the progress data and try again." });
    }

    const studentId = await provisionAccount(auth.identity);
    const existing = await loadSaved(studentId);
    if (incoming.updatedAt >= existing.updatedAt) {
      await writeSaved(studentId, incoming);
      return res.status(200).json({ progress: incoming });
    }
    return res.status(200).json({ progress: existing });
  } catch (error) {
    const err = error as { code?: string };
    if (err?.code === "23505") {
      return res.status(409).json({
        code: "account-conflict",
        error: "This email is already linked to another sign-in. Contact us and we will join them.",
      });
    }
    console.error("student progress failed", err?.code ?? error);
    return databaseUnavailable(res);
  }
}
