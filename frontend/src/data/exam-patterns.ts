import type { StudyExamCode, StudyQuestionPrompt } from "./sample-questions.js";

export interface PatternSection {
  key: string;
  label: string;
  /** Subject codes that belong to this section of the paper. */
  subjectCodes: string[];
  count: number;
}

export interface ExamPattern {
  examCode: StudyExamCode;
  examName: string;
  paperName: string;
  totalQuestions: number;
  durationMinutes: number;
  sections: PatternSection[];
  sourceLabel: string;
  note: string;
}

/**
 * Full-length mock blueprints. Each section count and time limit follows the
 * published paper pattern for that exam; all questions are original Arthic
 * practice items, not official past-paper questions.
 */
export const EXAM_PATTERNS: Record<StudyExamCode, ExamPattern> = {
  LCAT: {
    examCode: "LCAT",
    examName: "LCAT",
    paperName: "LCAT practice mock",
    totalQuestions: 90,
    durationMinutes: 160,
    sections: [
      { key: "VERBAL", label: "Verbal (2 sections)", subjectCodes: ["VERBAL", "ENGLISH", "LOGIC", "ANALYTICAL"], count: 50 },
      { key: "MATH", label: "Mathematics (2 sections)", subjectCodes: ["MATH"], count: 40 },
    ],
    sourceLabel: "LUMS LCAT: four 40-minute sections, two Verbal and two Mathematics.",
    note: "LUMS does not publish a question count. This practice mock uses 90 questions in 160 minutes across two Verbal and two Mathematics sections.",
  },
  NET: {
    examCode: "NET",
    examName: "NUST NET",
    paperName: "NET-Engineering practice mock",
    totalQuestions: 200,
    durationMinutes: 180,
    sections: [
      { key: "MATH", label: "Mathematics", subjectCodes: ["MATH"], count: 100 },
      { key: "PHY", label: "Physics", subjectCodes: ["PHY"], count: 60 },
      { key: "ENGLISH", label: "English", subjectCodes: ["ENGLISH"], count: 40 },
    ],
    sourceLabel: "NUST NET-Engineering weightings: Mathematics 50%, Physics 30%, English 20%.",
    note: "NUST papers differ by programme. This mock follows the NET-Engineering paper.",
  },
  CSS: {
    examCode: "CSS",
    examName: "CSS",
    paperName: "CSS MPT practice mock",
    totalQuestions: 200,
    durationMinutes: 200,
    sections: [
      { key: "ENGLISH", label: "English", subjectCodes: ["ENGLISH"], count: 50 },
      { key: "GENERAL_ABILITY", label: "General Ability", subjectCodes: ["MATH", "LOGIC", "ANALYTICAL", "GENERAL_ABILITIES"], count: 60 },
      { key: "ISLAMIC", label: "Islamic Studies / Comparative Religion", subjectCodes: ["ISLAMIC"], count: 20 },
      { key: "URDU", label: "Urdu", subjectCodes: ["URDU"], count: 20 },
      {
        key: "GENERAL_KNOWLEDGE",
        label: "General Knowledge",
        subjectCodes: ["GENERAL", "PAKISTAN", "ECONOMICS", "INTERNATIONAL", "GOVERNANCE", "CIVICS", "ENVIRONMENT", "GEOGRAPHY", "DEVELOPMENT", "GENERAL_KNOWLEDGE", "SCIENCE"],
        count: 50,
      },
    ],
    sourceLabel: "FPSC CSS MPT: 200 MCQs in 200 minutes; English 50, General Ability 60, Islamic Studies/Comparative Religion 20, Urdu 20, General Knowledge 50.",
    note: "The MPT is a screening test for the CSS written examination.",
  },
  MDCAT: {
    examCode: "MDCAT",
    examName: "MDCAT",
    paperName: "MDCAT practice mock",
    totalQuestions: 180,
    durationMinutes: 180,
    sections: [
      { key: "BIO", label: "Biology", subjectCodes: ["BIO"], count: 81 },
      { key: "CHEM", label: "Chemistry", subjectCodes: ["CHEM"], count: 45 },
      { key: "PHY", label: "Physics", subjectCodes: ["PHY"], count: 36 },
      { key: "ENGLISH", label: "English", subjectCodes: ["ENGLISH"], count: 9 },
      { key: "LOGIC", label: "Logical reasoning", subjectCodes: ["LOGIC"], count: 9 },
    ],
    sourceLabel: "PMDC MDCAT 2025/2026 pattern: 180 MCQs in 180 minutes; Biology 81, Chemistry 45, Physics 36, English 9, Logical reasoning 9.",
    note: "No negative marking. This mock follows the PMDC paper pattern.",
  },
};

export interface PatternSectionCoverage {
  key: string;
  label: string;
  need: number;
  have: number;
  ok: boolean;
}

export interface PatternCoverage {
  examCode: StudyExamCode;
  totalNeed: number;
  totalHave: number;
  sections: PatternSectionCoverage[];
  missing: string[];
  ok: boolean;
}

/** Count the bank against every section of one exam's full-mock pattern. */
export function checkPatternCoverage(examCode: StudyExamCode, questions: StudyQuestionPrompt[]): PatternCoverage {
  const pattern = EXAM_PATTERNS[examCode];
  const examQuestions = questions.filter((question) => question.examCode === examCode);
  const sections = pattern.sections.map((section) => {
    const have = examQuestions.filter((question) => section.subjectCodes.includes(question.subjectCode)).length;
    return {
      key: section.key,
      label: section.label,
      need: section.count,
      have,
      ok: have >= section.count,
    };
  });
  const missing = sections
    .filter((section) => !section.ok)
    .map((section) => section.label + ": need " + section.need + ", have " + section.have);
  if (examQuestions.length < pattern.totalQuestions) {
    missing.push("Total: need " + pattern.totalQuestions + ", have " + examQuestions.length);
  }
  return {
    examCode,
    totalNeed: pattern.totalQuestions,
    totalHave: examQuestions.length,
    sections,
    missing,
    ok: missing.length === 0,
  };
}

/** Pick one full mock in paper order, randomised inside each section. */
export function selectFullMockQuestions(
  examCode: StudyExamCode,
  questions: StudyQuestionPrompt[],
  random: () => number = Math.random,
): StudyQuestionPrompt[] {
  const pattern = EXAM_PATTERNS[examCode];
  const picked: StudyQuestionPrompt[] = [];
  for (const section of pattern.sections) {
    const pool = questions.filter(
      (question) => question.examCode === examCode && section.subjectCodes.includes(question.subjectCode),
    );
    for (let index = pool.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(random() * (index + 1));
      [pool[index], pool[swap]] = [pool[swap], pool[index]];
    }
    picked.push(...pool.slice(0, section.count));
  }
  return picked;
}

/** Short text used on the setup screen and result review. */
export function patternSummary(pattern: ExamPattern): string {
  return pattern.sections.map((section) => section.label.replace(/ \(2 sections\)/, "") + " " + section.count).join(" · ");
}
