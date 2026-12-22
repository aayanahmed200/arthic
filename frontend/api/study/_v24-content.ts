import { V24_BANK } from "../../src/data/v24-bank.js";
import type { PrivateStudyQuestion } from "./_sample-content.js";

export const V24_PRIVATE_QUESTIONS: PrivateStudyQuestion[] = V24_BANK.map((question) => ({
  id: question.id,
  examCode: question.examCode,
  subjectCode: question.subjectCode,
  topic: question.topic,
  difficulty: question.difficulty,
  prompt: question.prompt,
  instruction: "Choose one answer.",
  options: question.choices.map((text, index) => ({ key: "ABCD"[index], text })),
  answer: "ABCD"[question.answerIndex],
  explanation: question.explanation,
  takeaway: question.takeaway,
  sourceKind: "original-sample",
  sourceNote: "Original Arthic practice question; not taken from an official past paper.",
}));

if (V24_PRIVATE_QUESTIONS.length !== 8540) {
  throw new Error("V24 private bank should contain 8540 questions, found " + V24_PRIVATE_QUESTIONS.length);
}
