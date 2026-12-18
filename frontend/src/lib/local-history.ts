/**
 * Local-only practice history for the progress page.
 * It lives in this browser and is never sent to an account or our servers.
 */
export const HISTORY_STORAGE_KEY = "arthic:practice-history:v1";

const EXAM_CODES = new Set(["LCAT", "NET", "CSS", "MDCAT"]);
const MAX_MOCKS = 50;

export type MockType = "MOCK" | "FULL_MOCK";

export interface TopicStat {
  examCode: string;
  subjectCode: string;
  topic: string;
  answered: number;
  correct: number;
  /** Total measured answer time in milliseconds. */
  timeMs: number;
  /** Number of answers that included a measured time. */
  timedAnswers: number;
}

export interface MockRecord {
  id: string;
  examCode: string;
  type: MockType;
  correct: number;
  total: number;
  answered: number;
  durationMs: number;
  finishedAt: number;
}

export interface HistoryData {
  topics: Record<string, TopicStat>;
  mocks: MockRecord[];
  updatedAt: number;
}

function emptyHistory(updatedAt = 0): HistoryData {
  return { topics: {}, mocks: [], updatedAt };
}

let memory: HistoryData = emptyHistory();

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function safeInt(value: unknown, min: number, max: number, fallback = min): number {
  if (typeof value !== "number" || !Number.isInteger(value)) return fallback;
  return Math.min(Math.max(value, min), max);
}

/** Check and clean saved history, or return null when the shape is wrong. */
export function normalizeHistory(value: unknown): HistoryData | null {
  if (!isRecord(value)) return null;
  const topics: Record<string, TopicStat> = {};
  if (isRecord(value.topics)) {
    for (const raw of Object.values(value.topics)) {
      if (!isRecord(raw)) continue;
      const examCode = typeof raw.examCode === "string" && EXAM_CODES.has(raw.examCode) ? raw.examCode : "";
      const subjectCode = typeof raw.subjectCode === "string" ? raw.subjectCode.trim() : "";
      const topic = typeof raw.topic === "string" ? raw.topic.trim() : "";
      if (!examCode || !subjectCode || !topic || subjectCode.length > 60 || topic.length > 160) continue;
      const answered = safeInt(raw.answered, 0, 100000);
      if (answered === 0) continue;
      const correct = safeInt(raw.correct, 0, answered);
      const timedAnswers = safeInt(raw.timedAnswers, 0, answered);
      const timeMs = typeof raw.timeMs === "number" && Number.isFinite(raw.timeMs) && raw.timeMs > 0 ? raw.timeMs : 0;
      const key = examCode + "::" + subjectCode + "::" + topic;
      topics[key] = { examCode, subjectCode, topic, answered, correct, timeMs, timedAnswers };
    }
  }

  const mocks: MockRecord[] = [];
  if (Array.isArray(value.mocks)) {
    value.mocks.forEach((raw, index) => {
      if (!isRecord(raw)) return;
      const examCode = typeof raw.examCode === "string" && EXAM_CODES.has(raw.examCode) ? raw.examCode : "";
      const type = raw.type === "MOCK" || raw.type === "FULL_MOCK" ? raw.type : null;
      if (!examCode || !type) return;
      const total = safeInt(raw.total, 1, 1000, 1);
      const answered = safeInt(raw.answered, 0, total);
      const correct = safeInt(raw.correct, 0, answered);
      const durationMs = typeof raw.durationMs === "number" && Number.isFinite(raw.durationMs) && raw.durationMs > 0 ? raw.durationMs : 0;
      const finishedAt = typeof raw.finishedAt === "number" && Number.isFinite(raw.finishedAt) && raw.finishedAt > 0 ? raw.finishedAt : 0;
      if (finishedAt === 0) return;
      const id = typeof raw.id === "string" && raw.id.trim() && raw.id.length <= 100
        ? raw.id
        : finishedAt + "-" + index;
      mocks.push({ id, examCode, type, correct, total, answered, durationMs, finishedAt });
    });
    mocks.sort((a, b) => b.finishedAt - a.finishedAt);
    mocks.splice(MAX_MOCKS);
  }

  const updatedAt = typeof value.updatedAt === "number" && Number.isFinite(value.updatedAt) && value.updatedAt >= 0
    ? value.updatedAt
    : 0;
  return { topics, mocks, updatedAt };
}

export function loadHistory(): HistoryData {
  try {
    const raw = storage()?.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return memory;
    const parsed = normalizeHistory(JSON.parse(raw));
    if (parsed) memory = parsed;
  } catch {
    // Storage can be blocked or full: keep history for this visit only.
  }
  return memory;
}

function saveHistory(history: HistoryData): HistoryData {
  memory = history;
  try {
    storage()?.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Keep the history in memory when storage is not available.
  }
  return history;
}

export interface AttemptInput {
  examCode: string;
  subjectCode: string;
  topic: string;
  isCorrect: boolean;
  timeMs?: number;
}

/** Add one answered question to the local subject/topic accuracy record. */
export function recordAttempt(input: AttemptInput): HistoryData {
  const examCode = String(input.examCode ?? "").trim();
  const subjectCode = String(input.subjectCode ?? "").trim();
  const topic = String(input.topic ?? "").trim();
  if (!EXAM_CODES.has(examCode) || !subjectCode || !topic) return loadHistory();

  const history = loadHistory();
  const key = examCode + "::" + subjectCode + "::" + topic;
  const existing = history.topics[key];
  const timeMs = typeof input.timeMs === "number" && Number.isFinite(input.timeMs) && input.timeMs > 0
    ? Math.round(input.timeMs)
    : 0;
  const next: TopicStat = existing
    ? {
        ...existing,
        answered: existing.answered + 1,
        correct: existing.correct + (input.isCorrect ? 1 : 0),
        timeMs: existing.timeMs + timeMs,
        timedAnswers: existing.timedAnswers + (timeMs > 0 ? 1 : 0),
      }
    : {
        examCode,
        subjectCode,
        topic,
        answered: 1,
        correct: input.isCorrect ? 1 : 0,
        timeMs,
        timedAnswers: timeMs > 0 ? 1 : 0,
      };
  return saveHistory({
    ...history,
    topics: { ...history.topics, [key]: next },
    updatedAt: Date.now(),
  });
}

export interface MockInput {
  examCode: string;
  type: MockType;
  correct: number;
  total: number;
  answered: number;
  durationMs: number;
  finishedAt?: number;
}

/** Add a finished timed mock or full mock to the local mock score list. */
export function recordMockSession(input: MockInput): HistoryData {
  const examCode = String(input.examCode ?? "").trim();
  if (!EXAM_CODES.has(examCode) || (input.type !== "MOCK" && input.type !== "FULL_MOCK")) return loadHistory();
  const total = Math.round(Number(input.total));
  if (!Number.isFinite(total) || total < 1) return loadHistory();
  const answered = Math.min(Math.max(Math.round(Number(input.answered)) || 0, 0), total);
  const correct = Math.min(Math.max(Math.round(Number(input.correct)) || 0, 0), answered);
  const durationMs = Number.isFinite(input.durationMs) && input.durationMs > 0 ? Math.round(input.durationMs) : 0;
  const finishedAt = typeof input.finishedAt === "number" && Number.isFinite(input.finishedAt) && input.finishedAt > 0
    ? Math.round(input.finishedAt)
    : Date.now();
  const record: MockRecord = {
    id: finishedAt + "-" + Math.random().toString(36).slice(2, 8),
    examCode,
    type: input.type,
    correct,
    total,
    answered,
    durationMs,
    finishedAt,
  };
  const history = loadHistory();
  return saveHistory({
    ...history,
    mocks: [record, ...history.mocks].slice(0, MAX_MOCKS),
    updatedAt: finishedAt,
  });
}

/** Remove all local progress history, such as when the student clears saved progress. */
export function clearHistory(): HistoryData {
  const history = emptyHistory(Date.now());
  memory = history;
  try {
    storage()?.removeItem(HISTORY_STORAGE_KEY);
  } catch {
    // The in-memory copy is still empty.
  }
  return history;
}
