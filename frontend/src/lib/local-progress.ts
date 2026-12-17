/**
 * Practice progress kept in this browser only (localStorage).
 * No account is needed, and nothing is sent to a server.
 */
export interface LocalProgress {
  /** Question id -> exam code for every question the student has answered. */
  seen: Record<string, string>;
  /** Question id -> exam code for questions whose last answer was wrong. */
  wrong: Record<string, string>;
  updatedAt: number;
}

const STORAGE_KEY = "arthic:practice-progress:v1";
let memory: LocalProgress = { seen: {}, wrong: {}, updatedAt: 0 };

function isStringMap(value: unknown): value is Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  return Object.values(value as Record<string, unknown>).every((entry) => typeof entry === "string");
}

export function loadProgress(): LocalProgress {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return memory;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return memory;
    const data = parsed as Partial<LocalProgress>;
    if (!isStringMap(data.seen) || !isStringMap(data.wrong)) return memory;
    memory = {
      seen: { ...data.seen },
      wrong: { ...data.wrong },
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

/** Record one answered question. A correct retry clears the wrong mark. */
export function recordAnswer(
  progress: LocalProgress,
  questionId: string,
  examCode: string,
  isCorrect: boolean,
): LocalProgress {
  const next: LocalProgress = {
    seen: { ...progress.seen, [questionId]: examCode },
    wrong: { ...progress.wrong },
    updatedAt: Date.now(),
  };
  if (isCorrect) delete next.wrong[questionId];
  else next.wrong[questionId] = examCode;
  saveProgress(next);
  return next;
}

export function clearProgress(): LocalProgress {
  const next: LocalProgress = { seen: {}, wrong: {}, updatedAt: Date.now() };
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
