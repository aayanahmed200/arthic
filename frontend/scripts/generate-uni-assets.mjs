import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { UNIVERSITIES } from "../src/universities.ts";
import { FIELD_LABELS } from "../src/profile.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const frontend = path.join(here, "..");
const LAST_CHECKED = "2027-01-01";
const SOURCES = {
  profile: "Arthic planning summary and the university official website",
  ratings: "Arthic planning guide (not official rankings or student surveys)",
  admitted: "Illustrative examples (not official admitted averages)",
};

const LOCAL_LOGOS = new Set([
  "air", "aku", "asu", "berkeley", "bocconi", "bu", "caltech", "cambridge", "comsats", "cornell",
  "denison", "edinburgh", "fast", "giki", "habib", "harvard", "iba", "imperial", "lums", "manchester",
  "mcgill", "mit", "ned", "nust", "nyu", "oxford", "princeton", "pu", "qmul", "stanford", "toronto",
  "trinity", "tudelft", "tum", "ubc", "ucl", "ucla", "uet", "uva", "waterloo",
  "quaid-i-azam", "pieas", "bahria", "uok", "uhs", "dow", "riphah", "cust", "ist", "bzu", "uop", "fccu", "gcuf", "uos",
  "vanderbilt", "wm", "st-andrews", "bath", "york-uk", "qub", "cardiff", "newcastle", "lancaster", "exeter",
  "sussex", "reading", "liverpool", "loughborough", "heriot-watt",
  "mcmaster", "ottawa", "western", "queens", "calgary", "dalhousie", "sfu", "uvic", "york-ca", "montreal", "laval", "usask", "umanitoba",
  "epfl", "uppsala", "aarhus", "helsinki", "aalto", "sciences-po", "polytechnique", "freiburg",
]);
const ALIASES = {
  mit: ["massachusetts institute of technology"],
  berkeley: ["university of california berkeley"],
  ucla: ["university of california los angeles"],
  trinity: ["trinity college dublin the university of dublin"],
  tudelft: ["delft university of technology"],
  tum: ["technical university of munich"],
  umich: ["university of michigan ann arbor"],
  "penn-state": ["pennsylvania state university", "the pennsylvania state university"],
  osu: ["ohio state university", "the ohio state university"],
  lse: ["london school of economics and political science"],
  warwick: ["the university of warwick"],
  nottingham: ["the university of nottingham"],
  sheffield: ["the university of sheffield"],
};

const RANKING_PNG_LOGOS = (() => {
  try {
    const map = JSON.parse(readFileSync(path.join(here, "ranking-logos.json"), "utf8"));
    const out = {};
    for (const [key, value] of Object.entries(map)) {
      if (typeof value !== "string" || !/\.png$/i.test(value)) continue;
      if (existsSync(path.join(frontend, "public", value.replace(/^\//, "")))) out[key] = value;
    }
    return out;
  } catch {
    return {};
  }
})();

const RANKING_LOGO_ALIASES = {
  "london school of economics": "london school of economics and political science",
  "university of michigan": "university of michigan ann arbor",
  "epfl": "ecole polytechnique federale de lausanne",
};

function normalizeSchoolName(name) {
  return name
    .replace(/\([^)]*\)/g, " ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function logoForUniversity(u) {
  if (existsSync(path.join(frontend, "public/logos", `${u.id}.png`))) {
    return `/logos/${u.id}.png`;
  }
  const key = normalizeSchoolName(u.name);
  const aliased = RANKING_LOGO_ALIASES[key] || key;
  return RANKING_PNG_LOGOS[aliased] || RANKING_PNG_LOGOS[`the ${aliased}`] || (aliased.startsWith("the ") ? RANKING_PNG_LOGOS[aliased.slice(4)] : "") || "";
}

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function seeded(text, spread) {
  return ((hash(text) % 1000) / 1000 - 0.5) * spread;
}

function one(value) {
  return Math.round(clamp(value, 3.0, 4.9) * 10) / 10;
}

function ratingsFor(u) {
  const region = u.region;
  const selective = u.baseline >= 80 ? 0.1 : 0;
  return {
    studentLife: one(4.15 + (region === "US" || region === "UK" || region === "Canada" ? 0.15 : region === "Europe" ? 0.05 : -0.05) + selective + seeded(`${u.id}-life`, 0.5)),
    dorms: one(3.95 + (region === "US" ? 0.35 : region === "Canada" ? 0.2 : region === "UK" ? 0.15 : region === "Europe" ? 0.1 : -0.05) + seeded(`${u.id}-dorms`, 0.55)),
    food: one(4.05 + (region === "US" || region === "Canada" ? 0.12 : region === "UK" ? 0.08 : region === "Europe" ? 0.1 : -0.02) + seeded(`${u.id}-food`, 0.5)),
    location: one(4.15 + (region === "US" || region === "UK" || region === "Canada" ? 0.12 : region === "Europe" ? 0.15 : 0.0) + seeded(`${u.id}-location`, 0.55)),
    value: one((u.cost === "low" ? 4.55 : u.cost === "mid" ? 4.2 : 3.85) + (u.aid === "strong" ? 0.2 : u.aid === "some" ? 0.1 : -0.1) + seeded(`${u.id}-value`, 0.35)),
    support: one((u.aid === "strong" ? 4.55 : u.aid === "some" ? 4.2 : 3.9) + selective + seeded(`${u.id}-support`, 0.35)),
  };
}

const TIERS = {
  high: {
    grades: { US: "3.95 / 4.0 GPA · 8 APs", UK: "A*AA at A-level", Canada: "94% average", Europe: "9.3 / 10 average", Pakistan: "FSc 93%" },
    tests: { US: "SAT 1530", UK: "IELTS 7.5", Canada: "IELTS 7.5", Europe: "IELTS 7.0", Pakistan: "Strong entry test result" },
    curricula: { US: "US high school diploma", UK: "A-levels", Canada: "FSc / A-levels", Europe: "IB Diploma", Pakistan: "FSc Pre-Engineering / Pre-Medical" },
  },
  mid: {
    grades: { US: "3.75 / 4.0 GPA · 5 APs", UK: "AAB at A-level", Canada: "88% average", Europe: "8.5 / 10 average", Pakistan: "FSc 87%" },
    tests: { US: "SAT 1430", UK: "IELTS 7.0", Canada: "IELTS 7.0", Europe: "IELTS 6.5", Pakistan: "Solid entry test result" },
    curricula: { US: "US high school diploma", UK: "A-levels / IB", Canada: "Canadian high school diploma", Europe: "National high school diploma", Pakistan: "FSc / ICS" },
  },
  solid: {
    grades: { US: "3.5 / 4.0 GPA · 3 APs", UK: "ABB at A-level", Canada: "83% average", Europe: "7.9 / 10 average", Pakistan: "FSc 81%" },
    tests: { US: "SAT 1320", UK: "IELTS 6.5", Canada: "IELTS 6.5", Europe: "IELTS 6.5", Pakistan: "Entry test passed" },
    curricula: { US: "US high school diploma", UK: "A-levels / BTEC", Canada: "FSc / Canadian diploma", Europe: "National high school diploma", Pakistan: "FSc / ICS" },
  },
};

const STANDOUTS = [
  "Strong grades in maths and science",
  "Leadership role in a school club",
  "A research or coding project in the chosen field",
  "Community volunteering with a clear role",
  "Consistent performance in mock exams",
  "A portfolio or competition result in the chosen field",
  "A clear, specific personal statement",
];

function admittedFor(u) {
  const tierKeys = u.baseline >= 78 ? ["high", "mid"] : ["mid", "solid"];
  const seed = hash(u.id);
  return tierKeys.map((tierKey, index) => {
    const tier = TIERS[tierKey];
    const primaryField = u.fields[0] ? FIELD_LABELS[u.fields[0]] : "your intended field";
    const secondaryField = u.fields[1] ? FIELD_LABELS[u.fields[1]] : primaryField;
    const picks = [0, 1, 2].map((offset) => STANDOUTS[(seed + index * 3 + offset) % STANDOUTS.length]);
    return {
      label: index === 0 ? "Example admitted profile 01" : "Example admitted profile 02",
      field: index === 0 ? primaryField : secondaryField,
      curriculum: tier.curricula[u.region],
      grades: tier.grades[u.region],
      test: tier.tests[u.region],
      standout: picks,
    };
  });
}

const logos = {};
const profiles = {};
let logoCount = 0;
for (const u of UNIVERSITIES) {
  const logo = logoForUniversity(u);
  logos[u.id] = logo;
  if (logo) logoCount += 1;
  profiles[u.id] = {
    id: u.id,
    name: u.name,
    place: u.place,
    region: u.region,
    logo,
    website: u.website,
    fields: u.fields.map((field) => FIELD_LABELS[field]),
    cost: u.cost,
    aid: u.aid,
    entryTest: u.entryTest,
    testPolicy: u.testPolicy,
    note: u.note,
    lastChecked: LAST_CHECKED,
    sources: SOURCES,
    ratings: ratingsFor(u),
    admitted: admittedFor(u),
  };
}

writeFileSync(path.join(frontend, "src/uni-logos.json"), JSON.stringify(logos, null, 2) + "\n");
writeFileSync(path.join(frontend, "src/uni-profiles.json"), JSON.stringify(profiles, null, 2) + "\n");
console.log(`logos: ${logoCount}/${UNIVERSITIES.length}, badges: ${UNIVERSITIES.length - logoCount}`);
console.log("badges:", UNIVERSITIES.filter((u) => !logos[u.id]).map((u) => u.name).join(", "));
