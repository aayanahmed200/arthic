export type RankKey = "unknown" | "top1" | "top5" | "top10" | "top25" | "top50" | "lower";
export type EnglishKey = "none" | "medium" | "ielts65" | "ielts7" | "toefl100" | "duolingo120";
export type CurriculumKey = "pakistani" | "olevels" | "alevels" | "ib" | "ap" | "us" | "other";
export type FieldKey = "cs-eng" | "medicine" | "business" | "humanities" | "science" | "arts";
export type ProfileField = FieldKey | "undecided";
export type AreaKey = "academics" | "tests" | "activities" | "leadership" | "awards" | "experience" | "subject";
export type WhatIfKey =
  | "none"
  | "grades"
  | "sat"
  | "activities"
  | "leadership"
  | "awards"
  | "experience"
  | "subject";

export interface ProfileInput {
  grades: number;
  curriculum: CurriculumKey;
  rank: RankKey;
  sat: number | null;
  english: EnglishKey;
  field: ProfileField;
  activities: number;
  leadership: number;
  awards: number;
  experience: number;
  subjectFit: number;
}

export interface AreaScore {
  key: AreaKey;
  label: string;
  value: number;
  max: number;
  note: string;
}

export interface ProfileResult {
  total: number;
  band: string;
  bandKey: "early" | "building" | "strong" | "top";
  summary: string;
  breakdown: AreaScore[];
  strengths: string[];
  nextSteps: string[];
}

export interface Completeness {
  pct: number;
  done: number;
  total: number;
  missing: string[];
}

export const FIELD_LABELS: Record<ProfileField, string> = {
  "cs-eng": "Computer science / Engineering",
  medicine: "Medicine / Health",
  business: "Business / Economics",
  humanities: "Humanities / Law",
  science: "Natural sciences",
  arts: "Arts / Design",
  undecided: "Undecided",
};

export const FIELD_SHORT: Record<FieldKey, string> = {
  "cs-eng": "CS / Engineering",
  medicine: "Medicine",
  business: "Business",
  humanities: "Humanities",
  science: "Sciences",
  arts: "Arts / Design",
};

export const CURRICULUM_LABELS: Record<CurriculumKey, string> = {
  pakistani: "Pakistani board (FSc / HSSC)",
  olevels: "O Levels",
  alevels: "A Levels",
  ib: "IB Diploma",
  ap: "AP courses",
  us: "US high school",
  other: "Other",
};

const CURRICULUM_KEYS: CurriculumKey[] = ["pakistani", "olevels", "alevels", "ib", "ap", "us", "other"];
const RANK_KEYS: RankKey[] = ["unknown", "top1", "top5", "top10", "top25", "top50", "lower"];
const ENGLISH_KEYS: EnglishKey[] = ["none", "medium", "ielts65", "ielts7", "toefl100", "duolingo120"];
const FIELD_KEYS: ProfileField[] = ["cs-eng", "medicine", "business", "humanities", "science", "arts", "undecided"];

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const RANK_POINTS: Record<RankKey, number> = {
  unknown: 1,
  top1: 5,
  top5: 4,
  top10: 3,
  top25: 2,
  top50: 1,
  lower: 0,
};

const CURRICULUM_POINTS: Record<CurriculumKey, number> = {
  pakistani: 2,
  olevels: 3,
  alevels: 4,
  ib: 4,
  ap: 4,
  us: 3,
  other: 1,
};

const ENGLISH_POINTS: Record<EnglishKey, number> = {
  none: 0,
  medium: 3,
  ielts65: 3,
  ielts7: 5,
  toefl100: 5,
  duolingo120: 5,
};

const AREA_LABELS: Record<AreaKey, string> = {
  academics: "Academics",
  tests: "Standardised tests",
  activities: "Extracurriculars",
  leadership: "Leadership",
  awards: "Awards",
  experience: "Experience",
  subject: "Subject alignment",
};

const ACTIONS: Record<AreaKey, string> = {
  academics: "Raise your grades where you can. Aim for 85%+ and a strong class rank.",
  tests: "Plan one English test and, if your schools ask for it, set a target SAT or entry score.",
  activities: "Go deeper in one or two activities. Write down what changed because of you.",
  leadership: "Take one clear role with a result. A small project you lead beats a long member list.",
  awards: "Use one strong project to enter a regional or national competition or showcase.",
  experience: "Add one project, internship or research task that connects to your intended major.",
  subject: "Link your major to one project or course you can explain in two clear sentences.",
};

const STRENGTHS: Record<AreaKey, string> = {
  academics: "Your grades, rank and curriculum give you a strong base.",
  tests: "Your test scores support your academic record.",
  activities: "Your activities show real commitment and impact.",
  leadership: "Your leadership shows that you make things happen.",
  awards: "Your awards stand out beyond school level.",
  experience: "Your projects and experience connect to your goals.",
  subject: "Your major choice connects clearly to what you have done.",
};

export function scoreProfile(input: ProfileInput): ProfileResult {
  let gradePoints: number;
  if (input.grades >= 90) gradePoints = 16;
  else if (input.grades >= 85) gradePoints = 14;
  else if (input.grades >= 80) gradePoints = 12;
  else if (input.grades >= 75) gradePoints = 9;
  else if (input.grades >= 70) gradePoints = 6;
  else if (input.grades >= 60) gradePoints = 3;
  else gradePoints = 1;

  const rankPoints = RANK_POINTS[input.rank] ?? 1;
  const curriculumPoints = CURRICULUM_POINTS[input.curriculum] ?? 1;
  const academics = clamp(gradePoints + rankPoints + curriculumPoints, 0, 25);

  let satPoints = 0;
  if (input.sat !== null) {
    if (input.sat >= 1500) satPoints = 10;
    else if (input.sat >= 1400) satPoints = 8;
    else if (input.sat >= 1300) satPoints = 6;
    else if (input.sat >= 1200) satPoints = 4;
    else if (input.sat >= 1100) satPoints = 2;
  }
  const englishPoints = ENGLISH_POINTS[input.english] ?? 0;
  const tests = clamp(satPoints + englishPoints, 0, 15);

  const activityPoints = [0, 5, 10, 15][clamp(Math.round(input.activities), 0, 3)] ?? 0;
  const leadershipPoints = [0, 4, 7, 10][clamp(Math.round(input.leadership), 0, 3)] ?? 0;
  const awardPoints = [0, 3, 6, 10][clamp(Math.round(input.awards), 0, 3)] ?? 0;
  const experiencePoints = [0, 3, 7, 10][clamp(Math.round(input.experience), 0, 3)] ?? 0;
  const subjectPoints = [2, 6, 11, 15][clamp(Math.round(input.subjectFit), 0, 3)] ?? 2;

  const breakdown: AreaScore[] = [
    {
      key: "academics",
      label: AREA_LABELS.academics,
      value: academics,
      max: 25,
      note: `${gradePoints}/16 grades · ${rankPoints}/5 rank · ${curriculumPoints}/4 curriculum`,
    },
    {
      key: "tests",
      label: AREA_LABELS.tests,
      value: tests,
      max: 15,
      note: `${satPoints}/10 SAT/ACT · ${englishPoints}/5 English test`,
    },
    {
      key: "activities",
      label: AREA_LABELS.activities,
      value: activityPoints,
      max: 15,
      note: "Depth and impact of your activities",
    },
    {
      key: "leadership",
      label: AREA_LABELS.leadership,
      value: leadershipPoints,
      max: 10,
      note: "Roles where you led a team or started something",
    },
    {
      key: "awards",
      label: AREA_LABELS.awards,
      value: awardPoints,
      max: 10,
      note: "Recognition from school to national level",
    },
    {
      key: "experience",
      label: AREA_LABELS.experience,
      value: experiencePoints,
      max: 10,
      note: "Internships, research and personal projects",
    },
    {
      key: "subject",
      label: AREA_LABELS.subject,
      value: subjectPoints,
      max: 15,
      note: "How clearly your major links to your work",
    },
  ];

  const total = Math.round(breakdown.reduce((sum, area) => sum + area.value, 0));

  let band = "Early days";
  let bandKey: ProfileResult["bandKey"] = "early";
  let summary = "You have time to build the basics. Focus on grades and one activity you care about.";
  if (total >= 85) {
    band = "Very strong";
    bandKey = "top";
    summary = "Your profile is strong on paper. Now essays, fit and school choices matter most.";
  } else if (total >= 70) {
    band = "Strong";
    bandKey = "strong";
    summary = "You have a solid profile. Fix the weakest area and your list gets much stronger.";
  } else if (total >= 55) {
    band = "Getting there";
    bandKey = "building";
    summary = "The base is there. A few focused months can lift your profile a lot.";
  }

  const byRatio = [...breakdown].sort((a, b) => b.value / b.max - a.value / a.max);
  const strengths = byRatio.slice(0, 2).map((area) => STRENGTHS[area.key]);
  const weakest = byRatio.slice(-3).reverse();
  const nextSteps = weakest.map((area) => ACTIONS[area.key]);

  return { total, band, bandKey, summary, breakdown, strengths, nextSteps };
}

export interface ProfileDimension {
  key: string;
  label: string;
  value: number;
}

export interface ProfileArchetype {
  name: string;
  line: string;
}

export function getProfileDimensions(result: ProfileResult): ProfileDimension[] {
  const byKey = Object.fromEntries(result.breakdown.map((area) => [area.key, area]));
  const pct = (key: AreaKey) => Math.round((byKey[key].value / byKey[key].max) * 100);
  return [
    { key: "academic", label: "Academic", value: pct("academics") },
    { key: "rigor", label: "Rigor", value: pct("tests") },
    { key: "activities", label: "Activities", value: pct("activities") },
    { key: "leadership", label: "Leadership", value: pct("leadership") },
    { key: "awards", label: "Awards", value: pct("awards") },
    { key: "fit", label: "Major fit", value: pct("subject") },
  ];
}

export function getProfileArchetype(result: ProfileResult): ProfileArchetype {
  const top = [...getProfileDimensions(result)].sort((a, b) => b.value - a.value)[0];
  if (result.total >= 85) return { name: "The Scholar", line: "Precise, prepared, and academically ambitious." };
  if (result.total >= 70) {
    if (top.key === "activities" || top.key === "leadership") {
      return { name: "The Leader", line: "Driven, collaborative, and already making things happen." };
    }
    return { name: "The Achiever", line: "Focused, consistent, and ready for selective schools." };
  }
  if (result.total >= 55) {
    if (top.key === "fit" || top.key === "activities") {
      return { name: "The Builder", line: "Curious, hands-on, and growing a clear direction." };
    }
    return { name: "The Climber", line: "A solid base with clear room to move up." };
  }
  return { name: "The Explorer", line: "Early in the journey, with time to build your story." };
}

export function applyWhatIf(input: ProfileInput, key: WhatIfKey): ProfileInput {
  const next: ProfileInput = { ...input };
  if (key === "grades") next.grades = clamp(Math.round((input.grades + 5) * 10) / 10, 0, 100);
  if (key === "sat") next.sat = clamp((input.sat ?? 1100) + 100, 400, 1600);
  if (key === "activities") next.activities = clamp(input.activities + 1, 0, 3);
  if (key === "leadership") next.leadership = clamp(input.leadership + 1, 0, 3);
  if (key === "awards") next.awards = clamp(input.awards + 1, 0, 3);
  if (key === "experience") next.experience = clamp(input.experience + 1, 0, 3);
  if (key === "subject") next.subjectFit = clamp(input.subjectFit + 1, 0, 3);
  return next;
}

export function getCompleteness(input: ProfileInput): Completeness {
  const checks: Array<[boolean, string]> = [
    [Number.isFinite(input.grades), "grade average"],
    [Boolean(CURRICULUM_KEYS.includes(input.curriculum)), "curriculum"],
    [input.rank !== "unknown", "class rank"],
    [input.sat !== null || input.english !== "none", "SAT/ACT or English test"],
    [input.field !== "undecided", "intended field"],
    [input.activities > 0, "activities"],
    [input.leadership > 0, "leadership"],
    [input.awards > 0, "awards"],
    [input.experience > 0, "experience or projects"],
    [input.subjectFit > 0, "major story"],
  ];
  const missing = checks.filter(([ok]) => !ok).map(([, label]) => label);
  const done = checks.length - missing.length;
  return { pct: Math.round((done / checks.length) * 100), done, total: checks.length, missing };
}

export function isValidProfile(value: unknown): value is ProfileInput {
  if (!value || typeof value !== "object") return false;
  const input = value as Partial<ProfileInput>;
  return (
    typeof input.grades === "number" &&
    Number.isFinite(input.grades) &&
    input.grades >= 0 &&
    input.grades <= 100 &&
    typeof input.curriculum === "string" &&
    CURRICULUM_KEYS.includes(input.curriculum as CurriculumKey) &&
    typeof input.rank === "string" &&
    RANK_KEYS.includes(input.rank as RankKey) &&
    (input.sat === null || (typeof input.sat === "number" && Number.isFinite(input.sat) && input.sat >= 400 && input.sat <= 1600)) &&
    typeof input.english === "string" &&
    ENGLISH_KEYS.includes(input.english as EnglishKey) &&
    typeof input.field === "string" &&
    FIELD_KEYS.includes(input.field as ProfileField) &&
    typeof input.activities === "number" &&
    typeof input.leadership === "number" &&
    typeof input.awards === "number" &&
    typeof input.experience === "number" &&
    typeof input.subjectFit === "number"
  );
}
