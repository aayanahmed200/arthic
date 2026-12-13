import type { VercelRequest, VercelResponse } from "@vercel/node";
import { RETIRED_NEAR_DUPLICATE_IDS, SAMPLE_QUESTIONS } from "./_sample-content.js";
import { sql } from "../_db.js";
import { checkRateLimit } from "../_rate_limit.js";
import { guardApi } from "../_telemetry.js";

const MAX_IDS = 20;
const ID_MAX = 100;

type Key = { answer: string; explanation: string; takeaway: string };

/**
 * Sends the key and the explanation for a small set of questions in one
 * request. The practice board asks for its ten questions up front, so an
 * answer is marked the moment a delegate taps it.
 */
async function handle(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method not allowed" });
  }
  if (!(await checkRateLimit(req, res, "study-answers", 60, 60))) return;

  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");

  const body = req.body && typeof req.body === "object" && !Array.isArray(req.body)
    ? req.body as Record<string, unknown> : {};
  const raw = Array.isArray(body.ids) ? body.ids : [];
  const ids = [...new Set(
    raw
      .filter((value): value is string => typeof value === "string")
      .map((value) => value.trim())
      .filter((value) => value.length > 0 && value.length <= ID_MAX)
      .filter((value) => !RETIRED_NEAR_DUPLICATE_IDS.has(value)),
  )].slice(0, MAX_IDS);

  if (!ids.length) return res.status(400).json({ error: "provide at least one question ID." });

  const keys = new Map<string, Key>();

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
    if (sample) {
      keys.set(id, {
        answer: sample.answer,
        explanation: sample.explanation,
        takeaway: sample.takeaway,
      });
    }
  }

  const answers = ids
    .map((id) => {
      const key = keys.get(id);
      return key ? { id, ...key } : null;
    })
    .filter(Boolean);

  return res.status(200).json({ answers });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  await guardApi("study/answers", req, res, () => handle(req, res));
}
