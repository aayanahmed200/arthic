import type { VercelRequest, VercelResponse } from "@vercel/node";
import { RETIRED_NEAR_DUPLICATE_IDS, SAMPLE_QUESTIONS } from "./_sample-content.js";
import { sql, isUnavailableError } from "../_db.js";
import { checkRateLimit } from "../_rate_limit.js";
import { guardApi } from "../_telemetry.js";
import { ensureReportTable, REPORT_REASONS, REPORT_NOTE_MAX } from "../_reports.js";

const QUESTION_ID_RE = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;
const SUPPORTED_EXAMS = ["LCAT", "NET", "CSS", "MDCAT"];

interface QuestionSnapshot {
  id: string;
  examCode: string;
  subjectCode: string;
  topic: string;
  prompt: string;
  options: Array<{ key: string; text: string }>;
  answer: string;
  explanation: string;
  takeaway: string;
}

function cleanNote(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, REPORT_NOTE_MAX);
}

async function findQuestion(questionId: string): Promise<QuestionSnapshot | null> {
  if (process.env.POSTGRES_URL) {
    try {
      const { rows } = await sql`
        SELECT id, exam_code, subject_code, topic, prompt, options,
               answer_key, explanation, takeaway
        FROM question_bank
        WHERE id = ${questionId} AND is_published = true AND is_archived = false
          AND exam_code IN ('LCAT', 'NET', 'CSS', 'MDCAT')
        LIMIT 1
      `;
      if (rows[0]) {
        const row = rows[0] as Record<string, unknown>;
        const rawOptions = typeof row.options === "string" ? JSON.parse(row.options) : row.options;
        if (Array.isArray(rawOptions)) {
          return {
            id: String(row.id),
            examCode: String(row.exam_code),
            subjectCode: String(row.subject_code),
            topic: String(row.topic ?? ""),
            prompt: String(row.prompt ?? ""),
            options: rawOptions.map((raw) => {
              const option = raw as Record<string, unknown>;
              return { key: String(option.key), text: String(option.text) };
            }),
            answer: String(row.answer_key ?? ""),
            explanation: String(row.explanation ?? ""),
            takeaway: String(row.takeaway ?? ""),
          };
        }
      }
    } catch (error) {
      console.error("report question lookup failed", error);
    }
  }

  const sample = SAMPLE_QUESTIONS.find((question) => question.id === questionId);
  if (!sample) return null;
  return {
    id: sample.id,
    examCode: sample.examCode,
    subjectCode: sample.subjectCode,
    topic: sample.topic,
    prompt: sample.prompt,
    options: sample.options,
    answer: sample.answer,
    explanation: sample.explanation,
    takeaway: sample.takeaway,
  };
}

async function handle(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method not allowed" });
  }

  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");

  // Storage first, so a visitor without a database hears the honest reason.
  if (!process.env.POSTGRES_URL) {
    return res.status(503).json({ error: "question reports aren't connected to storage yet — check back soon." });
  }

  if (!(await checkRateLimit(req, res, "study-report", 12, 60))) return;

  const body = req.body && typeof req.body === "object" && !Array.isArray(req.body)
    ? req.body as Record<string, unknown>
    : {};

  // Honeypot: a filled hidden field means a bot. Pretend success, store nothing.
  if (String(body.website ?? "").trim()) {
    return res.status(201).json({ ok: true });
  }

  const questionId = typeof body.questionId === "string" ? body.questionId.trim() : "";
  const reason = typeof body.reason === "string" ? body.reason.trim() : "";
  const note = cleanNote(body.note);

  if (!QUESTION_ID_RE.test(questionId)) {
    return res.status(400).json({ error: "provide a valid question ID." });
  }
  if (!REPORT_REASONS.has(reason)) {
    return res.status(400).json({ error: "choose what is wrong: a wrong answer or an unclear explanation." });
  }
  if (RETIRED_NEAR_DUPLICATE_IDS.has(questionId)) {
    return res.status(404).json({ error: "that question is no longer available." });
  }

  const question = await findQuestion(questionId);
  if (!question || !SUPPORTED_EXAMS.includes(question.examCode)) {
    return res.status(404).json({ error: "that question is not available." });
  }

  try {
    await ensureReportTable();
    const { rows } = await sql`
      INSERT INTO question_reports (
        question_id, exam_code, subject_code, topic, prompt, options,
        answer_key, explanation, takeaway, reason, note, status
      )
      VALUES (
        ${question.id}, ${question.examCode}, ${question.subjectCode}, ${question.topic},
        ${question.prompt}, ${JSON.stringify(question.options)}::jsonb, ${question.answer},
        ${question.explanation}, ${question.takeaway}, ${reason}, ${note || null}, 'open'
      )
      RETURNING id
    `;
    return res.status(201).json({ ok: true, reportId: Number((rows[0] as Record<string, unknown> | undefined)?.id ?? 0) });
  } catch (error) {
    console.error("question report insert failed", error);
    if (isUnavailableError(error)) {
      return res.status(503).json({ error: "reports can't be saved right now — try again shortly." });
    }
    return res.status(500).json({ error: "the report could not be saved." });
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  await guardApi("study/report", req, res, () => handle(req, res));
}
