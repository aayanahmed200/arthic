/**
 * Practice progress kept in this browser only (localStorage).
 * No account is needed, and nothing is sent to a server.
 */
export interface ReviewEntry {
  examCode: string;
  /** When this question should return for a spaced review. */
  dueAt: number;
  /** Index of the interval used for the current due time. */
  step: number;
  lastResult: "wrong" | "correct";
}

export interface LocalProgress {
  /** Question id -> exam code for every question the student has answered. */
  seen: Record<string, string>;
  /** Question id -> exam code for questions whose last answer was wrong. */
  wrong: Record<string, string>;
  /** Question id -> spaced review schedule for questions answered wrong. */
  review: Record<string, ReviewEntry>;
  /** Exam code -> local date string (YYYY-MM-DD). */
  examDates: Record<string, string>;
  updatedAt: number;
}

/** First review after 10 minutes, then 1, 3, 7, 14 and 30 days. */
export const REVIEW_STEPS_MS = [
  10 * 60 * 1000,
  24 * 60 * 60 * 1000,
  3 * 24 * 60 * 60 * 1000,
  7 * 24 * 60 * 60 * 1000,
  14 * 24 * 60 * 60 * 1000,
  30 * 24 * 60 * 60 * 1000,
] as const;

const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const STORAGE_KEY = "arthic:practice-progress:v1";

function emptyProgress(updatedAt = 0): LocalProgress {
  return { seen: {}, wrong: {}, review: {}, examDates: {}, updatedAt };
}

let memory: LocalProgress = emptyProgress();

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isStringMap(value: unknown): value is Record<string, string> {
  if (!isRecord(value)) return false;
  return Object.values(value).every((entry) => typeof entry === "string");
}

function dateParts(value: string): { year: number; month: number; day: number } | null {
  const match = DATE_RE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) return null;
  return { year, month, day };
}

export function formatExamDate(value: string | undefined): string {
  if (!value) return "";
  const parts = dateParts(value);
  if (!parts) return "";
  return parts.day + " " + MONTHS[parts.month - 1] + " " + parts.year;
}

function parseExamDates(value: unknown): Record<string, string> {
  const dates: Record<string, string> = {};
  if (!isRecord(value)) return dates;
  for (const [examCode, raw] of Object.entries(value)) {
    if (typeof examCode !== "string" || typeof raw !== "string") continue;
    if (dateParts(raw)) dates[examCode] = raw;
  }
  return dates;
}

function parseReview(value: unknown, wrong: Record<string, string>): Record<string, ReviewEntry> {
  const review: Record<string, ReviewEntry> = {};
  if (isRecord(value)) {
    for (const [questionId, raw] of Object.entries(value)) {
      if (!isRecord(raw)) continue;
      const examCode = raw.examCode;
      const dueAt = raw.dueAt;
      const step = raw.step;
      const lastResult = raw.lastResult;
      if (
        typeof examCode !== "string" ||
        typeof dueAt !== "number" || !Number.isFinite(dueAt) ||
        typeof step !== "number" || !Number.isInteger(step) || step < 0 ||
        (lastResult !== "wrong" && lastResult !== "correct")
      ) continue;
      review[questionId] = { examCode, dueAt, step, lastResult };
    }
  }
  // Progress saved before the review schedule existed starts due now.
  const now = Date.now();
  for (const [questionId, examCode] of Object.entries(wrong)) {
    if (review[questionId]) continue;
    review[questionId] = { examCode, dueAt: now, step: 0, lastResult: "wrong" };
  }
  return review;
}

export function loadProgress(): LocalProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return memory;
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return memory;
    const data = parsed as Partial<LocalProgress>;
    if (!isStringMap(data.seen) || !isStringMap(data.wrong)) return memory;
    const seen = { ...data.seen };
    const wrong = { ...data.wrong };
    memory = {
      seen,
      wrong,
      review: parseReview(data.review, wrong),
      examDates: parseExamDates(data.examDates),
      updatedAt: typeof data.updatedAt === "number" ? data.updatedAt : 0,
    };
  } catch {
    // Storage can be blocked or full: keep progress for this visit only.
  }
  return memory;
}

function saveProgress(progress: LocalProgress): void {
  memory = progress;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Keep the progress in memory when storage is not available.
  }
}

/** Record one answered question and update its spaced review date. */
export function recordAnswer(
  progress: LocalProgress,
  questionId: string,
  examCode: string,
  isCorrect: boolean,
  now = Date.now(),
): LocalProgress {
  const next: LocalProgress = {
    seen: { ...progress.seen, [questionId]: examCode },
    wrong: { ...progress.wrong },
    review: { ...progress.review },
    examDates: { ...progress.examDates },
    updatedAt: now,
  };
  const existing = next.review[questionId];
  if (isCorrect) {
    delete next.wrong[questionId];
    if (existing) {
      const nextStep = existing.step + 1;
      if (nextStep >= REVIEW_STEPS_MS.length) {
        // Enough correct reviews spaced apart: stop scheduling this one.
        delete next.review[questionId];
      } else {
        next.review[questionId] = {
          examCode,
          dueAt: now + REVIEW_STEPS_MS[nextStep],
          step: nextStep,
          lastResult: "correct",
        };
      }
    }
  } else {
    next.wrong[questionId] = examCode;
    next.review[questionId] = {
      examCode,
      dueAt: now + REVIEW_STEPS_MS[0],
      step: 0,
      lastResult: "wrong",
    };
  }
  saveProgress(next);
  return next;
}

export function setExamDate(progress: LocalProgress, examCode: string, date: string): LocalProgress {
  if (!examCode || !dateParts(date)) return progress;
  const next: LocalProgress = {
    ...progress,
    examDates: { ...progress.examDates, [examCode]: date },
    updatedAt: Date.now(),
  };
  saveProgress(next);
  return next;
}

export function clearExamDate(progress: LocalProgress, examCode: string): LocalProgress {
  if (!progress.examDates[examCode]) return progress;
  const examDates = { ...progress.examDates };
  delete examDates[examCode];
  const next: LocalProgress = { ...progress, examDates, updatedAt: Date.now() };
  saveProgress(next);
  return next;
}

export function clearProgress(): LocalProgress {
  const next = emptyProgress(Date.now());
  saveProgress(next);
  return next;
}

export function progressCounts(progress: LocalProgress, examCode: string): { seen: number; wrong: number } {
  let seen = 0;
  let wrong = 0;
  for (const code of Object.values(progress.seen)) if (code === examCode) seen += 1;
  for (const code of Object.values(progress.wrong)) if (code === examCode) wrong += 1;
  return { seen, wrong };
}

/** Question ids due for review now, with the oldest due time first. */
export function dueReviewIds(progress: LocalProgress, examCode: string, now = Date.now()): string[] {
  return Object.entries(progress.review)
    .filter(([, entry]) => entry.examCode === examCode && entry.dueAt <= now)
    .sort((a, b) => a[1].dueAt - b[1].dueAt)
    .map(([questionId]) => questionId);
}

/** The next scheduled review time after `after`, or null when nothing is scheduled. */
export function nextReviewDueAt(progress: LocalProgress, examCode: string, after = Date.now()): number | null {
  let next: number | null = null;
  for (const entry of Object.values(progress.review)) {
    if (entry.examCode !== examCode || entry.dueAt <= after) continue;
    if (next === null || entry.dueAt < next) next = entry.dueAt;
  }
  return next;
}

export type ExamCountdownState = "none" | "today" | "future" | "past";

export interface ExamCountdown {
  state: ExamCountdownState;
  days: number | null;
  dateLabel: string;
  label: string;
}

/** Calendar-day countdown for a saved exam date. */
export function examCountdown(value: string | undefined, now = Date.now()): ExamCountdown {
  if (!value) return { state: "none", days: null, dateLabel: "", label: "No exam date saved." };
  const parts = dateParts(value);
  if (!parts) return { state: "none", days: null, dateLabel: "", label: "No exam date saved." };
  const target = Date.UTC(parts.year, parts.month - 1, parts.day);
  const todayDate = new Date(now);
  const today = Date.UTC(todayDate.getFullYear(), todayDate.getMonth(), todayDate.getDate());
  const days = Math.round((target - today) / DAY_MS);
  const dateLabel = formatExamDate(value);
  if (days === 0) return { state: "today", days: 0, dateLabel, label: "Exam is today." };
  if (days > 0) {
    return {
      state: "future",
      days,
      dateLabel,
      label: days === 1 ? "1 day left" : days + " days left",
    };
  }
  return { state: "past", days, dateLabel, label: "Exam date has passed." };
}
