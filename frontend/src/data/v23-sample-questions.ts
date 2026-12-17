import type { StudyQuestionPrompt } from "./sample-questions.js";
import { V23_BANK } from "./v23-bank.js";

/** Original v23 practice questions; answer keys stay on the server. */
export const V23_SAMPLE_QUESTIONS: StudyQuestionPrompt[] = V23_BANK.map((question) => ({
  id: question.id,
  examCode: question.examCode,
  subjectCode: question.subjectCode,
  topic: question.topic,
  difficulty: question.difficulty,
  prompt: question.prompt,
  instruction: "Choose one answer.",
  options: question.choices.map((text, index) => ({ key: "ABCD"[index], text })),
  sourceKind: "original-sample",
  sourceNote: "Original Arthic practice question; not taken from an official past paper.",
}));

if (V23_SAMPLE_QUESTIONS.length !== 284) {
  throw new Error("V23 should contain 284 questions, found " + V23_SAMPLE_QUESTIONS.length);
}
