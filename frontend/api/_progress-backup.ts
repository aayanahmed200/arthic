/**
 * Server-side validation for the progress backup email request.
 * A backup code carries the student's own local progress and history, so the
 * server checks its shape and size and sends it back by email unchanged.
 */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CODE_RE = /^ARTHIC1\.([A-Za-z0-9+/_-]+={0,2})$/;
const MAX_DECODED_BYTES = 50000;

export interface ProgressBackupRequest {
  email: string;
  code: string;
}

export type ProgressBackupParseResult =
  | { ok: true; value: ProgressBackupRequest }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isStringRecord(value: unknown): boolean {
  return isRecord(value) && Object.values(value).every((entry) => typeof entry === "string");
}

function validProgressInner(raw: string): boolean {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return false;
    if (!isStringRecord(parsed.seen) || !isStringRecord(parsed.wrong)) return false;
    if (parsed.review !== undefined && !isRecord(parsed.review)) return false;
    if (parsed.examDates !== undefined && !isRecord(parsed.examDates)) return false;
    if (parsed.updatedAt !== undefined && (typeof parsed.updatedAt !== "number" || !Number.isFinite(parsed.updatedAt))) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function validHistoryInner(raw: string): boolean {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isRecord(parsed)) return false;
    if (!isRecord(parsed.topics) || !Array.isArray(parsed.mocks)) return false;
    return true;
  } catch {
    return false;
  }
}

function base64UrlFromBuffer(buffer: Buffer): string {
  return buffer.toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function parseProgressBackupBody(body: Record<string, unknown>): ProgressBackupParseResult {
  const email = String(body.email ?? "").trim().toLowerCase();
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return { ok: false, error: "Enter a valid email address." };
  }

  const rawCode = typeof body.code === "string" ? body.code.trim() : "";
  if (!rawCode) return { ok: false, error: "No progress backup was included." };
  if (rawCode.length > 80000) return { ok: false, error: "The backup code is too large." };
  const match = CODE_RE.exec(rawCode);
  if (!match) return { ok: false, error: "The backup code is not valid." };

  const standard = match[1].replace(/-/g, "+").replace(/_/g, "/");
  const remainder = standard.length % 4;
  const padded = remainder ? standard + "=".repeat(4 - remainder) : standard;
  if (padded.length > 80000) return { ok: false, error: "The backup code is too large." };

  let buffer: Buffer;
  let parsed: unknown;
  try {
    buffer = Buffer.from(padded, "base64");
    if (!buffer.length || buffer.length > MAX_DECODED_BYTES) {
      return { ok: false, error: "The backup code is too large." };
    }
    parsed = JSON.parse(buffer.toString("utf8"));
  } catch {
    return { ok: false, error: "The backup code is not valid." };
  }
  if (!isRecord(parsed)) return { ok: false, error: "The backup code is not valid." };

  const progressRaw = parsed.progress;
  const historyRaw = parsed.history;
  if (
    (progressRaw !== null && progressRaw !== undefined && typeof progressRaw !== "string") ||
    (historyRaw !== null && historyRaw !== undefined && typeof historyRaw !== "string")
  ) {
    return { ok: false, error: "The backup code is not valid." };
  }
  const hasProgress = typeof progressRaw === "string" && progressRaw.trim().length > 0;
  const hasHistory = typeof historyRaw === "string" && historyRaw.trim().length > 0;
  if (!hasProgress && !hasHistory) {
    return { ok: false, error: "The backup code has no saved progress." };
  }
  if (hasProgress && !validProgressInner(progressRaw as string)) {
    return { ok: false, error: "The backup code is not valid." };
  }
  if (hasHistory && !validHistoryInner(historyRaw as string)) {
    return { ok: false, error: "The backup code is not valid." };
  }

  return { ok: true, value: { email, code: "ARTHIC1." + base64UrlFromBuffer(buffer) } };
}
