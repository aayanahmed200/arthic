export type Region = "US" | "UK" | "Canada" | "Europe" | "Pakistan";
export type FitKey = "safer" | "target" | "stretch" | "long" | "unknown";

export interface University {
  id: string;
  name: string;
  place: string;
  region: Region;
  baseline: number;
  note: string;
}

export interface FitInfo {
  key: FitKey;
  label: string;
  text: string;
}

export const REGIONS: Array<"All" | Region> = ["All", "US", "UK", "Canada", "Europe", "Pakistan"];

export const UNIVERSITIES: University[] = [
  { id: "mit", name: "MIT", place: "Cambridge, US", region: "US", baseline: 90, note: "Very selective. Strong grades, tests and independent projects." },
  { id: "stanford", name: "Stanford University", place: "Stanford, US", region: "US", baseline: 89, note: "Very selective. Strong academics plus a clear personal story." },
  { id: "harvard", name: "Harvard University", place: "Cambridge, US", region: "US", baseline: 90, note: "Very selective. Strong all-round profile and essays." },
  { id: "berkeley", name: "UC Berkeley", place: "Berkeley, US", region: "US", baseline: 82, note: "Selective. Strong grades and course rigor matter." },
  { id: "ucla", name: "UCLA", place: "Los Angeles, US", region: "US", baseline: 80, note: "Selective. Grades, activities and essays all count." },
  { id: "nyu", name: "New York University", place: "New York, US", region: "US", baseline: 74, note: "Selective. Strong grades and a clear major fit." },
  { id: "bu", name: "Boston University", place: "Boston, US", region: "US", baseline: 70, note: "Selective. Solid academics and activities." },
  { id: "asu", name: "Arizona State University", place: "Tempe, US", region: "US", baseline: 48, note: "Broad access. A good safer choice for many profiles." },
  { id: "oxford", name: "University of Oxford", place: "Oxford, UK", region: "UK", baseline: 90, note: "Very selective. Strong grades and subject depth." },
  { id: "cambridge", name: "University of Cambridge", place: "Cambridge, UK", region: "UK", baseline: 90, note: "Very selective. Strong grades and subject depth." },
  { id: "imperial", name: "Imperial College London", place: "London, UK", region: "UK", baseline: 86, note: "Very selective. Strong maths and science background." },
  { id: "ucl", name: "University College London", place: "London, UK", region: "UK", baseline: 82, note: "Selective. Strong grades and a clear subject match." },
  { id: "edinburgh", name: "University of Edinburgh", place: "Edinburgh, UK", region: "UK", baseline: 74, note: "Selective. Good grades and subject fit." },
  { id: "manchester", name: "University of Manchester", place: "Manchester, UK", region: "UK", baseline: 68, note: "Selective. Solid grades and a clear course choice." },
  { id: "qmul", name: "Queen Mary University of London", place: "London, UK", region: "UK", baseline: 56, note: "More accessible. A useful safer option." },
  { id: "toronto", name: "University of Toronto", place: "Toronto, Canada", region: "Canada", baseline: 82, note: "Selective. Strong grades and course rigor." },
  { id: "ubc", name: "University of British Columbia", place: "Vancouver, Canada", region: "Canada", baseline: 78, note: "Selective. Strong grades and activities." },
  { id: "mcgill", name: "McGill University", place: "Montreal, Canada", region: "Canada", baseline: 76, note: "Selective. Grades and test scores carry weight." },
  { id: "tudelft", name: "TU Delft", place: "Delft, Netherlands", region: "Europe", baseline: 76, note: "Selective. Strong maths and science grades." },
  { id: "bocconi", name: "Bocconi University", place: "Milan, Italy", region: "Europe", baseline: 78, note: "Selective. Strong grades and test scores." },
  { id: "trinity", name: "Trinity College Dublin", place: "Dublin, Ireland", region: "Europe", baseline: 72, note: "Selective. Good grades and a clear course match." },
  { id: "lums", name: "LUMS", place: "Lahore, Pakistan", region: "Pakistan", baseline: 72, note: "Selective. Strong grades, SAT and activities." },
  { id: "nust", name: "NUST", place: "Islamabad, Pakistan", region: "Pakistan", baseline: 64, note: "Selective. Strong maths and science entry test." },
  { id: "iba", name: "IBA Karachi", place: "Karachi, Pakistan", region: "Pakistan", baseline: 66, note: "Selective. Good grades and entry test." },
];

const FIT_TEXT: Record<FitKey, string> = {
  safer: "Your score is comfortably above our guide line.",
  target: "Your score is near our guide line.",
  stretch: "Your score is a little below our guide line.",
  long: "Your score is well below our guide line right now.",
  unknown: "Check your profile to see how this school fits.",
};

export function getFit(score: number | null, baseline: number): FitInfo {
  if (score === null) {
    return { key: "unknown", label: "Check profile first", text: FIT_TEXT.unknown };
  }
  const gap = score - baseline;
  if (gap >= 8) return { key: "safer", label: "Safer", text: FIT_TEXT.safer };
  if (gap >= 0) return { key: "target", label: "Target", text: FIT_TEXT.target };
  if (gap >= -8) return { key: "stretch", label: "Stretch", text: FIT_TEXT.stretch };
  return { key: "long", label: "Long shot", text: FIT_TEXT.long };
}

export interface ListBalance {
  stretch: number;
  target: number;
  safer: number;
  long: number;
  message: string;
}

export function getListBalance(selected: University[], score: number | null): ListBalance {
  const counts = { stretch: 0, target: 0, safer: 0, long: 0 };
  for (const school of selected) {
    const key = getFit(score, school.baseline).key;
    if (key !== "unknown") counts[key] += 1;
  }

  let message = "Looks balanced. Keep checking each school's official requirements.";
  if (selected.length === 0) {
    message = "Your list is empty. Add schools from the cards.";
  } else if (score === null) {
    message = "Check your profile above to see the balance of your list.";
  } else {
    const gaps: string[] = [];
    if (counts.long > 0) gaps.push("swap a long shot for a target or safer school");
    if (counts.target === 0) gaps.push("add a target school");
    if (counts.safer === 0) gaps.push("add a safer school");
    if (gaps.length > 0) {
      message = "To balance your list: " + gaps.join("; ") + ".";
    } else if (counts.stretch === 0) {
      message = "Looks balanced. Add one or two stretch schools if you want to aim higher.";
    }
  }

  return { ...counts, message };
}
