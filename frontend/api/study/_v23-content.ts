import { V23_BANK } from "../../src/data/v23-bank.js";
import type { PrivateStudyQuestion } from "./_sample-content.js";

export const V23_PRIVATE_QUESTIONS: PrivateStudyQuestion[] = V23_BANK.map((question) => ({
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
  ...(question.optionNotes
    ? {
        optionNotes: question.choices
          .map((text, index) => ({ key: "ABCD"[index], note: question.optionNotes?.[text] ?? "" }))
          .filter((entry) => entry.note.length > 0),
      }
    : {}),
  ...(question.urduHint ? { urduHint: question.urduHint } : {}),
  sourceKind: "original-sample",
  sourceNote: "Original Arthic practice question; not taken from an official past paper.",
}));

if (V23_PRIVATE_QUESTIONS.length !== 284) {
  throw new Error("V23 private bank should contain 284 questions, found " + V23_PRIVATE_QUESTIONS.length);
}
