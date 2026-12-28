import { FIELD_LABELS, FIELD_SHORT, type FieldKey, type ProfileInput } from "./profile";

export type Region = "Pakistan" | "US" | "UK" | "Canada" | "Europe";
export type FitKey = "reach" | "target" | "likely" | "unknown";
export type CostBand = "low" | "mid" | "high";
export type AidLevel = "strong" | "some" | "limited";
export type TestPolicy = "sat" | "optional" | "entry" | "grades";

export interface University {
  id: string;
  name: string;
  place: string;
  region: Region;
  baseline: number;
  fields: FieldKey[];
  cost: CostBand;
  aid: AidLevel;
  entryTest: string;
  testPolicy: TestPolicy;
  note: string;
  website: string;
}

export interface FitInfo {
  key: FitKey;
  label: string;
  text: string;
}

export function logoFor(id: string): string {
  return `/logos/${id}.png`;
}

export const REGIONS: Array<"All" | Region> = ["All", "Pakistan", "US", "UK", "Canada", "Europe"];
export const COST_BANDS: Array<"All" | CostBand> = ["All", "low", "mid", "high"];

export const COST_LABELS: Record<CostBand, string> = {
  low: "Low",
  mid: "Mid",
  high: "High",
};

export const AID_LABELS: Record<AidLevel, string> = {
  strong: "Strong aid",
  some: "Some aid",
  limited: "Limited aid",
};

export const TEST_POLICY_LABELS: Record<TestPolicy, string> = {
  sat: "SAT/ACT expected",
  optional: "Tests optional",
  entry: "Own entry test",
  grades: "Grades-based",
};

export const UNIVERSITIES: University[] = [
  // Pakistan
  {
    id: "lums",
    name: "LUMS",
    place: "Lahore, Pakistan",
    region: "Pakistan",
    baseline: 74,
    fields: ["business", "cs-eng", "humanities", "science"],
    cost: "mid",
    aid: "strong",
    entryTest: "SAT or LUMS own test",
    testPolicy: "entry",
    note: "Selective liberal arts and business. Strong grades, tests and activities matter.",
    website: "https://lums.edu.pk",
  },
  {
    id: "nust",
    name: "NUST",
    place: "Islamabad, Pakistan",
    region: "Pakistan",
    baseline: 66,
    fields: ["cs-eng", "science", "business"],
    cost: "low",
    aid: "strong",
    entryTest: "NUST NET (own test)",
    testPolicy: "entry",
    note: "Strong maths and science. The NUST entry test (NET) carries heavy weight.",
    website: "https://nust.edu.pk",
  },
  {
    id: "fast",
    name: "FAST-NUCES",
    place: "Islamabad, Lahore, Karachi",
    region: "Pakistan",
    baseline: 62,
    fields: ["cs-eng", "business"],
    cost: "low",
    aid: "some",
    entryTest: "FAST entry test",
    testPolicy: "entry",
    note: "Known for computing. The FAST entry test and maths grades matter.",
    website: "https://nu.edu.pk",
  },
  {
    id: "giki",
    name: "GIKI",
    place: "Topi, Pakistan",
    region: "Pakistan",
    baseline: 64,
    fields: ["cs-eng", "science"],
    cost: "mid",
    aid: "strong",
    entryTest: "GIKI test + interview",
    testPolicy: "entry",
    note: "Engineering and sciences with a residential campus. Own test and interview.",
    website: "https://giki.edu.pk",
  },
  {
    id: "iba",
    name: "IBA Karachi",
    place: "Karachi, Pakistan",
    region: "Pakistan",
    baseline: 68,
    fields: ["business", "cs-eng"],
    cost: "mid",
    aid: "strong",
    entryTest: "IBA test or SAT",
    testPolicy: "entry",
    note: "Business and economics. Entry test, grades and interviews matter.",
    website: "https://iba.edu.pk",
  },
  {
    id: "habib",
    name: "Habib University",
    place: "Karachi, Pakistan",
    region: "Pakistan",
    baseline: 68,
    fields: ["cs-eng", "science", "humanities", "arts"],
    cost: "mid",
    aid: "strong",
    entryTest: "Habib test + interview + grades",
    testPolicy: "entry",
    note: "Liberal arts and engineering. Interviews and a clear story help.",
    website: "https://habib.edu.pk",
  },
  {
    id: "aku",
    name: "Aga Khan University",
    place: "Karachi, Pakistan",
    region: "Pakistan",
    baseline: 84,
    fields: ["medicine", "science"],
    cost: "mid",
    aid: "some",
    entryTest: "AKU entry test + interview",
    testPolicy: "entry",
    note: "Very selective medicine and health. Strong science grades and the AKU test.",
    website: "https://www.aku.edu",
  },
  {
    id: "comsats",
    name: "COMSATS University",
    place: "Islamabad and campuses, Pakistan",
    region: "Pakistan",
    baseline: 55,
    fields: ["cs-eng", "science", "business"],
    cost: "low",
    aid: "some",
    entryTest: "NTS or COMSATS test",
    testPolicy: "entry",
    note: "Broad computing and science options across several campuses.",
    website: "https://www.comsats.edu.pk",
  },
  {
    id: "uet",
    name: "UET Lahore",
    place: "Lahore, Pakistan",
    region: "Pakistan",
    baseline: 58,
    fields: ["cs-eng", "science"],
    cost: "low",
    aid: "some",
    entryTest: "ECAT / UET test",
    testPolicy: "entry",
    note: "Public engineering university. ECAT or UET test plus FSc marks.",
    website: "https://uet.edu.pk",
  },
  {
    id: "pu",
    name: "Punjab University",
    place: "Lahore, Pakistan",
    region: "Pakistan",
    baseline: 48,
    fields: ["science", "humanities", "business", "arts"],
    cost: "low",
    aid: "limited",
    entryTest: "Merit and programme test",
    testPolicy: "grades",
    note: "Wide range of programmes and a large campus. Merit cut-offs vary by course.",
    website: "https://pu.edu.pk",
  },
  {
    id: "air",
    name: "Air University",
    place: "Islamabad, Pakistan",
    region: "Pakistan",
    baseline: 56,
    fields: ["cs-eng", "business"],
    cost: "mid",
    aid: "some",
    entryTest: "Air University test or SAT",
    testPolicy: "entry",
    note: "Computing, engineering and business with a growing Islamabad campus.",
    website: "https://au.edu.pk",
  },
  {
    id: "ned",
    name: "NED University",
    place: "Karachi, Pakistan",
    region: "Pakistan",
    baseline: 54,
    fields: ["cs-eng", "science"],
    cost: "low",
    aid: "some",
    entryTest: "NED test / ECAT",
    testPolicy: "entry",
    note: "Engineering and architecture in Karachi. Test and FSc marks matter.",
    website: "https://www.neduet.edu.pk",
  },

  // United States
  {
    id: "mit",
    name: "MIT",
    place: "Cambridge, US",
    region: "US",
    baseline: 92,
    fields: ["cs-eng", "science", "business"],
    cost: "high",
    aid: "strong",
    entryTest: "SAT/ACT + English required",
    testPolicy: "sat",
    note: "Very selective. Strong grades, tests and independent projects.",
    website: "https://www.mit.edu",
  },
  {
    id: "stanford",
    name: "Stanford University",
    place: "Stanford, US",
    region: "US",
    baseline: 90,
    fields: ["cs-eng", "science", "business", "humanities", "arts", "medicine"],
    cost: "high",
    aid: "strong",
    entryTest: "SAT/ACT optional; English required",
    testPolicy: "optional",
    note: "Very selective. Strong academics plus a clear personal story.",
    website: "https://www.stanford.edu",
  },
  {
    id: "harvard",
    name: "Harvard University",
    place: "Cambridge, US",
    region: "US",
    baseline: 92,
    fields: ["cs-eng", "science", "business", "humanities", "arts", "medicine"],
    cost: "high",
    aid: "strong",
    entryTest: "SAT/ACT optional; English required",
    testPolicy: "optional",
    note: "Very selective. Strong all-round profile and essays.",
    website: "https://www.harvard.edu",
  },
  {
    id: "berkeley",
    name: "UC Berkeley",
    place: "Berkeley, US",
    region: "US",
    baseline: 82,
    fields: ["cs-eng", "science", "business", "humanities"],
    cost: "high",
    aid: "some",
    entryTest: "SAT/ACT optional; English required",
    testPolicy: "optional",
    note: "Selective public university. Strong grades and course rigor matter.",
    website: "https://www.berkeley.edu",
  },
  {
    id: "ucla",
    name: "UCLA",
    place: "Los Angeles, US",
    region: "US",
    baseline: 80,
    fields: ["cs-eng", "science", "business", "humanities", "arts", "medicine"],
    cost: "high",
    aid: "some",
    entryTest: "SAT/ACT optional; English required",
    testPolicy: "optional",
    note: "Selective. Grades, activities and essays all count.",
    website: "https://www.ucla.edu",
  },
  {
    id: "nyu",
    name: "New York University",
    place: "New York, US",
    region: "US",
    baseline: 74,
    fields: ["cs-eng", "science", "business", "humanities", "arts", "medicine"],
    cost: "high",
    aid: "some",
    entryTest: "SAT/ACT optional; English required",
    testPolicy: "optional",
    note: "Selective. Strong grades and a clear major fit.",
    website: "https://www.nyu.edu",
  },
  {
    id: "bu",
    name: "Boston University",
    place: "Boston, US",
    region: "US",
    baseline: 70,
    fields: ["cs-eng", "science", "business", "humanities", "arts", "medicine"],
    cost: "high",
    aid: "some",
    entryTest: "SAT/ACT optional; English required",
    testPolicy: "optional",
    note: "Selective. Solid academics and activities.",
    website: "https://www.bu.edu",
  },
  {
    id: "asu",
    name: "Arizona State University",
    place: "Tempe, US",
    region: "US",
    baseline: 48,
    fields: ["cs-eng", "science", "business", "humanities", "arts", "medicine"],
    cost: "high",
    aid: "limited",
    entryTest: "SAT/ACT optional; English required",
    testPolicy: "optional",
    note: "Broad access. A useful likely option for many profiles.",
    website: "https://www.asu.edu",
  },

  // United Kingdom
  {
    id: "oxford",
    name: "University of Oxford",
    place: "Oxford, UK",
    region: "UK",
    baseline: 90,
    fields: ["cs-eng", "science", "business", "humanities", "medicine"],
    cost: "high",
    aid: "some",
    entryTest: "UCAS grades + admissions test and interview",
    testPolicy: "grades",
    note: "Very selective. Strong grades and deep subject interest.",
    website: "https://www.ox.ac.uk",
  },
  {
    id: "cambridge",
    name: "University of Cambridge",
    place: "Cambridge, UK",
    region: "UK",
    baseline: 90,
    fields: ["cs-eng", "science", "business", "humanities", "medicine", "arts"],
    cost: "high",
    aid: "some",
    entryTest: "UCAS grades + admissions test and interview",
    testPolicy: "grades",
    note: "Very selective. Strong grades and subject depth.",
    website: "https://www.cam.ac.uk",
  },
  {
    id: "imperial",
    name: "Imperial College London",
    place: "London, UK",
    region: "UK",
    baseline: 86,
    fields: ["cs-eng", "science", "medicine", "business"],
    cost: "high",
    aid: "some",
    entryTest: "UCAS grades + admissions test for some courses",
    testPolicy: "grades",
    note: "Very selective. Strong maths and science background.",
    website: "https://www.imperial.ac.uk",
  },
  {
    id: "ucl",
    name: "University College London",
    place: "London, UK",
    region: "UK",
    baseline: 82,
    fields: ["cs-eng", "science", "business", "humanities", "arts", "medicine"],
    cost: "high",
    aid: "some",
    entryTest: "UCAS grades + English",
    testPolicy: "grades",
    note: "Selective. Strong grades and a clear subject match.",
    website: "https://www.ucl.ac.uk",
  },
  {
    id: "edinburgh",
    name: "University of Edinburgh",
    place: "Edinburgh, UK",
    region: "UK",
    baseline: 74,
    fields: ["cs-eng", "science", "business", "humanities", "arts", "medicine"],
    cost: "high",
    aid: "some",
    entryTest: "UCAS grades + English",
    testPolicy: "grades",
    note: "Selective. Good grades and subject fit.",
    website: "https://www.ed.ac.uk",
  },
  {
    id: "manchester",
    name: "University of Manchester",
    place: "Manchester, UK",
    region: "UK",
    baseline: 68,
    fields: ["cs-eng", "science", "business", "humanities", "arts", "medicine"],
    cost: "high",
    aid: "limited",
    entryTest: "UCAS grades + English",
    testPolicy: "grades",
    note: "Selective. Solid grades and a clear course choice.",
    website: "https://www.manchester.ac.uk",
  },
  {
    id: "qmul",
    name: "Queen Mary University of London",
    place: "London, UK",
    region: "UK",
    baseline: 56,
    fields: ["cs-eng", "science", "business", "humanities", "arts", "medicine"],
    cost: "high",
    aid: "limited",
    entryTest: "UCAS grades + English",
    testPolicy: "grades",
    note: "More accessible. A useful likely option in London.",
    website: "https://www.qmul.ac.uk",
  },

  // Canada
  {
    id: "toronto",
    name: "University of Toronto",
    place: "Toronto, Canada",
    region: "Canada",
    baseline: 82,
    fields: ["cs-eng", "science", "business", "humanities", "arts", "medicine"],
    cost: "high",
    aid: "some",
    entryTest: "Grades + English; some courses need supplements",
    testPolicy: "grades",
    note: "Selective. Strong grades and course rigor.",
    website: "https://www.utoronto.ca",
  },
  {
    id: "ubc",
    name: "University of British Columbia",
    place: "Vancouver, Canada",
    region: "Canada",
    baseline: 78,
    fields: ["cs-eng", "science", "business", "humanities", "arts", "medicine"],
    cost: "high",
    aid: "some",
    entryTest: "Grades + English; personal profile for some courses",
    testPolicy: "grades",
    note: "Selective. Strong grades and activities.",
    website: "https://www.ubc.ca",
  },
  {
    id: "mcgill",
    name: "McGill University",
    place: "Montreal, Canada",
    region: "Canada",
    baseline: 76,
    fields: ["cs-eng", "science", "business", "humanities", "arts", "medicine"],
    cost: "high",
    aid: "limited",
    entryTest: "Grades + English; test scores can help",
    testPolicy: "optional",
    note: "Selective. Grades and test scores carry weight.",
    website: "https://www.mcgill.ca",
  },
  {
    id: "waterloo",
    name: "University of Waterloo",
    place: "Waterloo, Canada",
    region: "Canada",
    baseline: 76,
    fields: ["cs-eng", "science", "business"],
    cost: "high",
    aid: "some",
    entryTest: "Grades + English; some programmes need supplements",
    testPolicy: "grades",
    note: "Strong co-op culture and computing. Maths grades matter.",
    website: "https://uwaterloo.ca",
  },

  // Europe
  {
    id: "tudelft",
    name: "TU Delft",
    place: "Delft, Netherlands",
    region: "Europe",
    baseline: 78,
    fields: ["cs-eng", "science"],
    cost: "mid",
    aid: "some",
    entryTest: "Maths and physics grades + English",
    testPolicy: "grades",
    note: "Selective. Strong maths and science grades.",
    website: "https://www.tudelft.nl",
  },
  {
    id: "bocconi",
    name: "Bocconi University",
    place: "Milan, Italy",
    region: "Europe",
    baseline: 78,
    fields: ["business", "humanities"],
    cost: "high",
    aid: "strong",
    entryTest: "SAT/ACT or Bocconi own test",
    testPolicy: "optional",
    note: "Selective business and economics school. Tests and grades matter.",
    website: "https://www.unibocconi.eu",
  },
  {
    id: "trinity",
    name: "Trinity College Dublin",
    place: "Dublin, Ireland",
    region: "Europe",
    baseline: 72,
    fields: ["cs-eng", "science", "business", "humanities", "arts", "medicine"],
    cost: "high",
    aid: "some",
    entryTest: "Grades + English",
    testPolicy: "grades",
    note: "Selective. Good grades and a clear course match.",
    website: "https://www.tcd.ie",
  },
  {
    id: "tum",
    name: "Technical University of Munich",
    place: "Munich, Germany",
    region: "Europe",
    baseline: 70,
    fields: ["cs-eng", "science"],
    cost: "low",
    aid: "limited",
    entryTest: "Recognised school-leaving diploma + English or German",
    testPolicy: "grades",
    note: "Low tuition for many programmes. Check diploma recognition and language rules.",
    website: "https://www.tum.de",
  },
  {
    id: "uva",
    name: "University of Amsterdam",
    place: "Amsterdam, Netherlands",
    region: "Europe",
    baseline: 68,
    fields: ["cs-eng", "science", "business", "humanities", "arts", "medicine"],
    cost: "high",
    aid: "some",
    entryTest: "Grades + English",
    testPolicy: "grades",
    note: "Selective. Good grades and a clear programme match.",
    website: "https://www.uva.nl",
  },
];

const FIT_TEXT: Record<FitKey, string> = {
  reach: "Your score is below this school's guide line. A reach option.",
  target: "Your score is near this school's guide line.",
  likely: "Your score is comfortably above this school's guide line.",
  unknown: "Check your profile to see how this school fits.",
};

export function getFit(score: number | null, baseline: number): FitInfo {
  if (score === null) {
    return { key: "unknown", label: "Check profile first", text: FIT_TEXT.unknown };
  }
  const gap = score - baseline;
  if (gap >= 8) return { key: "likely", label: "Likely", text: FIT_TEXT.likely };
  if (gap >= -2) return { key: "target", label: "Target", text: FIT_TEXT.target };
  return {
    key: "reach",
    label: "Reach",
    text: gap <= -12 ? "Your score is far below this guide line right now. A reach option." : FIT_TEXT.reach,
  };
}

export interface ListBalance {
  reach: number;
  target: number;
  likely: number;
  unknown: number;
  message: string;
}

export function getListBalance(selected: University[], score: number | null): ListBalance {
  const counts = { reach: 0, target: 0, likely: 0, unknown: 0 };
  for (const school of selected) {
    const key = getFit(score, school.baseline).key;
    counts[key] += 1;
  }

  let message = "Looks balanced. Keep checking each school's official requirements.";
  if (selected.length === 0) {
    message = "Your list is empty. Add schools from the cards.";
  } else if (score === null) {
    message = "Check your profile above to see the balance of your list.";
  } else {
    const gaps: string[] = [];
    if (counts.likely === 0) gaps.push("add a likely school");
    if (counts.target === 0) gaps.push("add a target school");
    if (counts.reach === 0) gaps.push("add a reach school");
    if (gaps.length > 0) {
      message = "To balance your list: " + gaps.join("; ") + ".";
    } else if (counts.reach > counts.target + counts.likely + 1) {
      message = "Too many reaches for now. Add one or two more target or likely schools.";
    }
  }

  return { ...counts, message };
}

function fieldMatches(profile: ProfileInput, school: University): boolean {
  return profile.field === "undecided" || school.fields.includes(profile.field);
}

export function getSuggestions(
  profile: ProfileInput | null,
  score: number | null,
  selectedIds: string[],
  region: "All" | Region,
  budget: "any" | CostBand,
): University[] {
  if (!profile || score === null) return [];
  const budgetRank = { low: 1, mid: 2, high: 3 } as const;
  const maxBudget = budget === "any" ? 3 : budgetRank[budget];

  let pool = UNIVERSITIES.filter(
    (school) =>
      !selectedIds.includes(school.id) &&
      (region === "All" || school.region === region) &&
      fieldMatches(profile, school),
  );
  if (pool.length < 3) {
    pool = UNIVERSITIES.filter(
      (school) => !selectedIds.includes(school.id) && (region === "All" || school.region === region),
    );
  }

  const scored = pool
    .map((school) => {
      const fit = getFit(score, school.baseline).key;
      let value = 0;
      if (fieldMatches(profile, school)) value += 5;
      if (budgetRank[school.cost] <= maxBudget) value += 2;
      if (school.aid === "strong") value += 1;
      if (fit === "target") value += 4;
      if (fit === "likely") value += 3;
      if (fit === "reach") value += 1;
      value -= Math.abs(score - school.baseline) / 15;
      return { school, value, fit };
    })
    .sort((a, b) => b.value - a.value);

  const picks: University[] = [];
  for (const wanted of ["target", "likely", "reach"] as const) {
    const match = scored.find((item) => item.fit === wanted && !picks.includes(item.school));
    if (match) picks.push(match.school);
    if (picks.length === 3) break;
  }
  for (const item of scored) {
    if (picks.length >= 3) break;
    if (!picks.includes(item.school)) picks.push(item.school);
  }
  return picks.slice(0, 3);
}

export interface UniAssessment {
  fit: FitInfo;
  gap: number | null;
  reasons: string[];
  missing: string[];
  advice: string[];
}

export function assessUniversity(school: University, profile: ProfileInput, score: number | null): UniAssessment {
  const fit = getFit(score, school.baseline);
  const gap = score === null ? null : score - school.baseline;
  const reasons: string[] = [];
  const missing: string[] = [];
  const advice: string[] = [];

  if (score !== null && gap !== null) {
    const gapText = gap >= 0 ? `+${gap}` : String(gap);
    reasons.push(`Guide score ${score}/100 against this school's ${school.baseline}+ guide line (${gapText}).`);
  }

  if (profile.field === "undecided") {
    advice.push(`You are undecided. Explore which of these courses fit you: ${school.fields.map((field) => FIELD_SHORT[field]).join(", ")}.`);
  } else if (school.fields.includes(profile.field)) {
    reasons.push(`Offers your intended field: ${FIELD_LABELS[profile.field]}.`);
  } else {
    missing.push(`This school is not tagged for ${FIELD_LABELS[profile.field]} in our starter data. Check its course list before applying.`);
  }

  if (profile.activities >= 2 && profile.leadership >= 2) {
    reasons.push("Your activities and leadership give you strong material for your application.");
  } else if (school.baseline >= 70) {
    missing.push("Selective schools look for sustained activities and leadership. Build one clear story.");
  }

  if (school.testPolicy === "sat" && profile.sat === null) {
    missing.push("SAT or ACT is expected here. Add a score or plan a test date.");
  } else if (school.testPolicy === "entry") {
    advice.push(`Entry test: ${school.entryTest}. Check dates and register early.`);
  } else if (school.testPolicy === "grades") {
    advice.push(`Entry requirements: ${school.entryTest}. Confirm them on the official course page.`);
  } else if (school.testPolicy === "optional" && profile.sat === null) {
    advice.push("Tests are optional here. A strong score can still help if your grades are lower.");
  }

  if (profile.english === "none") {
    missing.push("No English test on file yet. Check the minimum for international applicants.");
  } else {
    reasons.push("You have an English test or English-medium study on record. Confirm the minimum score for this school.");
  }

  if (profile.field === "medicine") {
    advice.push("Medicine usually has extra tests and interviews. Confirm every requirement on the official page.");
  }

  if (school.cost === "high" && school.aid !== "strong") {
    missing.push("High cost band with limited aid. Check fees and scholarships before you apply.");
  } else if (school.aid === "strong") {
    reasons.push("Strong aid is available. Check if you qualify as an international student.");
  }

  if (profile.subjectFit < 2) {
    advice.push("Strengthen your major story with one project, course or activity you can explain clearly.");
  }

  if (fit.key === "reach") {
    advice.push("Reach option. Apply if it fits your goals, and keep target and likely schools on your list.");
  } else if (fit.key === "target") {
    advice.push("Good target. Polish your weakest guide score area and give your essays time.");
  } else if (fit.key === "likely") {
    advice.push("Keep this as a likely option. Check that you would be happy to study there.");
  } else {
    advice.push("Complete your profile to see a full assessment.");
  }

  if (!reasons.length) reasons.push("Complete your profile to see academic and activity compatibility.");

  return { fit, gap, reasons, missing, advice };
}
