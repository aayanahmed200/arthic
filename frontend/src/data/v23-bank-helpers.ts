import type { StudyExamCode } from "./sample-questions.js";

export type V23Difficulty = "EASY" | "STANDARD" | "CHALLENGING";

export interface V23Question {
  id: string;
  examCode: StudyExamCode;
  subjectCode: string;
  topic: string;
  difficulty: V23Difficulty;
  prompt: string;
  choices: [string, string, string, string];
  answerIndex: 0 | 1 | 2 | 3;
  explanation: string;
  takeaway: string;
  /** Pilot: one reviewed note per wrong option, keyed by the exact option text. */
  optionNotes?: Record<string, string>;
  /** Pilot: Urdu meaning hint for a hard word in the question. */
  urduHint?: { word: string; urdu: string };
}

/** Build one question and rotate the choices deterministically by its id. */
export function q(
  id: string,
  examCode: StudyExamCode,
  subjectCode: string,
  topic: string,
  difficulty: V23Difficulty,
  prompt: string,
  correct: string,
  wrong: [string, string, string],
  explanation: string,
  takeaway: string,
): V23Question {
  const raw = [correct, ...wrong].map((value) => value.trim());
  if (!prompt.trim() || !correct.trim() || !explanation.trim() || !takeaway.trim()) {
    throw new Error("v23 incomplete question: " + id);
  }
  if (new Set(raw.map((value) => value.toLowerCase())).size !== 4) {
    throw new Error("v23 duplicate option: " + id);
  }
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  const shift = hash % 4;
  const choices = raw.map((_, index) => raw[(index + shift) % 4]) as [string, string, string, string];
  const answerIndex = ((4 - shift) % 4) as 0 | 1 | 2 | 3;
  const fullExplanation = explanation.trim().length > 60
    ? explanation.trim()
    : explanation.trim() + " " + takeaway.trim();
  return { id, examCode, subjectCode, topic, difficulty, prompt, choices, answerIndex, explanation: fullExplanation, takeaway };
}

/** Format a number without floating-point noise. */
export function n(value: number, digits = 0): string {
  const fixed = Number(value.toFixed(digits));
  return fixed.toLocaleString("en-US", { maximumFractionDigits: digits });
}

/** Add the distractors that a rushed calculation usually produces. */
export function numericWrongs(correct: number, step: number, digits = 0): [string, string, string] {
  const magnitude = Math.max(Math.abs(step), Math.abs(correct) * 0.1, 1);
  const values = [correct - magnitude, correct + magnitude, correct + magnitude * 2];
  const seen = new Set([n(correct, digits)]);
  const out: string[] = [];
  for (const value of values) {
    const text = n(Math.max(0, value), digits);
    if (seen.has(text)) continue;
    seen.add(text);
    out.push(text);
  }
  while (out.length < 3) out.push(n(correct + (out.length + 3) * magnitude, digits));
  return out as [string, string, string];
}
