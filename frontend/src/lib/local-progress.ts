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
  /** When the answer that set this review entry was given. */
  answeredAt?: number;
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
export const PROGRESS_STORAGE_KEY = "arthic:practice-progress:v1";

export function emptyProgress(updatedAt = 0): LocalProgress {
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
      const answeredAt = raw.answeredAt;
      if (
        typeof examCode !== "string" ||
        typeof dueAt !== "number" || !Number.isFinite(dueAt) ||
        typeof step !== "number" || !Number.isInteger(step) || step < 0 ||
        (lastResult !== "wrong" && lastResult !== "correct") ||
        (typeof answeredAt !== "undefined" && (typeof answeredAt !== "number" || !Number.isFinite(answeredAt)))
      ) continue;
      const entry: ReviewEntry = { examCode, dueAt, step, lastResult };
      if (typeof answeredAt === "number") entry.answeredAt = answeredAt;
      review[questionId] = entry;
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

/** Turn a saved or synced object into progress, or null when its shape is wrong. */
export function normalizeProgress(value: unknown): LocalProgress | null {
  if (!isRecord(value)) return null;
  const data = value as Partial<LocalProgress>;
  if (!isStringMap(data.seen) || !isStringMap(data.wrong)) return null;
  const seen = { ...data.seen };
  const wrong = { ...data.wrong };
  return {
    seen,
    wrong,
    review: parseReview(data.review, wrong),
    examDates: parseExamDates(data.examDates),
    updatedAt: typeof data.updatedAt === "number" && Number.isFinite(data.updatedAt) ? data.updatedAt : 0,
  };
}

export function loadProgress(): LocalProgress {
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw) return memory;
    const parsed = normalizeProgress(JSON.parse(raw));
    if (parsed) memory = parsed;
  } catch {
    // Storage can be blocked or full: keep progress for this visit only.
  }
  return memory;
}

function saveProgress(progress: LocalProgress): void {
  memory = progress;
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Keep the progress in memory when storage is not available.
  }
  try {
    window.dispatchEvent(new CustomEvent("arthic:progress-saved"));
  } catch {
    // A non-browser test context has no events; saving still worked.
  }
}

/** Write a copy that came from the account without sending it back again. */
export function applyProgressFromSync(progress: LocalProgress): void {
  memory = progress;
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Keep the synced copy in memory when storage is not available.
  }
  try {
    window.dispatchEvent(new StorageEvent("storage", { key: PROGRESS_STORAGE_KEY }));
  } catch {
    // A non-browser test context has no events; the copy is still in memory.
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
          answeredAt: now,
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
      answeredAt: now,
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
