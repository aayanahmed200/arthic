import type { VercelRequest, VercelResponse } from "@vercel/node";
import { sql, ensureTables, isUnavailableError } from "./_db.js";
import { checkRateLimit } from "./_rate_limit.js";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const EXAMS = new Set(["LCAT", "NET", "CSS", "MDCAT"]);
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// POST /api/subscribe — public
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method not allowed" });
  }

  // Storage first: without a database the limiter would fail closed and the
  // visitor would get a protection error instead of the honest one.
  if (!process.env.POSTGRES_URL) {
    return res.status(503).json({ error: "signups aren't connected to storage yet — check back soon." });
  }

  // generous — this isn't a paid-API endpoint, mainly guarding against a
  // scripted spam loop filling the waitlist table with junk.
  if (!(await checkRateLimit(req, res, "subscribe", 10, 60))) return;

  const body = (req.body ?? {}) as Record<string, unknown>;

  // honeypot — real visitors never fill this hidden field; bots posting
  // straight to the API often do. Pretend success, skip the insert.
  if (String(body.website ?? "").trim()) {
    return res.status(201).json({ ok: true });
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
