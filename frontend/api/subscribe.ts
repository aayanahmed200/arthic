import type { VercelRequest, VercelResponse } from "@vercel/node";
import { sql, ensureTables, isUnavailableError } from "./_db.js";
import { checkRateLimit } from "./_rate_limit.js";
import { parseProgressBackupBody } from "./_progress-backup.js";
import {
  buildDailyNudgeEmail,
  buildProgressBackupEmail,
  buildStudyPlanEmail,
  buildStudyProgressEmail,
  buildUnsubscribePage,
  newUnsubscribeToken,
  parseStudyEmailBody,
  sendStudyEmailMessage,
  studyEmailRedirect,
  studyEmailResendConfig,
  STUDY_EXAMS,
  type StudyEmailPayload,
} from "./_study-email.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EXAMS = new Set(["LCAT", "NET", "CSS", "MDCAT"]);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TOKEN_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function queryValue(req: VercelRequest, key: string): string {
  const raw = req.query?.[key];
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value === "string") return value;
  try {
    return new URL(req.url ?? "", "http://localhost").searchParams.get(key) ?? "";
  } catch {
    return "";
  }
}

function headerValue(req: VercelRequest, key: string): string {
  const raw = req.headers[key];
  return Array.isArray(raw) ? raw[0] ?? "" : raw ?? "";
}

function todayKeyUtc(now = Date.now()): string {
  return new Date(now).toISOString().slice(0, 10);
}

function unsubscribeLink(baseUrl: string, token: string): string {
  return baseUrl + "/api/subscribe?action=unsubscribe&token=" + encodeURIComponent(token);
}

async function handleUnsubscribe(req: VercelRequest, res: VercelResponse): Promise<void> {
  res.setHeader("Cache-Control", "no-store");
  const token = queryValue(req, "token").trim();
  if (!TOKEN_RE.test(token)) {
    res.status(400).json({ error: "invalid unsubscribe link" });
    return;
  }
  if (!process.env.POSTGRES_URL) {
    res.status(503).json({ error: "study emails are not connected to storage yet." });
    return;
  }
  try {
    await ensureTables();
    const { rows } = await sql`
      UPDATE subscribers
      SET study_emails = FALSE,
          unsubscribed_at = COALESCE(unsubscribed_at, now())
      WHERE unsubscribe_token = ${token}
      RETURNING email
    `;
    const baseUrl = studyEmailRedirect(req.headers.host);
    if (req.method === "GET") {
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.status(200).send(buildUnsubscribePage(baseUrl));
    } else {
      res.status(200).json({ ok: true, updated: rows.length > 0 });
    }
  } catch (err) {
    console.error("unsubscribe update failed", err);
    if (isUnavailableError(err)) {
      res.status(503).json({ error: "study emails are not available right now — try again shortly." });
      return;
    }
    res.status(500).json({ error: "something went wrong" });
  }
}

async function handleDaily(req: VercelRequest, res: VercelResponse): Promise<void> {
  res.setHeader("Cache-Control", "no-store");
  const secret = process.env.CRON_SECRET?.trim() ?? "";
  if (!secret) {
    res.status(503).json({ error: "daily email job is not configured" });
    return;
  }
  if (headerValue(req, "authorization") !== "Bearer " + secret) {
    res.status(401).json({ error: "unauthorized" });
    return;
  }
  if (!process.env.POSTGRES_URL) {
    res.status(503).json({ error: "study emails are not connected to storage yet." });
    return;
  }
  const config = studyEmailResendConfig();
  if (!config) {
    res.status(503).json({ error: "study-tool emails are not set up yet." });
    return;
  }

  try {
    await ensureTables();
    const today = todayKeyUtc();
    const baseUrl = studyEmailRedirect(req.headers.host);
    const { rows } = await sql`
      SELECT email, exam, exam_date, unsubscribe_token
      FROM subscribers
      WHERE study_emails = TRUE
        AND unsubscribed_at IS NULL
        AND exam IS NOT NULL
        AND exam_date IS NOT NULL
        AND exam_date >= ${today}
        AND unsubscribe_token IS NOT NULL
        AND (last_study_email_on IS NULL OR last_study_email_on <> ${today})
      ORDER BY last_study_email_on NULLS FIRST, created_at ASC
      LIMIT 20
    `;

    let sent = 0;
    let failed = 0;
    for (const row of rows) {
      const email = String(row.email ?? "").trim().toLowerCase();
      const exam = String(row.exam ?? "").trim().toUpperCase();
      const examDate = String(row.exam_date ?? "").trim();
      const token = String(row.unsubscribe_token ?? "").trim();
      if (!email || !STUDY_EXAMS[exam] || !DATE_RE.test(examDate) || !TOKEN_RE.test(token)) continue;
      const message = buildDailyNudgeEmail({ exam, examDate, baseUrl, token });
      const result = await sendStudyEmailMessage(config, email, message, unsubscribeLink(baseUrl, token));
      if (!result.ok) {
        failed += 1;
        continue;
      }
      sent += 1;
      try {
        await sql`
          UPDATE subscribers
          SET last_study_email_on = ${today}
          WHERE email = ${email} AND unsubscribe_token = ${token}
        `;
      } catch (err) {
        console.error("daily email marker update failed", err);
      }
    }
    res.status(200).json({ ok: true, sent, failed });
  } catch (err) {
    console.error("daily study email job failed", err);
    if (isUnavailableError(err)) {
      res.status(503).json({ error: "study emails are not connected to storage yet." });
      return;
    }
    res.status(500).json({ error: "study email job failed" });
  }
}

async function handleStudyEmail(
  req: VercelRequest,
  res: VercelResponse,
  body: Record<string, unknown>,
): Promise<void> {
  const parsed = parseStudyEmailBody(body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }
  const payload: StudyEmailPayload = parsed.value;
  const config = studyEmailResendConfig();
  if (!config) {
    res.status(503).json({ error: "study-tool emails are not set up yet." });
    return;
  }

  const baseUrl = studyEmailRedirect(req.headers.host);
  const freshToken = newUnsubscribeToken();
  let savedToken = freshToken;
  try {
    await ensureTables();
    const result = await sql`
      INSERT INTO subscribers (email, exam, exam_date, unsubscribe_token, study_emails, unsubscribed_at)
      VALUES (${payload.email}, ${payload.exam}, ${payload.examDate}, ${freshToken}, ${payload.dailyNudge}, NULL)
      ON CONFLICT (email) DO UPDATE SET
        exam = COALESCE(EXCLUDED.exam, subscribers.exam),
        exam_date = COALESCE(EXCLUDED.exam_date, subscribers.exam_date),
        unsubscribe_token = COALESCE(subscribers.unsubscribe_token, EXCLUDED.unsubscribe_token),
        study_emails = CASE WHEN ${payload.dailyNudge} THEN TRUE ELSE COALESCE(subscribers.study_emails, FALSE) END,
        unsubscribed_at = CASE WHEN ${payload.dailyNudge} THEN NULL ELSE subscribers.unsubscribed_at END
      RETURNING unsubscribe_token
    `;
    const token = result.rows?.[0]?.unsubscribe_token;
    if (typeof token === "string" && TOKEN_RE.test(token)) savedToken = token;
  } catch (err) {
    const message = String((err as Error)?.message).toLowerCase();
    if (!message.includes("duplicate") && !String((err as { code?: string })?.code ?? "").startsWith("23505")) {
      console.error("study email subscribe failed", err);
      if (isUnavailableError(err)) {
        res.status(503).json({ error: "study emails can't be saved right now — try again shortly." });
        return;
      }
      res.status(500).json({ error: "something went wrong" });
      return;
    }
  }

  const message = payload.kind === "plan"
    ? buildStudyPlanEmail(payload, baseUrl, savedToken)
    : buildStudyProgressEmail(payload, baseUrl, savedToken);
  const result = await sendStudyEmailMessage(config, payload.email, message, unsubscribeLink(baseUrl, savedToken));
  if (!result.ok) {
    res.status(502).json({ error: "The email could not be sent right now. Try again shortly." });
    return;
  }
  res.status(200).json({ ok: true, sent: true, onUpdatesList: true, dailyNudge: payload.dailyNudge });
}

async function handleProgressBackup(
  req: VercelRequest,
  res: VercelResponse,
  body: Record<string, unknown>,
): Promise<void> {
  res.setHeader("Cache-Control", "no-store");
  if (String(body.website ?? "").trim()) {
    res.status(201).json({ ok: true });
    return;
  }
  const parsed = parseProgressBackupBody(body);
  if (!parsed.ok) {
    res.status(400).json({ error: parsed.error });
    return;
  }
  if (!(await checkRateLimit(req, res, "progress-backup", 5, 600))) return;
  const config = studyEmailResendConfig();
  if (!config) {
    res.status(503).json({ error: "Backup emails are not set up yet. Copy the backup code instead." });
    return;
  }
  const baseUrl = studyEmailRedirect(req.headers.host);
  const message = buildProgressBackupEmail(parsed.value.code, baseUrl);
  const result = await sendStudyEmailMessage(config, parsed.value.email, message);
  if (!result.ok) {
    res.status(502).json({ error: "The backup email could not be sent right now. Try again shortly." });
    return;
  }
  res.status(200).json({ ok: true, sent: true });
}

// GET /api/subscribe?action=unsubscribe&token=… — one-click unsubscribe page
// GET /api/subscribe?action=daily — Vercel cron daily study nudge
// POST /api/subscribe — updates list signup, or a study-tool email request
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const method = req.method ?? "GET";
  if (method !== "POST" && method !== "GET") {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "method not allowed" });
  }
  const action = queryValue(req, "action");
  if (method === "GET") {
    if (action === "unsubscribe") return handleUnsubscribe(req, res);
    if (action === "daily") return handleDaily(req, res);
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method not allowed" });
  }

  const body = (req.body && typeof req.body === "object" ? req.body : {}) as Record<string, unknown>;

  // Progress backup email is one-time and needs no list row or storage.
  if (body.action === "backup") return handleProgressBackup(req, res, body);

  // Storage first: without a database the limiter would fail closed and the
  // visitor would get a protection error instead of the honest one.
  if (!process.env.POSTGRES_URL) {
    return res.status(503).json({ error: "signups aren't connected to storage yet — check back soon." });
  }

  if (action === "unsubscribe") return handleUnsubscribe(req, res);

  // generous — this isn't a paid-API endpoint, mainly guarding against a
  // scripted spam loop filling the waitlist table with junk.
  if (!(await checkRateLimit(req, res, "subscribe", 10, 60))) return;

  // honeypot — real visitors never fill this hidden field; bots posting
  // straight to the API often do. Pretend success, skip the insert.
  if (String(body.website ?? "").trim()) {
    return res.status(201).json({ ok: true });
  }

  if (body.action === "plan" || body.action === "progress") {
    return handleStudyEmail(req, res, body);
  }

  const email = String(body.email ?? "").trim().toLowerCase();

  if (!email || email.length > 254 || !EMAIL_RE.test(email)) {
    return res.status(400).json({ error: "please provide a valid email address" });
  }

  const rawExam = String(body.exam ?? "").trim().toUpperCase();
  const exam = EXAMS.has(rawExam) ? rawExam : null;
  const rawDate = String(body.examDate ?? "").trim();
  let examDate: string | null = null;
  if (rawDate) {
    const parsed = new Date(rawDate + "T00:00:00Z");
    if (!DATE_RE.test(rawDate) || Number.isNaN(parsed.getTime()) || parsed.getUTCFullYear() < 2020 || parsed.getUTCFullYear() > 2100) {
      return res.status(400).json({ error: "please enter a valid exam date" });
    }
    examDate = rawDate;
  }

  try {
    await ensureTables();
    await sql`
      INSERT INTO subscribers (email, exam, exam_date)
      VALUES (${email}, ${exam}, ${examDate})
      ON CONFLICT (email) DO UPDATE SET
        exam = COALESCE(EXCLUDED.exam, subscribers.exam),
        exam_date = COALESCE(EXCLUDED.exam_date, subscribers.exam_date)
    `;
  } catch (err) {
    // already on the list — respond as success either way, don't leak state
    const message = String((err as Error)?.message).toLowerCase();
    if (!message.includes("duplicate") && !String((err as { code?: string })?.code ?? "").startsWith("23505")) {
      console.error("subscribe insert failed", err);
      if (isUnavailableError(err)) {
        return res.status(503).json({ error: "signups can't be saved right now — try again shortly." });
      }
      return res.status(500).json({ error: "something went wrong" });
    }
  }

  return res.status(201).json({ ok: true });
}
