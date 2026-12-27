export type RankKey = "unknown" | "top1" | "top5" | "top10" | "top25" | "top50" | "lower";
export type EnglishKey = "none" | "medium" | "ielts65" | "ielts7" | "toefl100" | "duolingo120";
export type AreaKey = "academics" | "activities" | "awards" | "essays" | "majorFit";

export interface ProfileInput {
  grades: number;
  curriculum: string;
  rank: RankKey;
  sat: number | null;
  english: EnglishKey;
  activities: number;
  awards: number;
  essays: number;
  majorFit: number;
  field: string;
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

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const RANK_POINTS: Record<RankKey, number> = {
  unknown: 1,
  top1: 6,
  top5: 5,
  top10: 4,
  top25: 2,
  top50: 1,
  lower: 0,
};

const ENGLISH_POINTS: Record<EnglishKey, number> = {
  none: 0,
  medium: 2,
  ielts65: 2,
  ielts7: 4,
  toefl100: 4,
  duolingo120: 4,
};

const ACTIVITY_POINTS = [2, 8, 14, 20];
const AWARD_POINTS = [2, 6, 10, 15];
const ESSAY_POINTS = [2, 6, 11, 15];
const MAJOR_POINTS = [2, 5, 8, 10];

const AREA_LABELS: Record<AreaKey, string> = {
  academics: "Academics",
  activities: "Activities",
  awards: "Awards",
  essays: "Essays",
  majorFit: "Major fit",
};

const AREA_NOTES: Record<AreaKey, string> = {
  academics: "Grades, class rank, SAT and English.",
  activities: "Depth, leadership and impact.",
  awards: "Recognition outside your school.",
  essays: "Draft status and feedback.",
  majorFit: "A clear link between you and your field.",
};

const ACTIONS: Record<AreaKey, string> = {
  academics: "Choose one subject or test area to work on next. Track your progress instead of chasing a single number.",
  activities: "Choose an activity you genuinely enjoy. Build your skills over time and note what you contribute.",
  awards: "If a project interests you, consider sharing it in a showcase or competition that suits your goals.",
  essays: "Write a first draft around one specific moment or question. Ask someone you trust to read it.",
  majorFit: "Try a small project, course or reading related to your field. Notice what you enjoy exploring.",
};

const STRENGTHS: Record<AreaKey, string> = {
  academics: "You have a useful academic foundation to build on.",
  activities: "Your activities show involvement and a willingness to contribute.",
  awards: "Your recognition reflects work you have taken beyond the classroom.",
  essays: "You have made a start on telling your story. Keep refining it in your own voice.",
  majorFit: "You are building a clearer connection between your interests and your intended field.",
};

export function scoreProfile(input: ProfileInput): ProfileResult {
  let gradePoints: number;
  if (input.grades >= 90) gradePoints = 22;
  else if (input.grades >= 85) gradePoints = 19;
  else if (input.grades >= 80) gradePoints = 16;
  else if (input.grades >= 75) gradePoints = 12;
  else if (input.grades >= 70) gradePoints = 8;
  else if (input.grades >= 60) gradePoints = 4;
  else gradePoints = 1;

  let satPoints = 0;
  if (input.sat !== null) {
    if (input.sat >= 1500) satPoints = 8;
    else if (input.sat >= 1400) satPoints = 6;
    else if (input.sat >= 1300) satPoints = 4;
    else if (input.sat >= 1200) satPoints = 2;
    else if (input.sat >= 1100) satPoints = 1;
  }

  const academics = clamp(
    gradePoints + RANK_POINTS[input.rank] + satPoints + ENGLISH_POINTS[input.english],
    0,
    40,
  );
  const activities = ACTIVITY_POINTS[clamp(Math.round(input.activities), 0, 3)] ?? 2;
  const awards = AWARD_POINTS[clamp(Math.round(input.awards), 0, 3)] ?? 2;
  const essays = ESSAY_POINTS[clamp(Math.round(input.essays), 0, 3)] ?? 2;
  const majorFit = MAJOR_POINTS[clamp(Math.round(input.majorFit), 0, 3)] ?? 2;

  const breakdown: AreaScore[] = [
    { key: "academics", label: AREA_LABELS.academics, value: academics, max: 40, note: AREA_NOTES.academics },
    { key: "activities", label: AREA_LABELS.activities, value: activities, max: 20, note: AREA_NOTES.activities },
    { key: "awards", label: AREA_LABELS.awards, value: awards, max: 15, note: AREA_NOTES.awards },
    { key: "essays", label: AREA_LABELS.essays, value: essays, max: 15, note: AREA_NOTES.essays },
    { key: "majorFit", label: AREA_LABELS.majorFit, value: majorFit, max: 10, note: AREA_NOTES.majorFit },
  ];

  const total = Math.round(academics + activities + awards + essays + majorFit);

  let band = "Early days";
  let bandKey: ProfileResult["bandKey"] = "early";
  let summary = "You have a starting point. Choose one subject or activity to give a little attention next.";
  if (total >= 85) {
    band = "Very strong";
    bandKey = "top";
    summary = "You have built several strong elements. Tailor each application to the school and programme.";
  } else if (total >= 70) {
    band = "Strong";
    bandKey = "strong";
    summary = "There is a solid mix here. Choose one area you would most like to strengthen next.";
  } else if (total >= 55) {
    band = "Getting there";
    bandKey = "building";
    summary = "Some good foundations are already in place. One manageable improvement can be a useful next step.";
  }

  const byRatio = [...breakdown].sort((a, b) => b.value / b.max - a.value / a.max);
  const strengths = byRatio.slice(0, 2).map((area) => STRENGTHS[area.key]);
  const weakest = byRatio.slice(-3).reverse();
  const nextSteps = weakest.map((area) => ACTIONS[area.key]);

  return { total, band, bandKey, summary, breakdown, strengths, nextSteps };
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
    typeof input.rank === "string" &&
    (input.sat === null || (typeof input.sat === "number" && Number.isFinite(input.sat))) &&
    typeof input.english === "string" &&
    typeof input.activities === "number" &&
    typeof input.awards === "number" &&
    typeof input.essays === "number" &&
    typeof input.majorFit === "number" &&
    typeof input.field === "string"
  );
}
