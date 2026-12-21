import type { V23Question } from "./v23-bank-helpers.js";

/**
 * Reviewed pilot notes for a small set of LCAT verbal and CSS English items.
 * Each entry gives one short note for every wrong option (keyed by the exact
 * option text) and one Urdu meaning hint for a hard word in the question.
 * The rest of the bank has no notes yet.
 */
export interface V23EnglishNote {
  /** Notes for the three wrong options, keyed by the exact option text. */
  wrong: Record<string, string>;
  /** A hard word from the question and its Urdu meaning. */
  urdu: { word: string; urdu: string };
}

export const V23_ENGLISH_NOTES: Record<string, V23EnglishNote> = {
  /* ------------------------------------------------------------ LCAT verbal */
  "v23-lcat-046": {
    wrong: {
      "Calculated with great precision": "This is the opposite: speculative means based on guesswork, not exact calculation.",
      "Already approved by the committee": "No approval is stated. The sentence only describes how the proposal was made.",
      "Too small to matter": "Speculative says nothing about size. It describes a guess, not a small amount.",
    },
    urdu: { word: "speculative", urdu: "قیاسی، اندازے پر مبنی" },
  },
  "v23-lcat-047": {
    wrong: {
      "To announce new magazine titles": "The notice lists no titles. It only tells readers where to return magazines.",
      "To stop people borrowing magazines": "The notice asks readers to return magazines to the right rack, not to stop borrowing them.",
      "To explain how to join the library": "It says nothing about membership or joining.",
    },
    urdu: { word: "rack", urdu: "خانہ (جہاں پرچے رکھے جاتے ہیں)" },
  },
  "v23-lcat-048": {
    wrong: {
      "The timetable was printed on recycled paper.": "Paper type has no link to late arrivals, so it cannot explain the fall.",
      "The college has 900 students.": "The number of students is background detail, not another cause for the drop.",
      "The timetable changed only two class periods.": "A small change may limit the effect, but it gives no other cause for the fall.",
    },
    urdu: { word: "timetable", urdu: "ٹائم ٹیبل، نظام الاوقات" },
  },
  "v23-lcat-050": {
    wrong: {
      "Eager": "“Eager” means keen to speak, which is the opposite of reluctant.",
      "Unable": "“Unable” means cannot speak. The witness can speak but does not want to.",
      "Forbidden": "“Forbidden” means not allowed. The sentence does not mention any ban.",
    },
    urdu: { word: "reluctant", urdu: "نا راضی، ہچکچاتا ہوا" },
  },
  "v23-lcat-051": {
    wrong: {
      "When Ayesha met Bilal, she gave her the notes.": "“She” and “her” could mean either person, so the sentence is unclear.",
      "They met, and she gave her the notes.": "Both pronouns are vague, and “they” does not say who met.",
      "Meeting Bilal, the notes were given to Ayesha.": "The opening phrase seems to describe “the notes”, not a person, so it dangles.",
    },
    urdu: { word: "clearest", urdu: "سب سے واضح" },
  },
  "v23-lcat-052": {
    wrong: {
      "A promise that the item will be returned": "The sentence gives a possible need to return the item, not a promise that it will be.",
      "A reason the item cannot be returned": "Nothing blocks a return. “In case” names a possible future need.",
      "A rule that receipts are never needed": "The sentence says to keep the receipt, so a receipt may be needed.",
    },
    urdu: { word: "precaution", urdu: "احتیاط" },
  },
  "v23-lcat-055": {
    wrong: {
      "to": "“Consistent to” is not the usual pairing in this pattern.",
      "on": "“Consistent on” is not the usual pairing for matching results.",
      "at": "“Consistent at” describes skill in a task, not agreement with studies.",
    },
    urdu: { word: "consistent", urdu: "مطابق، ہم آہنگ" },
  },
  "v23-lcat-063": {
    wrong: {
      "Gentle": "“Gentle” is the opposite of a tone that criticizes every proposal.",
      "Confused": "“Confused” means unclear or puzzled. The sentence describes sharp criticism, not confusion.",
      "Brief": "“Brief” means short. The sentence is about the sharp tone, not the length.",
    },
    urdu: { word: "caustic", urdu: "تلخ، سخت (تنقید)" },
  },

  /* ------------------------------------------------------------- CSS English */
  "v23-css-001": {
    wrong: {
      "She is working here since 2019.": "Present continuous cannot use “since” for a state that started in the past and continues.",
      "She works here since 2019.": "Present simple describes habits, not an action that started in 2019 and still continues.",
      "She worked here since 2019 and still is.": "“Worked” is past simple and clashes with “still is”. Use “has worked” for a continuing action.",
    },
    urdu: { word: "since", urdu: "سے (کسی وقت سے اب تک)" },
  },
  "v23-css-002": {
    wrong: {
      "To lose sight suddenly": "The idiom is about choosing not to notice, not a sudden loss of eyesight.",
      "To examine something closely": "That is the opposite of looking away on purpose.",
      "To disagree in public": "The idiom says nothing about speaking or disagreeing.",
    },
    urdu: { word: "deliberately", urdu: "جان بوجھ کر" },
  },
  "v23-css-003": {
    wrong: {
      "concise": "“Concise” means short and clear, the opposite of a three-hour speech with little content.",
      "persuasive": "“Persuasive” means convincing. The sentence criticizes length, not convincing power.",
      "brief": "“Brief” means short, which contradicts “lasted three hours”.",
    },
    urdu: { word: "verbose", urdu: "بہت زیادہ الفاظ استعمال کرنے والا" },
  },
  "v23-css-005": {
    wrong: {
      "at": "“Proficient at” is used for skills such as swimming, not for a field of study.",
      "on": "“Proficient on” is not a standard pairing.",
      "for": "“Proficient for” does not name the field a person is skilled in.",
    },
    urdu: { word: "proficient", urdu: "ماہر" },
  },
  "v23-css-007": {
    wrong: {
      "hasty and risky": "“Hasty” means too quick. Prudent means taking care before acting, its opposite.",
      "popular but illegal": "Prudent says nothing about popularity or the law.",
      "generous but unplanned": "Prudent is about careful planning, the opposite of unplanned.",
    },
    urdu: { word: "prudent", urdu: "محتاط، ہوشیار" },
  },
  "v23-css-008": {
    wrong: {
      "to meet": "The list uses -ing forms (planning, marking), so “to meet” breaks the pattern.",
      "meetings with": "A noun phrase breaks the pattern set by “planning” and “marking”.",
      "met": "Past tense breaks the pattern of -ing forms.",
    },
    urdu: { word: "parallel", urdu: "یکساں، ہم شکل" },
  },
  "v23-css-009": {
    wrong: {
      "decisive": "“Decisive” evidence would settle the case, so the judge would not dismiss it.",
      "abundant": "“Abundant” means plenty. Plenty of evidence would not match a dismissal for weak evidence.",
      "convincing": "“Convincing” evidence would support the case, not lead to a dismissal.",
    },
    urdu: { word: "inconclusive", urdu: "غیر فیصلہ کن، غیر واضح" },
  },
  "v23-css-010": {
    wrong: {
      "It stopped completely.": "The text says commuters used the ferry, so ferry use did not stop.",
      "It stayed exactly the same.": "A closed bridge sends commuters to the ferry, so a rise is more likely than no change.",
      "It became free of charge.": "The text says nothing about price.",
    },
    urdu: { word: "commuters", urdu: "روزانہ سفر کرنے والے مسافر" },
  },
};

/** Attach the reviewed pilot notes to the matching bank questions. */
export function applyEnglishNotes(bank: V23Question[]): V23Question[] {
  const seen = new Set<string>();
  const out = bank.map((question) => {
    const note = V23_ENGLISH_NOTES[question.id];
    if (!note) return question;
    seen.add(question.id);
    const wrongTexts = question.choices.filter((_, index) => index !== question.answerIndex);
    const optionNotes: Record<string, string> = {};
    for (const text of wrongTexts) {
      const value = note.wrong[text]?.trim();
      if (!value) throw new Error("v23 English note is missing a wrong option for " + question.id + ": " + text);
      optionNotes[text] = value;
    }
    const extra = Object.keys(note.wrong).filter((key) => !wrongTexts.includes(key));
    if (extra.length) throw new Error("v23 English note names a non-wrong option for " + question.id + ": " + extra[0]);
    if (!note.urdu.word.trim() || !note.urdu.urdu.trim()) {
      throw new Error("v23 English note needs an Urdu hint: " + question.id);
    }
    return { ...question, optionNotes, urduHint: note.urdu };
  });
  const missing = Object.keys(V23_ENGLISH_NOTES).filter((id) => !seen.has(id));
  if (missing.length) throw new Error("v23 English note id is not in the bank: " + missing[0]);
  return out;
}
