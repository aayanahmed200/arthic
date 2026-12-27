import type { VercelRequest, VercelResponse } from "@vercel/node";
import { RETIRED_NEAR_DUPLICATE_IDS, SAMPLE_QUESTIONS } from "./_sample-content.js";
import type { PrivateStudyQuestion } from "./_sample-content.js";
import { sql } from "../_db.js";
import { guardApi } from "../_telemetry.js";
import { classifyPracticeDifficulty } from "../../src/data/question-difficulty.js";

const SUPPORTED_EXAMS = new Set(["LCAT", "NET", "CSS", "MDCAT"]);
const DATA_VERSION = "arthic-original-four-track-v24-10000";
const SOURCE_NOTE = "Exam-aligned Arthic practice question, modelled on past-paper patterns.";

function normalizedSubjectCode(examCode: string, subjectCode: string): string {
  return examCode === "LCAT" && ["ENGLISH", "LOGIC", "ANALYTICAL"].includes(subjectCode)
    ? "VERBAL"
    : subjectCode;
}

interface PublicQuestion {
  id: string;
  examCode: string;
  subjectCode: string;
  topic: string;
  prompt: string;
  instruction: string;
  options: Array<{ key: string; text: string }>;
  sourceKind: string;
  sourceNote: string;
  difficulty: string;
  examYear: number | null;
  examMonth: number | null;
  examSession: string | null;
}

let samplePublicCache: PublicQuestion[] | null = null;

function publicFromSample(question: PrivateStudyQuestion): PublicQuestion {
  return {
    id: question.id,
    examCode: question.examCode,
    subjectCode: normalizedSubjectCode(question.examCode, question.subjectCode),
    topic: question.topic,
    prompt: question.prompt,
    instruction: question.instruction,
    options: question.options,
    sourceKind: question.sourceKind,
    sourceNote: question.sourceNote ?? SOURCE_NOTE,
    difficulty: question.difficulty ?? classifyPracticeDifficulty(question),
    examYear: question.examYear ?? null,
    examMonth: question.examMonth ?? null,
    examSession: question.examSession ?? null,
  };
}

function allSamplePublic(): PublicQuestion[] {
  if (!samplePublicCache) samplePublicCache = SAMPLE_QUESTIONS.map(publicFromSample);
  return samplePublicCache;
}

function toPublishedQuestion(row: Record<string, unknown>): PublicQuestion | null {
  const rawOptions = typeof row.options === "string" ? JSON.parse(row.options) : row.options;
  if (!Array.isArray(rawOptions)) return null;
  const examCode = String(row.exam_code);
  return {
    id: String(row.id),
    examCode,
    subjectCode: normalizedSubjectCode(examCode, String(row.subject_code)),
    topic: String(row.topic),
    prompt: String(row.prompt),
    instruction: String(row.instruction || "Choose one answer."),
    options: rawOptions.map((raw) => {
      const option = raw as Record<string, unknown>;
      return { key: String(option.key), text: String(option.text) };
    }),
    sourceKind: String(row.source_kind),
    sourceNote: typeof row.source_note === "string" ? row.source_note : SOURCE_NOTE,
    difficulty: ["EASY", "STANDARD", "CHALLENGING"].includes(String(row.difficulty))
      ? String(row.difficulty)
      : classifyPracticeDifficulty({
          examCode,
          subjectCode: String(row.subject_code),
          topic: String(row.topic),
          prompt: String(row.prompt),
        }),
    examYear: Number.isInteger(Number(row.exam_year)) && row.exam_year !== null ? Number(row.exam_year) : null,
    examMonth: Number.isInteger(Number(row.exam_month)) && Number(row.exam_month) >= 1 && Number(row.exam_month) <= 12 ? Number(row.exam_month) : null,
    examSession: typeof row.exam_session === "string" ? row.exam_session : null,
  };
}

async function mergedQuestions(examCode?: string): Promise<PublicQuestion[]> {
  const base = allSamplePublic().filter((question) => !examCode || question.examCode === examCode);
  const merged = new Map<string, PublicQuestion>();
  base.forEach((question) => merged.set(question.id, question));

  if (process.env.POSTGRES_URL) {
    try {
      const { rows } = await sql`
        SELECT id, exam_code, subject_code, topic, prompt, instruction, options,
               source_kind, source_note, difficulty, exam_year, exam_month, exam_session
        FROM question_bank
        WHERE is_published = true AND is_archived = false
          AND exam_code IN ('LCAT', 'NET', 'CSS', 'MDCAT')
        ORDER BY exam_code, subject_code, topic, id
        LIMIT 900
      `;
      rows
        .map((row) => toPublishedQuestion(row as Record<string, unknown>))
        .filter((question): question is PublicQuestion =>
          question !== null &&
          SUPPORTED_EXAMS.has(question.examCode) &&
          !RETIRED_NEAR_DUPLICATE_IDS.has(question.id) &&
          (!examCode || question.examCode === examCode)
        )
        .forEach((question) => merged.set(question.id, question));
    } catch (error) {
      console.error("published question bank read failed", error);
    }
  }
  return Array.from(merged.values());
}

function shuffled<T>(list: T[]): T[] {
  for (let index = list.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [list[index], list[swap]] = [list[swap], list[index]];
  }
  return list;
}

function sampleQuestions(perExam: number): PublicQuestion[] {
  const out: PublicQuestion[] = [];
  for (const examCode of ["LCAT", "NET", "CSS", "MDCAT"]) {
    const pool = shuffled(allSamplePublic().filter((question) => question.examCode === examCode));
    const picked: PublicQuestion[] = [];
    // One tricky, one exam-level and one easy question come first, so the home
    // preview shows real exam depth. Any gap is filled from the rest of the pool.
    for (const band of ["CHALLENGING", "STANDARD", "EASY"]) {
      if (picked.length >= perExam) break;
      const next = pool.find((question) => !picked.includes(question) && (question.difficulty ?? "STANDARD") === band);
      if (next) picked.push(next);
    }
    for (const question of pool) {
      if (picked.length >= perExam) break;
      if (!picked.includes(question)) picked.push(question);
    }
    out.push(...picked.slice(0, Math.min(perExam, pool.length)));
  }
  return out;
}

function metaQuestions(examCode?: string): Array<{ id: string; examCode: string; subjectCode: string; topic: string }> {
  return SAMPLE_QUESTIONS
    .filter((question) => !examCode || question.examCode === examCode)
    .map((question) => ({
      id: question.id,
      examCode: question.examCode,
      subjectCode: normalizedSubjectCode(question.examCode, question.subjectCode),
      topic: question.topic,
    }));
}

async function handle(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "method not allowed" });
  }
  res.setHeader("X-Content-Type-Options", "nosniff");

  const query = (req.query ?? {}) as Record<string, string | string[] | undefined>;
  const single = (value: string | string[] | undefined): string =>
    (Array.isArray(value) ? value[0] : value ?? "").trim();
  const examCode = single(query.exam).toUpperCase();
  if (examCode && !SUPPORTED_EXAMS.has(examCode)) {
    return res.status(400).json({ error: "exam must be LCAT, NET, CSS or MDCAT." });
  }
  const rawSample = single(query.sample);
  const sampleCount = rawSample === "" ? 0 : Number.parseInt(rawSample, 10);
  const metaOnly = single(query.meta) === "1";
  const total = SAMPLE_QUESTIONS.length;

  if (metaOnly) {
    res.setHeader("Cache-Control", "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400");
    return res.status(200).json({
      dataVersion: DATA_VERSION,
      sourceKind: "original-sample",
      isOfficialPastPaper: false,
      totalQuestions: total,
      questions: metaQuestions(examCode || undefined),
    });
  }

  // No mode parameter: return a small rotating sample (old clients still get valid questions).
  const effectiveSample = Number.isFinite(sampleCount) && sampleCount > 0 ? Math.min(sampleCount, 10) : (examCode ? 0 : 3);
  if (effectiveSample > 0 && !examCode) {
    res.setHeader("Cache-Control", "public, max-age=30, s-maxage=60, stale-while-revalidate=300");
    return res.status(200).json({
      dataVersion: DATA_VERSION,
      sourceKind: "original-sample",
      isOfficialPastPaper: false,
      totalQuestions: total,
      questions: sampleQuestions(effectiveSample),
    });
  }

  const questions = await mergedQuestions(examCode || undefined);
  if (!questions.length) {
    res.setHeader("Cache-Control", "public, max-age=60, s-maxage=300, stale-while-revalidate=3600");
    return res.status(200).json({
      dataVersion: DATA_VERSION,
      sourceKind: "original-sample",
      isOfficialPastPaper: false,
      totalQuestions: total,
      questions: [],
    });
  }
  res.setHeader("Cache-Control", "public, max-age=30, s-maxage=60, stale-while-revalidate=300");
  return res.status(200).json({
    dataVersion: DATA_VERSION,
    sourceKind: "original-sample",
    isOfficialPastPaper: questions.some((question) =>
      question.sourceKind === "past-paper" &&
      Number.isInteger(question.examYear) &&
      Number.isInteger(question.examMonth)
    ),
    totalQuestions: total,
    questions,
  });
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  await guardApi("study/questions", req, res, () => handle(req, res));
}
