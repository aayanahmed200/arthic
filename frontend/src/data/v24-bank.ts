import type { V23Question } from "./v23-bank-helpers.js";
import { q } from "./v23-bank-helpers.js";
import type { V24Exam, V24Seed } from "./v24-core.js";
import { seed } from "./v24-core.js";
import { buildMath } from "./v24-math.js";
import { buildPhysics } from "./v24-physics.js";
import { buildChemistry } from "./v24-chemistry.js";
import { buildBiology } from "./v24-biology.js";
import { analogyPool, grammarPool, readingPool, vocabPool } from "./v24-english.js";
import { analyticalPool, logicPool } from "./v24-reasoning.js";
import { csPool } from "./v24-cs.js";
import { cssFactsPool, economicsPool } from "./v24-css.js";

function seedOf(exam: V24Exam, subjectCode: string, item: ReturnType<typeof vocabPool>[number]): V24Seed {
  return seed(exam, subjectCode, item.topic, item.difficulty, item.prompt, item.correct, item.wrong, item.explanation, item.takeaway);
}

function seedsFromPool(exam: V24Exam, subjectCode: string, pool: ReturnType<typeof vocabPool>, start: number, count: number): V24Seed[] {
  const slice = pool.slice(start, start + count);
  if (slice.length < count) throw new Error("v24 pool short for " + exam + " " + subjectCode + ": " + slice.length + "/" + count);
  return slice.map((item) => seedOf(exam, subjectCode, item));
}

function numbered(exam: V24Exam, subjectCode: string, seeds: V24Seed[]): V23Question[] {
  return seeds.map((item, index) =>
    q(
      "v24-" + exam.toLowerCase() + "-" + String(index + 1).padStart(4, "0"),
      exam,
      item.subjectCode || subjectCode,
      item.topic,
      item.difficulty,
      item.prompt,
      item.correct,
      item.wrong,
      item.explanation,
      item.takeaway,
    ),
  );
}

const VOCAB = vocabPool();
const GRAMMAR = grammarPool();
const ANALOGY = analogyPool();
const READING = readingPool();
const LOGIC = logicPool();
const ANALYTICAL = analyticalPool();
const CS = csPool();
const ECONOMICS = economicsPool();

function buildEnglishSubject(exam: V24Exam, subjectCode: string, vocabStart: number, vocabCount: number, grammarStart: number, grammarCount: number): V24Seed[] {
  return [
    ...seedsFromPool(exam, subjectCode, VOCAB, vocabStart, vocabCount),
    ...seedsFromPool(exam, subjectCode, GRAMMAR, grammarStart, grammarCount),
  ];
}

function lcatSeeds(): V24Seed[] {
  const verbal: V24Seed[] = [
    ...seedsFromPool("LCAT", "VERBAL", VOCAB, 0, 280),
    ...seedsFromPool("LCAT", "VERBAL", ANALOGY, 0, 140),
    ...seedsFromPool("LCAT", "VERBAL", READING, 0, 80),
  ];
  return [
    ...verbal,
    ...buildMath("LCAT", 521),
    ...seedsFromPool("LCAT", "LOGIC", LOGIC, 0, 361),
    ...buildEnglishSubject("LCAT", "ENGLISH", 280, 246, 0, 220),
    ...seedsFromPool("LCAT", "ANALYTICAL", ANALYTICAL, 0, 287),
  ];
}

function netSeeds(): V24Seed[] {
  return [
    ...buildMath("NET", 583),
    ...buildPhysics("NET", 403),
    ...buildChemistry("NET", 436),
    ...buildEnglishSubject("NET", "ENGLISH", 526, 180, 220, 130),
    ...seedsFromPool("NET", "CS", CS, 0, 356),
    ...buildBiology("NET", 47),
  ];
}

function cssFacts(subjectCode: string, count: number): V24Seed[] {
  const pool = cssFactsPool(subjectCode);
  const slice = pool.slice(0, count);
  if (slice.length < count) throw new Error("v24 CSS facts short for " + subjectCode + ": " + slice.length + "/" + count);
  return slice.map((item) => seedOf("CSS", subjectCode, item));
}

function cssSeeds(): V24Seed[] {
  return [
    ...buildMath("CSS", 117),
    ...buildEnglishSubject("CSS", "ENGLISH", 706, 230, 350, 320),
    ...seedsFromPool("CSS", "ANALYTICAL", ANALYTICAL, 287, 373),
    ...seedsFromPool("CSS", "LOGIC", LOGIC, 361, 299),
    ...seedsFromPool("CSS", "GENERAL_ABILITIES", LOGIC, 660, 221),
    ...seedsFromPool("CSS", "ECONOMICS", ECONOMICS, 0, 259),
    ...cssFacts("PAKISTAN", 113),
    ...cssFacts("GENERAL", 67),
    ...cssFacts("INTERNATIONAL", 39),
    ...cssFacts("GOVERNANCE", 23),
    ...cssFacts("CIVICS", 6),
    ...cssFacts("ENVIRONMENT", 12),
    ...cssFacts("GEOGRAPHY", 14),
    ...cssFacts("GENERAL_KNOWLEDGE", 16),
    ...cssFacts("DEVELOPMENT", 9),
    ...cssFacts("SCIENCE", 17),
  ];
}

function mdcatSeeds(): V24Seed[] {
  return [
    ...buildBiology("MDCAT", 355),
    ...buildChemistry("MDCAT", 712),
    ...buildPhysics("MDCAT", 610),
    ...buildEnglishSubject("MDCAT", "ENGLISH", 936, 100, 670, 132),
    ...seedsFromPool("MDCAT", "LOGIC", LOGIC, 881, 226),
  ];
}

export const V24_BANK: V23Question[] = [
  ...numbered("LCAT", "MIXED", lcatSeeds()),
  ...numbered("NET", "MIXED", netSeeds()),
  ...numbered("CSS", "MIXED", cssSeeds()),
  ...numbered("MDCAT", "MIXED", mdcatSeeds()),
];

const counts: Record<string, number> = { LCAT: 0, NET: 0, CSS: 0, MDCAT: 0 };
const bySubject: Record<string, number> = {};
for (const item of V24_BANK) {
  counts[item.examCode] += 1;
  const key = item.examCode + ":" + item.subjectCode;
  bySubject[key] = (bySubject[key] || 0) + 1;
}
for (const exam of ["LCAT", "NET", "CSS", "MDCAT"]) {
  if (counts[exam] !== 2135) throw new Error("V24 " + exam + " should contain 2135 questions, found " + counts[exam]);
}
if (V24_BANK.length !== 8540) throw new Error("V24 bank should contain 8540 questions, found " + V24_BANK.length);
void bySubject;
