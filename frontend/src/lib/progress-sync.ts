/**
 * Sync practice progress with a signed-in student's account.
 * Signed-out use never calls the API: local progress stays in this browser.
 */
import {
  PROGRESS_STORAGE_KEY,
  applyProgressFromSync,
  loadProgress,
  normalizeProgress,
  type LocalProgress,
  type ReviewEntry,
} from "./local-progress";
import { clearStudentToken, readStudentToken } from "./student-session";

const ENDPOINT = "/api/student/progress";

function isEmpty(progress: LocalProgress): boolean {
  return Object.keys(progress.seen).length === 0 &&
    Object.keys(progress.wrong).length === 0 &&
    Object.keys(progress.review).length === 0 &&
    Object.keys(progress.examDates).length === 0;
}

/** Combine two copies without losing answers made on either device. */
export function mergeProgress(local: LocalProgress, remote: LocalProgress): LocalProgress {
  const newer = local.updatedAt >= remote.updatedAt ? local : remote;
  const older = newer === local ? remote : local;

  // A clear saved progress action leaves an empty document with a new time.
  if (newer.updatedAt > older.updatedAt && isEmpty(newer)) {
    return { seen: {}, wrong: {}, review: {}, examDates: {}, updatedAt: newer.updatedAt };
  }

  const seen = { ...older.seen, ...newer.seen };
  const wrong = { ...older.wrong, ...newer.wrong };
  const examDates = { ...older.examDates, ...newer.examDates };
  const review: Record<string, ReviewEntry> = { ...older.review };

  for (const [questionId, entry] of Object.entries(newer.review)) {
    const previous = review[questionId];
    if (!previous) {
      review[questionId] = entry;
      continue;
    }
    const previousAt = previous.answeredAt ?? 0;
    const entryAt = entry.answeredAt ?? 0;
    if (entryAt > previousAt || (entryAt === previousAt && entry.dueAt >= previous.dueAt)) {
      review[questionId] = entry;
    }
  }
  for (const [questionId, entry] of Object.entries(review)) {
    if (entry.lastResult === "correct") delete wrong[questionId];
  }

  return { seen, wrong, review, examDates, updatedAt: Math.max(local.updatedAt, remote.updatedAt) };
}

function canonical(progress: LocalProgress): string {
  const pairs = (value: Record<string, unknown>) =>
    Object.keys(value).sort().map((key) => [key, value[key]]);
  return JSON.stringify({
    seen: pairs(progress.seen),
    wrong: pairs(progress.wrong),
    review: pairs(progress.review),
    examDates: pairs(progress.examDates),
    updatedAt: progress.updatedAt,
  });
}

function sameProgress(a: LocalProgress, b: LocalProgress): boolean {
  return canonical(a) === canonical(b);
}

let pushing = false;
let pushQueued = false;
let pushTimer: number | null = null;

function clearTokenIfRejected(status: number): void {
  if (status === 401 || status === 403) clearStudentToken();
}

async function pushProgress(): Promise<void> {
  if (pushing) {
    pushQueued = true;
    return;
  }
  const token = readStudentToken();
  if (!token) return;

  pushing = true;
  try {
    const local = loadProgress();
    const response = await fetch(ENDPOINT, {
      method: "PUT",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      credentials: "same-origin",
      body: JSON.stringify(local),
    });
    if (!response.ok) {
      clearTokenIfRejected(response.status);
      return;
    }
    const payload = await response.json().catch(() => null) as { progress?: unknown } | null;
    const saved = normalizeProgress(payload?.progress);
    if (!saved) return;
    const current = loadProgress();
    if (saved.updatedAt > current.updatedAt && !sameProgress(saved, current)) applyProgressFromSync(saved);
  } catch {
    // Offline or server down: keep local progress and try again on the next change.
  } finally {
    pushing = false;
    if (pushQueued) {
      pushQueued = false;
      void pushProgress();
    }
  }
}

async function pullProgress(): Promise<void> {
  const token = readStudentToken();
  if (!token) return;
  try {
    const response = await fetch(ENDPOINT, {
      headers: { Accept: "application/json", Authorization: "Bearer " + token },
      credentials: "same-origin",
    });
    if (!response.ok) {
      clearTokenIfRejected(response.status);
      return;
    }
    const payload = await response.json().catch(() => null) as { progress?: unknown } | null;
    const remote = normalizeProgress(payload?.progress);
    if (!remote) return;

    const local = loadProgress();
    const merged = mergeProgress(local, remote);
    if (!sameProgress(merged, local)) applyProgressFromSync(merged);
    if (!sameProgress(merged, remote) && merged.updatedAt >= remote.updatedAt) {
      await pushProgress();
    }
  } catch {
    // The browser keeps working with local progress while offline.
  }
}

function schedulePush(): void {
  if (!readStudentToken()) return;
  if (pushTimer !== null) window.clearTimeout(pushTimer);
  pushTimer = window.setTimeout(() => {
    pushTimer = null;
    void pushProgress();
  }, 400);
}

/** Pull saved account progress, then send local changes as they happen. */
export function startProgressSync(): void {
  void pullProgress();
  window.addEventListener("arthic:progress-saved", schedulePush);
  window.addEventListener("storage", (event) => {
    if (event.isTrusted && event.key === PROGRESS_STORAGE_KEY) schedulePush();
  });
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) void pullProgress();
  });
  window.addEventListener("online", () => {
    void pullProgress();
  });
}

/** Used right after an emailed sign-in link has saved the token. */
export function syncProgressNow(): Promise<void> {
  return pullProgress();
}
