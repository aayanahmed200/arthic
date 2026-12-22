export type V24Exam = "LCAT" | "NET" | "CSS" | "MDCAT";
export type V24Diff = "EASY" | "STANDARD" | "CHALLENGING";

export interface V24Seed {
  examCode: V24Exam;
  subjectCode: string;
  topic: string;
  difficulty: V24Diff;
  prompt: string;
  correct: string;
  wrong: [string, string, string];
  explanation: string;
  takeaway: string;
}

export function seed(
  examCode: V24Exam,
  subjectCode: string,
  topic: string,
  difficulty: V24Diff,
  prompt: string,
  correct: string,
  wrong: [string, string, string],
  explanation: string,
  takeaway: string,
): V24Seed {
  return { examCode, subjectCode, topic, difficulty, prompt, correct, wrong, explanation, takeaway };
}

/** Format a number without floating-point noise. */
export function fmt(value: number, digits = 0): string {
  const rounded = Number(value.toFixed(digits));
  if (Object.is(rounded, -0)) return "0";
  return String(rounded);
}

/** Three distinct numeric distractors next to the correct value. */
export function numeric(
  correct: number,
  step: number,
  unit = "",
  digits = 0,
): { correct: string; wrong: [string, string, string] } {
  const magnitude = Math.max(Math.abs(step), 0.1);
  const candidates = [correct - magnitude, correct + magnitude, correct + magnitude * 2, correct - magnitude * 2];
  const taken = new Set([fmt(correct, digits)]);
  const wrong: string[] = [];
  for (const value of candidates) {
    if (value < 0) continue;
    const text = fmt(value, digits);
    if (taken.has(text)) continue;
    taken.add(text);
    wrong.push(text + unit);
    if (wrong.length === 3) break;
  }
  let bump = 3;
  while (wrong.length < 3) {
    const text = fmt(correct + magnitude * bump, digits) + unit;
    bump += 1;
    if (taken.has(text)) continue;
    taken.add(text);
    wrong.push(text);
  }
  return { correct: fmt(correct, digits) + unit, wrong: wrong as [string, string, string] };
}

export interface TopicGroup {
  topic: string;
  difficulty: V24Diff;
  items: Array<[prompt: string, correct: string, wrong: [string, string, string], explanation: string, takeaway: string]>;
}

/** Take items round-robin across topics so every subject keeps a spread. */
export function buildGroups(
  examCode: V24Exam,
  subjectCode: string,
  groups: TopicGroup[],
  need: number,
): V24Seed[] {
  const out: V24Seed[] = [];
  const seen = new Set<string>();
  let index = 0;
  while (out.length < need) {
    let added = false;
    for (const group of groups) {
      const item = group.items[index];
      if (!item) continue;
      added = true;
      const key = item[0].trim().toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      out.push(seed(examCode, subjectCode, group.topic, group.difficulty, item[0], item[1], item[2], item[3], item[4]));
      if (out.length >= need) break;
    }
    if (!added) break;
    index += 1;
  }
  if (out.length < need) {
    throw new Error("v24 " + examCode + " " + subjectCode + " pool short: " + out.length + " of " + need);
  }
  return out;
}

export const EXAM_NAME: Record<V24Exam, string> = {
  LCAT: "LCAT",
  NET: "NUST NET",
  CSS: "CSS",
  MDCAT: "MDCAT",
};
