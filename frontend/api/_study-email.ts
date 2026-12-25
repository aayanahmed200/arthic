import { randomUUID } from "node:crypto";

/**
 * Study-tool emails sent through Resend: the exam-date plan, a progress
 * summary and a short daily countdown nudge. Every message has an
 * unsubscribe link. Addresses are saved on the updates list by the caller.
 */

export const STUDY_EXAMS: Record<string, string> = {
  LCAT: "LCAT",
  NET: "NUST NET",
  CSS: "CSS",
  MDCAT: "MDCAT",
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAY_MS = 24 * 60 * 60 * 1000;
const RESEND_API_URL = "https://api.resend.com/emails";
const REPLY_TO = "hello@arthic.tech";
const HOST_RE = /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::\d{1,5})?$/i;

export interface StudyWeakSubject {
  label: string;
  accuracy: number;
}

export interface StudyProgressSummary {
  answered: number;
  correct: number;
  mocksFinished: number;
  weakSubjects: StudyWeakSubject[];
  latestMock: { correct: number; total: number; kind: string } | null;
}

export interface StudyEmailPayload {
  kind: "plan" | "progress";
  email: string;
  exam: string;
  examDate: string | null;
  dailyNudge: boolean;
  weakTopics: string[];
  dueCount: number;
  seenCount: number;
  wrongCount: number;
  progress: StudyProgressSummary;
}

export type StudyEmailParseResult =
  | { ok: true; value: StudyEmailPayload }
  | { ok: false; error: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function safeInt(value: unknown, min: number, max: number): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return min;
  return Math.min(Math.max(Math.round(value), min), max);
}

function dateParts(value: string): { year: number; month: number; day: number } | null {
  const match = DATE_RE.exec(value);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const check = new Date(Date.UTC(year, month - 1, day));
  if (check.getUTCFullYear() !== year || check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;
  return { year, month, day };
}

export function studyEmailRedirect(host: string | undefined): string {
  const clean = (host ?? "").trim();
  if (!clean || !HOST_RE.test(clean)) return "https://www.arthic.tech";
  const name = clean.split(":")[0];
  const local = name === "localhost" || name === "127.0.0.1";
  return (local ? "http://" : "https://") + clean;
}

export function parseStudyEmailBody(body: Record<string, unknown>): StudyEmailParseResult {
  const kind = body.action === "plan" || body.action === "progress" ? body.action : null;
  if (!kind) return { ok: false, error: "Choose a study email to send." };

  const rawEmail = String(body.email ?? "").trim().toLowerCase();
  if (!rawEmail || rawEmail.length > 254 || !EMAIL_RE.test(rawEmail)) {
    return { ok: false, error: "Enter a valid email address." };
  }

  const exam = String(body.exam ?? "").trim().toUpperCase();
  if (!STUDY_EXAMS[exam]) return { ok: false, error: "Choose a valid exam." };

  let examDate: string | null = null;
  if (typeof body.examDate === "string" && body.examDate.trim()) {
    const clean = body.examDate.trim();
    const parts = dateParts(clean);
    if (!parts || parts.year < 2020 || parts.year > 2100) {
      return { ok: false, error: "Enter a valid exam date." };
    }
    examDate = clean;
  }

  const weakTopics = Array.isArray(body.weakTopics)
    ? body.weakTopics
        .filter((entry): entry is string => typeof entry === "string")
        .map((entry) => entry.replace(/\s+/g, " ").trim())
        .filter(Boolean)
        .slice(0, 4)
        .map((entry) => entry.slice(0, 80))
    : [];

  const rawProgress = isRecord(body.progress) ? body.progress : {};
  const answered = safeInt(rawProgress.answered, 0, 100000);
  const correct = Math.min(safeInt(rawProgress.correct, 0, 100000), answered);
  const mocksFinished = safeInt(rawProgress.mocksFinished, 0, 100);
  const weakSubjects: StudyWeakSubject[] = [];
  if (Array.isArray(rawProgress.weakSubjects)) {
    for (const entry of rawProgress.weakSubjects) {
      if (!isRecord(entry)) continue;
      const label = String(entry.label ?? "").replace(/\s+/g, " ").trim().slice(0, 60);
      if (!label) continue;
      const accuracy = safeInt(entry.accuracy, 0, 100);
      if (weakSubjects.length < 4) weakSubjects.push({ label, accuracy });
    }
  }
  let latestMock: StudyProgressSummary["latestMock"] = null;
  if (isRecord(rawProgress.latestMock)) {
    const total = safeInt(rawProgress.latestMock.total, 1, 1000);
    const correctMock = Math.min(safeInt(rawProgress.latestMock.correct, 0, 1000), total);
    const kindRaw = String(rawProgress.latestMock.kind ?? "");
    const kindLabel = kindRaw === "Full mock" || kindRaw === "Timed mock" ? kindRaw : "Mock";
    latestMock = { correct: correctMock, total, kind: kindLabel };
  }

  return {
    ok: true,
    value: {
      kind,
      email: rawEmail,
      exam,
      examDate,
      dailyNudge: body.dailyNudge === true,
      weakTopics,
      dueCount: safeInt(body.dueCount, 0, 500),
      seenCount: safeInt(body.seenCount, 0, 100000),
      wrongCount: safeInt(body.wrongCount, 0, 100000),
      progress: { answered, correct, mocksFinished, weakSubjects, latestMock },
    },
  };
}

export function formatStudyEmailDate(value: string | null): string {
  if (!value) return "";
  const parts = dateParts(value);
  if (!parts) return "";
  return parts.day + " " + MONTHS[parts.month - 1] + " " + parts.year;
}

export function studyCountdownLine(value: string | null, now = Date.now()): string {
  if (!value) return "";
  const parts = dateParts(value);
  if (!parts) return "";
  const target = Date.UTC(parts.year, parts.month - 1, parts.day);
  const today = new Date(now);
  const start = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
  const days = Math.round((target - start) / DAY_MS);
  if (days === 0) return "Exam is today";
  if (days > 0) return days === 1 ? "1 day left" : days + " days left";
  return "Exam date has passed";
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[char] ?? char;
  });
}

export type StudyEmailConfig = { apiKey: string; from: string };

export function studyEmailResendConfig(): StudyEmailConfig | null {
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  const from = (process.env.STUDY_EMAIL_FROM || process.env.SIGNIN_EMAIL_FROM || "").trim();
  if (!apiKey || !from) return null;
  return { apiKey, from };
}

export function studyEmailConfigured(): boolean {
  return studyEmailResendConfig() !== null;
}

export function newUnsubscribeToken(): string {
  return randomUUID();
}

function unsubscribeUrl(baseUrl: string, token: string): string {
  return baseUrl + "/api/subscribe?action=unsubscribe&token=" + encodeURIComponent(token);
}

export interface StudyEmailMessage {
  subject: string;
  html: string;
  text: string;
  tag: string;
}

function emailShell(options: {
  heading: string;
  intro: string[];
  listTitle?: string;
  list?: string[];
  paragraphs?: string[];
  codeTitle?: string;
  codeBlock?: string;
  ctaLabel: string;
  ctaUrl: string;
  secondaryLinks?: Array<{ label: string; url: string }>;
  optInNote: string;
  unsubscribe?: string;
}): { html: string; text: string } {
  const listHtml = options.list && options.list.length
    ? `<p style="margin:0 0 8px;font-size:16px;line-height:1.5;"><strong>${escapeHtml(options.listTitle || "Today")}</strong></p>
      <ul style="margin:0 0 20px;padding-left:22px;font-size:16px;line-height:1.6;">
        ${options.list.map((item) => `<li style="margin:0 0 6px;">${escapeHtml(item)}</li>`).join("\n        ")}
      </ul>`
    : "";
  const paragraphsHtml = (options.paragraphs || [])
    .map((item) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.55;">${escapeHtml(item)}</p>`)
    .join("\n      ");
  const codeHtml = options.codeBlock
    ? `<p style="margin:0 0 6px;font-size:16px;line-height:1.5;"><strong>${escapeHtml(options.codeTitle || "Backup code")}</strong></p>
      <pre style="margin:0 0 20px;padding:12px;background:#f7f6f2;border:1px solid #d7d4cc;border-radius:8px;font-family:Consolas,Monaco,monospace;font-size:12px;line-height:1.5;white-space:pre-wrap;word-break:break-all;">${escapeHtml(options.codeBlock)}</pre>`
    : "";
  const secondaryHtml = options.secondaryLinks && options.secondaryLinks.length
    ? `<p style="margin:16px 0 0;font-size:14px;line-height:1.6;">${options.secondaryLinks
        .map((link) => `<a href="${escapeHtml(link.url)}" style="color:#17191c;">${escapeHtml(link.label)}</a>`)
        .join(" · ")}</p>`
    : "";

  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f7f6f2;color:#17191c;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:560px;margin:0 auto;padding:28px;background:#ffffff;border:2px solid #17191c;border-radius:12px;">
      <p style="margin:0 0 12px;font-size:14px;font-weight:700;letter-spacing:0.04em;">ARTHIC</p>
      <h1 style="margin:0 0 14px;font-size:26px;line-height:1.25;">${escapeHtml(options.heading)}</h1>
      ${options.intro.map((item) => `<p style="margin:0 0 14px;font-size:16px;line-height:1.55;">${escapeHtml(item)}</p>`).join("\n      ")}
      ${listHtml}
      ${paragraphsHtml}
      ${codeHtml}
      <p style="margin:0 0 20px;">
        <a href="${escapeHtml(options.ctaUrl)}" style="display:inline-block;padding:12px 20px;background:#17191c;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:700;">${escapeHtml(options.ctaLabel)}</a>
      </p>
      ${secondaryHtml}
      <p style="margin:18px 0 12px;font-size:14px;line-height:1.55;color:#4b4f54;">${escapeHtml(options.optInNote)}</p>
      ${options.unsubscribe ? `<p style="margin:0;padding-top:14px;border-top:1px solid #d7d4cc;font-size:13px;line-height:1.55;color:#4b4f54;">
        <a href="${escapeHtml(options.unsubscribe)}" style="color:#17191c;">Unsubscribe from study emails</a>
      </p>` : ""}
    </div>
  </body>
</html>`;

  const lines = [
    options.heading,
    "",
    ...options.intro.map((item) => item),
    "",
  ];
  if (options.list && options.list.length) {
    lines.push(options.listTitle || "Today");
    options.list.forEach((item) => lines.push("- " + item));
    lines.push("");
  }
  if (options.paragraphs && options.paragraphs.length) {
    lines.push(...options.paragraphs, "");
  }
  if (options.codeBlock) {
    lines.push(options.codeTitle || "Backup code", options.codeBlock, "");
  }
  lines.push(options.ctaLabel + ": " + options.ctaUrl);
  (options.secondaryLinks || []).forEach((link) => lines.push(link.label + ": " + link.url));
  lines.push("", options.optInNote);
  if (options.unsubscribe) lines.push("", "Unsubscribe from study emails: " + options.unsubscribe);
  lines.push("");
  return { html, text: lines.join("\n") };
}

export function buildStudyPlanEmail(
  payload: StudyEmailPayload,
  baseUrl: string,
  token: string,
  now = Date.now(),
): StudyEmailMessage {
  const examName = STUDY_EXAMS[payload.exam] ?? payload.exam;
  const dateLabel = formatStudyEmailDate(payload.examDate);
  const countdown = studyCountdownLine(payload.examDate, now);
  const planUrl = baseUrl + "/plan.html?exam=" + encodeURIComponent(payload.exam);
  const unsubscribe = unsubscribeUrl(baseUrl, token);
  const intro = countdown && dateLabel
    ? [countdown + " until your " + examName + " exam on " + dateLabel + "."]
    : ["Add your exam date in practice to see a countdown and tighten your sprint."];
  const list: string[] = [];
  if (payload.dueCount > 0) {
    list.push("Review " + payload.dueCount + (payload.dueCount === 1 ? " question due now." : " questions due now."));
  }
  if (payload.weakTopics.length) {
    list.push("Practise weak topics: " + payload.weakTopics.join(", ") + ".");
  } else if (payload.wrongCount > 0) {
    list.push("Review your " + payload.wrongCount + (payload.wrongCount === 1 ? " wrong answer" : " wrong answers") + ".");
  } else {
    list.push("Start with a 10-question mixed set to find your weak topics.");
  }
  list.push("Open your exam-date sprint for the days ahead.");
  const optInNote = payload.dailyNudge
    ? "You asked for a short daily countdown until your exam. You can stop these emails at any time using the link below."
    : "You are on the Arthic updates list for study news. This one email was requested by you.";
  const body = emailShell({
    heading: "Your " + examName + " study plan",
    intro,
    listTitle: "Today's focus",
    list,
    ctaLabel: "Open your study plan",
    ctaUrl: planUrl,
    secondaryLinks: [
      { label: "Revision notes", url: baseUrl + "/revision-" + payload.exam.toLowerCase() + ".html" },
      { label: "Progress report", url: baseUrl + "/progress.html?exam=" + encodeURIComponent(payload.exam) },
    ],
    optInNote,
    unsubscribe,
  });
  return {
    subject: countdown ? "Your " + examName + " study plan · " + countdown : "Your " + examName + " study plan",
    html: body.html,
    text: body.text,
    tag: "study-plan",
  };
}

export function buildStudyProgressEmail(
  payload: StudyEmailPayload,
  baseUrl: string,
  token: string,
  now = Date.now(),
): StudyEmailMessage {
  const examName = STUDY_EXAMS[payload.exam] ?? payload.exam;
  const summary = payload.progress;
  const dateLabel = formatStudyEmailDate(payload.examDate);
  const countdown = studyCountdownLine(payload.examDate, now);
  const accuracy = summary.answered > 0 ? Math.round((summary.correct / summary.answered) * 100) : null;
  const progressUrl = baseUrl + "/progress.html?exam=" + encodeURIComponent(payload.exam);
  const readinessUrl = baseUrl + "/practice.html?exam=" + encodeURIComponent(payload.exam) + "&type=READINESS";
  const unsubscribe = unsubscribeUrl(baseUrl, token);

  const intro: string[] = [];
  if (countdown && dateLabel) intro.push(countdown + " until your " + examName + " exam on " + dateLabel + ".");
  if (summary.answered > 0) {
    intro.push("You have answered " + summary.answered + " " + examName + (summary.answered === 1 ? " question" : " questions") +
      ", with " + summary.correct + " correct" + (accuracy !== null ? " (" + accuracy + "% accuracy)" : "") + ".");
  } else {
    intro.push("No saved practice answers for " + examName + " yet. Answer 10 questions to start your report.");
  }
  const list: string[] = [];
  if (summary.latestMock) {
    list.push("Latest " + summary.latestMock.kind.toLowerCase() + ": " + summary.latestMock.correct + " / " + summary.latestMock.total + ".");
  }
  if (summary.mocksFinished > 0) {
    list.push("Mocks finished: " + summary.mocksFinished + ".");
  }
  if (summary.weakSubjects.length) {
    list.push("Weakest subjects: " + summary.weakSubjects.map((subject) => subject.label + " " + subject.accuracy + "%").join(", ") + ".");
  } else if (summary.answered > 0) {
    list.push("All practised subjects are at 100%. Try a readiness check for a broader view.");
  }
  const optInNote = payload.dailyNudge
    ? "You asked for a short daily countdown until your exam. You can stop these emails at any time using the link below."
    : "You are on the Arthic updates list for study news. This one email was requested by you.";
  const body = emailShell({
    heading: "Your " + examName + " progress summary",
    intro,
    listTitle: "Your snapshot",
    list,
    ctaLabel: "Try the readiness check",
    ctaUrl: readinessUrl,
    secondaryLinks: [
      { label: "Open your progress report", url: progressUrl },
      { label: "Open your study plan", url: baseUrl + "/plan.html?exam=" + encodeURIComponent(payload.exam) },
    ],
    optInNote,
    unsubscribe,
  });
  return {
    subject: countdown ? "Your " + examName + " progress summary · " + countdown : "Your " + examName + " progress summary",
    html: body.html,
    text: body.text,
    tag: "study-progress",
  };
}

export function buildProgressBackupEmail(
  code: string,
  baseUrl: string,
): StudyEmailMessage {
  const progressUrl = baseUrl + "/progress.html";
  const restoreUrl = progressUrl + "#restore=" + code;
  const body = emailShell({
    heading: "Your Arthic progress backup",
    intro: [
      "Here is your progress backup. Open the restore link on your new phone or laptop to bring back your saved progress and weak-topic history.",
      "Cleared your browser data? Open this email again and use the same link, or paste the backup code on the progress page.",
    ],
    codeTitle: "Backup code",
    codeBlock: code,
    ctaLabel: "Restore my progress",
    ctaUrl: restoreUrl,
    secondaryLinks: [
      { label: "Open the progress page", url: progressUrl },
      { label: "Practice", url: baseUrl + "/practice.html" },
    ],
    optInNote: "This one-time backup email was requested by you. It does not add you to the updates list.",
  });
  return {
    subject: "Your Arthic progress backup",
    html: body.html,
    text: body.text,
    tag: "progress-backup",
  };
}

export function buildDailyNudgeEmail(
  input: { exam: string; examDate: string; baseUrl: string; token: string },
  now = Date.now(),
): StudyEmailMessage {
  const examName = STUDY_EXAMS[input.exam] ?? input.exam;
  const dateLabel = formatStudyEmailDate(input.examDate);
  const countdown = studyCountdownLine(input.examDate, now) || "Your exam is coming up";
  const planUrl = input.baseUrl + "/plan.html?exam=" + encodeURIComponent(input.exam);
  const unsubscribe = unsubscribeUrl(input.baseUrl, input.token);
  const intro = dateLabel
    ? [countdown + " until your " + examName + " exam on " + dateLabel + "."]
    : [countdown + " for your " + examName + " exam."];
  const list = countdown === "Exam is today"
    ? ["Keep today light: read your revision notes, skip long mocks and rest before the exam."]
    : [
        "Open today's sprint: one review task, one weak-topic task and one exam-step task.",
        "Answer 10 questions and read every explanation.",
      ];
  const body = emailShell({
    heading: countdown + " for " + examName,
    intro,
    listTitle: "Today's nudge",
    list,
    ctaLabel: "Open today's plan",
    ctaUrl: planUrl,
    secondaryLinks: [
      { label: "Revision notes", url: input.baseUrl + "/revision-" + input.exam.toLowerCase() + ".html" },
    ],
    optInNote: "You are getting this short daily nudge because you asked for study emails. You can stop them at any time.",
    unsubscribe,
  });
  return {
    subject: countdown + " until " + examName + " · Arthic",
    html: body.html,
    text: body.text,
    tag: "study-nudge",
  };
}

export function buildUnsubscribePage(baseUrl: string): string {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Unsubscribed from study emails | Arthic</title>
<style>
  body { margin:0; padding:32px 16px; background:#f7f6f2; color:#17191c; font-family:Arial,Helvetica,sans-serif; }
  main { max-width:560px; margin:0 auto; padding:28px; background:#fff; border:2px solid #17191c; border-radius:12px; }
  h1 { margin:0 0 12px; font-size:26px; line-height:1.25; }
  p { margin:0 0 16px; font-size:16px; line-height:1.55; }
  a { color:#17191c; font-weight:700; }
</style>
</head>
<body>
<main>
  <p style="margin:0 0 12px;font-size:14px;font-weight:700;letter-spacing:0.04em;">ARTHIC</p>
  <h1>You are unsubscribed.</h1>
  <p>You will not get any more study-tool emails or daily countdown nudges from Arthic.</p>
  <p><a href="${escapeHtml(baseUrl)}/practice.html">Return to practice</a></p>
</main>
</body>
</html>`;
}

export async function sendStudyEmailMessage(
  config: StudyEmailConfig,
  to: string,
  message: StudyEmailMessage,
  unsubscribeLink?: string,
): Promise<{ ok: true } | { ok: false; status: number }> {
  try {
    const response = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + config.apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        from: config.from,
        to: [to],
        reply_to: REPLY_TO,
        subject: message.subject,
        html: message.html,
        text: message.text,
        ...(unsubscribeLink
          ? {
              headers: {
                "List-Unsubscribe": "<" + unsubscribeLink + ">",
                "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
              },
            }
          : {}),
        tags: [{ name: "type", value: message.tag }],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) {
      const failure = await response.json().catch(() => null) as { name?: unknown } | null;
      console.error(
        "study email send failed",
        response.status,
        typeof failure?.name === "string" ? failure.name : "unknown",
      );
      return { ok: false, status: response.status };
    }
    return { ok: true };
  } catch (error) {
    console.error("study email send failed", error instanceof Error ? error.name : "unknown");
    return { ok: false, status: 0 };
  }
}
