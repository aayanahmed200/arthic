import type { VercelRequest, VercelResponse } from "@vercel/node";
import { RETIRED_NEAR_DUPLICATE_IDS, SAMPLE_QUESTIONS } from "./_sample-content.js";
import { sql } from "../_db.js";
import { checkRateLimit } from "../_rate_limit.js";
import { guardApi } from "../_telemetry.js";
import { handleReport } from "./_report-route.js";

const QUESTION_ID_MAX = 100;
const BATCH_MAX_IDS = 20;

async function handle(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method not allowed" });
  }
  const actionBody = req.body && typeof req.body === "object" && !Array.isArray(req.body)
    ? req.body as Record<string, unknown> : {};
  if (actionBody.action === "report") return handleReport(req, res);

  if (!(await checkRateLimit(req, res, "study-check", 30, 60))) return;

  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const body = req.body && typeof req.body === "object" && !Array.isArray(req.body)
    ? req.body as Record<string, unknown> : {};
  const questionId = typeof body.questionId === "string" ? body.questionId.trim() : "";
  const selectedOption = typeof body.selectedOption === "string" ? body.selectedOption.trim().toUpperCase() : "";

  // A set asks for its keys in one request, so a tap is marked at once.
  if (Array.isArray(body.ids) && !selectedOption) {
    const ids = [...new Set(
      (body.ids as unknown[])
        .filter((value): value is string => typeof value === "string")
        .map((value) => value.trim())
        .filter((value) => value.length > 0 && value.length <= QUESTION_ID_MAX)
        .filter((value) => !RETIRED_NEAR_DUPLICATE_IDS.has(value)),
    )].slice(0, BATCH_MAX_IDS);
    if (!ids.length) return res.status(400).json({ error: "provide at least one question ID." });

    // A normal quiz preload asks for its 10 or 20 questions once. Charge each
    // requested key against a shared per-IP budget so a script cannot walk the
    // whole bank through 20-ID batches. A student who starts two sets in a
    // minute stays well inside this limit.
    if (!(await checkRateLimit(req, res, "study-check-batch", 60, 60, ids.length))) return;

    const keys = new Map<string, {
      answer: string;
      explanation: string;
      takeaway: string;
      optionNotes?: Array<{ key: string; note: string }>;
      urduHint?: { word: string; urdu: string };
    }>();
    if (process.env.POSTGRES_URL) {
      try {
        const { rows } = await sql`
          SELECT id, answer_key, explanation, takeaway
          FROM question_bank
          WHERE id = ANY(string_to_array(${ids.join(",")}, ',')) AND is_published = true AND is_archived = false
            AND exam_code IN ('LCAT', 'NET', 'CSS', 'MDCAT')
        `;
        for (const row of rows as Array<Record<string, unknown>>) {
          keys.set(String(row.id), {
            answer: String(row.answer_key),
            explanation: String(row.explanation),
            takeaway: String(row.takeaway),
          });
        }
      } catch (error) {
        console.error("answer preload failed", error);
      }
    }
    for (const id of ids) {
      if (keys.has(id)) continue;
      const sample = SAMPLE_QUESTIONS.find((item) => item.id === id);
      if (sample) keys.set(id, { answer: sample.answer, explanation: sample.explanation, takeaway: sample.takeaway });
    }
    // Pilot review notes live with the bundled bank. Attach them even when the
    // published database row supplies the explanation, so the screen shows them.
    for (const id of ids) {
      const key = keys.get(id);
      const reviewed = SAMPLE_QUESTIONS.find((item) => item.id === id);
      if (!key || !reviewed) continue;
      if (reviewed.optionNotes?.length) key.optionNotes = reviewed.optionNotes;
      if (reviewed.urduHint) key.urduHint = reviewed.urduHint;
    }
    return res.status(200).json({
      answers: ids
        .map((id) => {
          const key = keys.get(id);
          return key ? { id, ...key } : null;
        })
        .filter(Boolean),
    });
  }

  if (!questionId || questionId.length > QUESTION_ID_MAX || !/^[A-F]$/.test(selectedOption)) {
    return res.status(400).json({ error: "provide a question ID and one answer option (A–F)." });
  }

  if (RETIRED_NEAR_DUPLICATE_IDS.has(questionId)) {
    return res.status(404).json({ error: "that question is no longer available." });
  }

  let question: {
    id: string;
    answer: string;
    explanation: string;
    takeaway: string;
    options: Array<{ key: string; text: string }>;
  } | null = null;
  let bankUnavailable = false;

  if (process.env.POSTGRES_URL) {
    try {
      const { rows } = await sql`
        SELECT id, answer_key, explanation, takeaway, options
        FROM question_bank
        WHERE id = ${questionId} AND is_published = true AND is_archived = false
          AND exam_code IN ('LCAT', 'NET', 'CSS', 'MDCAT')
        LIMIT 1
      `;
      if (rows[0]) {
        const row = rows[0] as Record<string, unknown>;
        const rawOptions = typeof row.options === "string" ? JSON.parse(row.options) : row.options;
        if (!Array.isArray(rawOptions)) return res.status(503).json({ error: "question data is unavailable." });
        question = {
          id: String(row.id),
          answer: String(row.answer_key),
          explanation: String(row.explanation),
          takeaway: String(row.takeaway),
          options: rawOptions.map((raw) => {
            const option = raw as Record<string, unknown>;
            return { key: String(option.key), text: String(option.text) };
          }),
        };
      }
    } catch (error) {
      console.error("published question check failed", error);
      bankUnavailable = true;
    }
  }

  if (!question) {
    const sample = SAMPLE_QUESTIONS.find((item) => item.id === questionId);
    if (sample) question = sample;
  }
  if (!question) {
    return res.status(bankUnavailable ? 503 : 404).json({
      error: bankUnavailable ? "answer checking is temporarily unavailable." : "that question is not available.",
    });
  }
  if (!question.options.some((option) => option.key === selectedOption)) {
    return res.status(400).json({ error: "that answer option is not available for this question." });
  }

  const isCorrect = selectedOption === question.answer;
  const reviewed = SAMPLE_QUESTIONS.find((item) => item.id === question.id);
  return res.status(200).json({
    questionId: question.id,
    selectedOption,
    correctOption: question.answer,
    isCorrect,
    explanation: question.explanation,
    takeaway: question.takeaway,
    ...(reviewed?.optionNotes?.length ? { optionNotes: reviewed.optionNotes } : {}),
    ...(reviewed?.urduHint ? { urduHint: reviewed.urduHint } : {}),
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  await guardApi("study/check", req, res, () => handle(req, res));
}
