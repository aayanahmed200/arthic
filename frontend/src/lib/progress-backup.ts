/**
 * Portable backup of local practice progress and weak-topic history.
 * The code holds a copy of the browser data. The restore link keeps it in the
 * URL fragment, so the fragment never reaches the server or logs.
 */
import { HISTORY_STORAGE_KEY, normalizeHistory, type HistoryData } from "./local-history";
import { PROGRESS_STORAGE_KEY, normalizeProgress, type LocalProgress } from "./local-progress";

export const PROGRESS_BACKUP_PREFIX = "ARTHIC1.";
export const PROGRESS_BACKUP_MAX_CODE_LENGTH = 60000;

export interface ProgressBackup {
  progress: LocalProgress | null;
  history: HistoryData | null;
}

function toBase64Url(standard: string): string {
  return standard.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromBase64Url(clean: string): string {
  const standard = clean.replace(/-/g, "+").replace(/_/g, "/");
  const remainder = standard.length % 4;
  return remainder ? standard + "=".repeat(4 - remainder) : standard;
}

/** Build a portable code from the saved raw progress and history strings. */
export function encodeProgressBackup(progressRaw: string | null, historyRaw: string | null): string {
  const payload = JSON.stringify({ progress: progressRaw, history: historyRaw });
  return PROGRESS_BACKUP_PREFIX + toBase64Url(btoa(unescape(encodeURIComponent(payload))));
}

/** Read a code from this browser. Returns "" when no saved data exists. */
export function readStoredProgressBackupCode(): string {
  let progressRaw: string | null = null;
  let historyRaw: string | null = null;
  try {
    progressRaw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    historyRaw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
  } catch {
    return "";
  }
  if (!progressRaw && !historyRaw) return "";
  return encodeProgressBackup(progressRaw, historyRaw);
}

/** Turn a backup code into clean progress and history, or null when it is invalid. */
export function decodeProgressBackup(input: string): ProgressBackup | null {
  let clean = String(input ?? "").trim();
  if (!clean) return null;
  if (clean.startsWith(PROGRESS_BACKUP_PREFIX)) clean = clean.slice(PROGRESS_BACKUP_PREFIX.length);
  clean = clean.replace(/\s+/g, "");
  if (
    !clean ||
    clean.length > PROGRESS_BACKUP_MAX_CODE_LENGTH ||
    !/^[A-Za-z0-9+/_-]+={0,2}$/.test(clean)
  ) return null;

  let parsed: unknown;
  try {
    parsed = JSON.parse(decodeURIComponent(escape(atob(fromBase64Url(clean)))));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  const record = parsed as { progress?: unknown; history?: unknown };
  if (
    (record.progress !== null && record.progress !== undefined && typeof record.progress !== "string") ||
    (record.history !== null && record.history !== undefined && typeof record.history !== "string")
  ) return null;

  let progress: LocalProgress | null = null;
  let history: HistoryData | null = null;
  if (typeof record.progress === "string" && record.progress.trim()) {
    try {
      progress = normalizeProgress(JSON.parse(record.progress));
    } catch {
      progress = null;
    }
  }
  if (typeof record.history === "string" && record.history.trim()) {
    try {
      history = normalizeHistory(JSON.parse(record.history));
    } catch {
      history = null;
    }
  }
  if (!progress && !history) return null;
  return { progress, history };
}

/** Write restored data into this browser. Other pages load it on next open. */
export function saveProgressBackup(backup: ProgressBackup): void {
  try {
    if (backup.progress) {
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(backup.progress));
    } else {
      window.localStorage.removeItem(PROGRESS_STORAGE_KEY);
    }
    if (backup.history) {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(backup.history));
    } else {
      window.localStorage.removeItem(HISTORY_STORAGE_KEY);
    }
  } catch {
    // Storage can be blocked. The page still updates for this visit.
  }
  try {
    window.dispatchEvent(new StorageEvent("storage", { key: PROGRESS_STORAGE_KEY }));
    window.dispatchEvent(new StorageEvent("storage", { key: HISTORY_STORAGE_KEY }));
  } catch {
    // Non-browser tests have no StorageEvent.
  }
}

/** True when this browser already keeps some saved progress or history. */
export function hasSavedProgressLocally(): boolean {
  try {
    const progressRaw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (progressRaw) {
      const progress = normalizeProgress(JSON.parse(progressRaw));
      if (progress && (Object.keys(progress.seen).length > 0 || Object.keys(progress.wrong).length > 0)) {
        return true;
      }
    }
    const historyRaw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (historyRaw) {
      const history = normalizeHistory(JSON.parse(historyRaw));
      if (history && (Object.keys(history.topics).length > 0 || history.mocks.length > 0)) return true;
    }
  } catch {
    return false;
  }
  return false;
}
