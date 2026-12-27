import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "./styles.css";
import {
  applyWhatIf,
  FIELD_SHORT,
  getCompleteness,
  isValidProfile,
  scoreProfile,
  type CurriculumKey,
  type EnglishKey,
  type FieldKey,
  type ProfileField,
  type ProfileInput,
  type RankKey,
  type WhatIfKey,
} from "./profile";
import {
  AID_LABELS,
  assessUniversity,
  COST_LABELS,
  getFit,
  getListBalance,
  getSuggestions,
  REGIONS,
  TEST_POLICY_LABELS,
  UNIVERSITIES,
  type CostBand,
  type Region,
  type University,
} from "./universities";
import {
  LEVEL_LABELS,
  SCHOLARSHIPS,
  type ScholarshipLevel,
  type ScholarshipRegion,
} from "./scholarships";

const PROFILE_KEY = "arthic.profile.v2";
const LIST_KEY = "arthic.list.v2";
const PLAN_KEY = "arthic.plan.v2";
const STATUS_KEY = "arthic.status.v2";
const PREFS_KEY = "arthic.prefs.v2";
const ESSAY_KEY = "arthic.essay.v2";
const SCHOLARSHIP_KEY = "arthic.scholarships.v2";
const LEGACY_KEYS = ["arthic.profile.v1", "arthic.list.v1", "arthic.plan.v1", "arthic.essay.v1"];

interface PlanState {
  deadline: string;
  done: string[];
}

interface PlanTask {
  id: string;
  weeks: number;
  title: string;
  detail: string;
}

interface PrefsState {
  region: "All" | Region;
  budget: "any" | CostBand;
}

interface EssayState {
  type: string;
  prompt: string;
  draft: string;
}

interface EssayCheck {
  kind: "warn" | "ok";
  title: string;
  detail: string;
}

const SAMPLE_PROFILE: ProfileInput = {
  grades: 90,
  curriculum: "alevels",
  rank: "top5",
  sat: 1420,
  english: "ielts7",
  field: "cs-eng",
  activities: 2,
  leadership: 2,
  awards: 2,
  experience: 2,
  subjectFit: 2,
};

const PLAN_TASKS: PlanTask[] = [
  {
    id: "list",
    weeks: 12,
    title: "Build a balanced shortlist",
    detail: "Pick reach, target and likely schools. Check each school's field, cost band and entry test.",
  },
  {
    id: "recs",
    weeks: 10,
    title: "Ask for recommendation letters",
    detail: "Share your activity list and a short note about what you want each teacher to mention.",
  },
  {
    id: "draft",
    weeks: 8,
    title: "Write your personal statement draft",
    detail: "Tell one specific story about you. Use Essay Studio to spot clichés and repeated words.",
  },
  {
    id: "activities",
    weeks: 6,
    title: "Tighten your activities list",
    detail: "For each activity, write what you did, how much time you gave and what changed.",
  },
  {
    id: "tests",
    weeks: 4,
    title: "Finalise tests and documents",
    detail: "Check English scores, SAT or ACT, entry tests such as NET, FAST or ECAT, transcripts and official pages.",
  },
  {
    id: "forms",
    weeks: 2,
    title: "Fill forms and supplements",
    detail: "Write your supplements, check names and dates, and ask a teacher or friend to proofread.",
  },
  {
    id: "submit",
    weeks: 1,
    title: "Final check and submit",
    detail: "Check fees, documents and every answer. Submit at least 3 days early if you can.",
  },
];

const APPLY_STATUSES = [
  { value: "not-started", label: "Not started" },
  { value: "in-progress", label: "In progress" },
  { value: "documents", label: "Gathering documents" },
  { value: "ready", label: "Ready to submit" },
  { value: "submitted", label: "Submitted" },
  { value: "decision", label: "Decision received" },
];
const APPLY_STATUS_VALUES = APPLY_STATUSES.map((item) => item.value);
const ESSAY_TYPES = ["personal", "common", "supplemental", "sop", "scholarship"];
const ESSAY_LIMITS: Record<string, number> = {
  personal: 650,
  common: 650,
  supplemental: 250,
  sop: 800,
  scholarship: 500,
};

const GENERIC_PHRASES = [
  "ever since i was a child",
  "from a young age",
  "since childhood",
  "always dreamed",
  "dream school",
  "changed my life",
  "make a difference",
  "passion for",
  "hard work and dedication",
  "unique perspective",
  "learned the value of",
  "in today's world",
  "at the end of the day",
  "i believe that",
  "my whole life",
];

const STOP_WORDS = new Set([
  "this", "that", "with", "have", "from", "they", "them", "their", "there", "were", "been", "being", "about", "would",
  "could", "should", "which", "when", "where", "what", "your", "yours", "into", "through", "because", "also", "more",
  "most", "some", "such", "than", "then", "very", "just", "like", "made", "make", "will", "want", "much", "many",
  "each", "even", "only", "over", "after", "before", "while", "other", "these", "those", "because", "really", "well",
]);

const EMPTY_ESSAY_RESULTS = `
  <p class="kicker">Local essay checks</p>
  <div class="result-empty">
    <div class="result-empty__mark" aria-hidden="true">
      <img src="/images/owls/owl-14.webp" width="56" height="56" alt="" />
    </div>
    <div>
      <h3>Your checks will show here.</h3>
      <p>Write or paste a draft, then press “Check my draft”.</p>
    </div>
  </div>`;

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function store(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The site still works if storage is blocked.
  }
}

function removeStored(key: string): void {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore blocked storage.
  }
}

function qs<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// Profile elements
const profileForm = qs<HTMLFormElement>("#profile-form");
const profileError = qs<HTMLParagraphElement>("#profile-error");
const profileReset = qs<HTMLButtonElement>("#profile-reset");
const profileSample = qs<HTMLButtonElement>("#profile-sample");
const resultEmpty = qs<HTMLDivElement>("#result-empty");
const resultBody = qs<HTMLDivElement>("#result-body");
const resultScoreNumber = qs<HTMLSpanElement>("#result-score-number");
const resultBand = qs<HTMLSpanElement>("#result-band");
const resultSummary = qs<HTMLParagraphElement>("#result-summary");
const resultBreakdown = qs<HTMLUListElement>("#result-breakdown");
const resultStrengths = qs<HTMLUListElement>("#result-strengths");
const resultNext = qs<HTMLOListElement>("#result-next");
const completenessPct = qs<HTMLElement>("#completeness-pct");
const completenessBar = qs<HTMLSpanElement>("#completeness-bar");
const completenessTrack = qs<HTMLDivElement>("#completeness-track");
const completenessNote = qs<HTMLParagraphElement>("#completeness-note");
const whatifBox = qs<HTMLDivElement>("#whatif-box");
const whatifSelect = qs<HTMLSelectElement>("#whatif-select");
const whatifResult = qs<HTMLParagraphElement>("#whatif-result");
const downloadReportButton = qs<HTMLButtonElement>("#download-report");

// University elements
const regionFilters = qs<HTMLDivElement>("#region-filters");
const uniSearch = qs<HTMLInputElement>("#uni-search");
const uniCount = qs<HTMLParagraphElement>("#uni-count");
const uniField = qs<HTMLSelectElement>("#uni-field");
const uniBudget = qs<HTMLSelectElement>("#uni-budget");
const uniBrowse = qs<HTMLDivElement>(".uni-browser");
const uniGrid = qs<HTMLDivElement>("#uni-grid");
const assessmentCard = qs<HTMLDivElement>("#assessment-card");
const listCount = qs<HTMLSpanElement>("#list-count");
const listMessage = qs<HTMLParagraphElement>("#list-message");
const listBalance = qs<HTMLUListElement>("#list-balance");
const myListItems = qs<HTMLUListElement>("#my-list-items");
const prefRegion = qs<HTMLSelectElement>("#pref-region");
const prefBudget = qs<HTMLSelectElement>("#pref-budget");
const matcherSuggestions = qs<HTMLDivElement>("#matcher-suggestions");
const compareWrap = qs<HTMLDivElement>("#compare-wrap");

// Planner elements
const planForm = qs<HTMLFormElement>("#plan-form");
const planDeadline = qs<HTMLInputElement>("#plan-deadline");
const planEmpty = qs<HTMLDivElement>("#plan-empty");
const planBody = qs<HTMLDivElement>("#plan-body");
const planTitle = qs<HTMLHeadingElement>("#plan-title");
const planCountdown = qs<HTMLParagraphElement>("#plan-countdown");
const planProgress = qs<HTMLParagraphElement>("#plan-progress");
const planTasks = qs<HTMLUListElement>("#plan-tasks");
const appTracker = qs<HTMLDivElement>("#app-tracker");

// Scholarship elements
const scholarshipRegion = qs<HTMLSelectElement>("#scholarship-region");
const scholarshipLevel = qs<HTMLSelectElement>("#scholarship-level");
const scholarshipCount = qs<HTMLParagraphElement>("#scholarship-count");
const scholarshipGrid = qs<HTMLDivElement>("#scholarship-grid");

// Essay elements
const essayForm = qs<HTMLFormElement>("#essay-form");
const essayType = qs<HTMLSelectElement>("#essay-type");
const essayPrompt = qs<HTMLInputElement>("#essay-prompt");
const essayDraft = qs<HTMLTextAreaElement>("#essay-draft");
const essayCount = qs<HTMLSpanElement>("#essay-count");
const essayResults = qs<HTMLDivElement>("#essay-results");
const essayClear = qs<HTMLButtonElement>("#essay-clear");

// Footer/stats
const clearDataButton = qs<HTMLButtonElement>("#clear-data");
const footerYear = qs<HTMLSpanElement>("#footer-year");
const statUnis = qs<HTMLParagraphElement>("#stat-unis");
const statScholarships = qs<HTMLParagraphElement>("#stat-scholarships");

let profileInput: ProfileInput | null = null;
let profileScore: number | null = null;
let activeRegion: "All" | Region = "All";
let activeField: "All" | FieldKey = "All";
let activeBudget: "All" | CostBand = "All";
let searchQuery = "";
let assessedId: string | null = null;
let compareIds: string[] = [];

const storedProfile = loadStored<unknown>(PROFILE_KEY, null);

function readList(): string[] {
  const value = loadStored<unknown>(LIST_KEY, []);
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === "string" && UNIVERSITIES.some((school) => school.id === id)))];
}
let selectedIds = readList();

function readPlan(): PlanState {
  const value = loadStored<Partial<PlanState> | null>(PLAN_KEY, null);
  if (!value || typeof value.deadline !== "string" || !Array.isArray(value.done)) {
    return { deadline: "", done: [] };
  }
  return {
    deadline: value.deadline,
    done: value.done.filter((id): id is string => typeof id === "string" && PLAN_TASKS.some((task) => task.id === id)),
  };
}
let planState = readPlan();

function readStatuses(): Record<string, string> {
  const value = loadStored<unknown>(STATUS_KEY, null);
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Record<string, string> = {};
  for (const [id, status] of Object.entries(value as Record<string, unknown>)) {
    if (UNIVERSITIES.some((school) => school.id === id) && typeof status === "string" && APPLY_STATUS_VALUES.includes(status)) {
      result[id] = status;
    }
  }
  return result;
}
let statuses = readStatuses();

function readPrefs(): PrefsState {
  const value = loadStored<Partial<PrefsState> | null>(PREFS_KEY, null);
  const region = value && typeof value.region === "string" && [...REGIONS].includes(value.region as "All" | Region)
    ? (value.region as "All" | Region)
    : "All";
  const budget = value && typeof value.budget === "string" && ["any", "low", "mid", "high"].includes(value.budget)
    ? (value.budget as "any" | CostBand)
    : "any";
  return { region, budget };
}
let prefs = readPrefs();

function readScholarships(): string[] {
  const value = loadStored<unknown>(SCHOLARSHIP_KEY, []);
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((id): id is string => typeof id === "string" && SCHOLARSHIPS.some((item) => item.id === id)))];
}
let savedScholarships = readScholarships();

function readEssay(): EssayState {
  const value = loadStored<Partial<EssayState> | null>(ESSAY_KEY, null);
  if (!value || typeof value !== "object") return { type: "personal", prompt: "", draft: "" };
  return {
    type: typeof value.type === "string" && ESSAY_TYPES.includes(value.type) ? value.type : "personal",
    prompt: typeof value.prompt === "string" ? value.prompt : "",
    draft: typeof value.draft === "string" ? value.draft : "",
  };
}
let essayState = readEssay();

// ---------- Profile ----------
function showProfileError(message: string): void {
  profileError.textContent = message;
  profileError.hidden = false;
}

function hideProfileError(): void {
  profileError.hidden = true;
  profileError.textContent = "";
}

function fieldValue(name: string): string {
  const control = profileForm.elements.namedItem(name);
  return control instanceof HTMLInputElement || control instanceof HTMLSelectElement ? control.value : "";
}

function fillProfileForm(input: ProfileInput): void {
  const values: Record<string, string> = {
    grades: String(input.grades),
    curriculum: input.curriculum,
    rank: input.rank,
    sat: input.sat === null ? "" : String(input.sat),
    english: input.english,
    field: input.field,
    activities: String(input.activities),
    leadership: String(input.leadership),
    awards: String(input.awards),
    experience: String(input.experience),
    subjectFit: String(input.subjectFit),
  };
  for (const [name, value] of Object.entries(values)) {
    const control = profileForm.elements.namedItem(name);
    if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) {
      control.value = value;
    }
  }
}

function readProfileForm(): ProfileInput | null {
  hideProfileError();
  const gradesRaw = fieldValue("grades").trim();
  const grades = Number(gradesRaw);
  if (gradesRaw === "" || !Number.isFinite(grades) || grades < 0 || grades > 100) {
    showProfileError("Enter a grade average from 0 to 100.");
    const gradesField = profileForm.elements.namedItem("grades");
    if (gradesField instanceof HTMLInputElement) gradesField.focus();
    return null;
  }

  const satRaw = fieldValue("sat").trim();
  let sat: number | null = null;
  if (satRaw !== "") {
    const parsedSat = Number(satRaw);
    if (!Number.isFinite(parsedSat) || parsedSat < 400 || parsedSat > 1600) {
      showProfileError("SAT score must be between 400 and 1600. Leave it empty if you have not taken it.");
      const satField = profileForm.elements.namedItem("sat");
      if (satField instanceof HTMLInputElement) satField.focus();
      return null;
    }
    sat = parsedSat;
  }

  return {
    grades,
    curriculum: fieldValue("curriculum") as CurriculumKey,
    rank: fieldValue("rank") as RankKey,
    sat,
    english: fieldValue("english") as EnglishKey,
    field: fieldValue("field") as ProfileField,
    activities: Number(fieldValue("activities")) || 0,
    leadership: Number(fieldValue("leadership")) || 0,
    awards: Number(fieldValue("awards")) || 0,
    experience: Number(fieldValue("experience")) || 0,
    subjectFit: Number(fieldValue("subjectFit")) || 0,
  };
}

function updateCompleteness(input: ProfileInput | null): void {
  if (!input) {
    completenessPct.textContent = "0%";
    completenessBar.style.width = "0%";
    completenessTrack.setAttribute("aria-valuenow", "0");
    completenessNote.textContent = "Fill the form to check your score.";
    return;
  }
  const completion = getCompleteness(input);
  completenessPct.textContent = `${completion.pct}%`;
  completenessBar.style.width = `${completion.pct}%`;
  completenessTrack.setAttribute("aria-valuenow", String(completion.pct));
  completenessNote.textContent = completion.missing.length
    ? `Still missing: ${completion.missing.join(", ")}.`
    : "All set. Your profile is complete.";
}

function renderResult(result: ReturnType<typeof scoreProfile>): void {
  resultEmpty.hidden = true;
  resultBody.hidden = false;
  resultScoreNumber.textContent = String(result.total);
  resultBand.textContent = result.band;
  resultBand.className = `fit fit--${result.bandKey}`;
  resultSummary.textContent = result.summary;

  resultBreakdown.innerHTML = result.breakdown
    .map(
      (area) => `
        <li class="breakdown__row">
          <div class="breakdown__head">
            <span>${area.label}</span>
            <strong>${area.value}/${area.max}</strong>
          </div>
          <progress max="${area.max}" value="${area.value}" aria-label="${area.label}"></progress>
          <p>${area.note}</p>
        </li>`,
    )
    .join("");

  resultStrengths.innerHTML = result.strengths.map((item) => `<li>${item}</li>`).join("");
  resultNext.innerHTML = result.nextSteps.map((item) => `<li>${item}</li>`).join("");
  whatifBox.hidden = false;
  whatifSelect.value = "none";
  whatifResult.textContent = "Pick one change to test a different path.";
}

function renderEmptyResult(): void {
  resultEmpty.hidden = false;
  resultBody.hidden = true;
  whatifBox.hidden = true;
  whatifResult.textContent = "";
}

function applyProfile(input: ProfileInput, persist: boolean): void {
  profileInput = input;
  const result = scoreProfile(input);
  profileScore = result.total;
  renderResult(result);
  updateCompleteness(input);
  if (persist) store(PROFILE_KEY, profileInput);
  renderUniversities();
  renderMyList();
  renderTracker();
}

function resetProfile(): void {
  profileInput = null;
  profileScore = null;
  profileForm.reset();
  hideProfileError();
  removeStored(PROFILE_KEY);
  renderEmptyResult();
  updateCompleteness(null);
  renderUniversities();
  renderMyList();
  renderTracker();
}

profileForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const input = readProfileForm();
  if (!input) return;
  applyProfile(input, true);
});

profileReset.addEventListener("click", resetProfile);

profileSample.addEventListener("click", () => {
  hideProfileError();
  fillProfileForm(SAMPLE_PROFILE);
  applyProfile(SAMPLE_PROFILE, true);
  if (window.matchMedia("(max-width: 980px)").matches) {
    qs<HTMLElement>("#profile-result").scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

whatifSelect.addEventListener("change", () => {
  if (!profileInput || profileScore === null) return;
  const key = whatifSelect.value as WhatIfKey;
  if (key === "none") {
    whatifResult.textContent = "Pick one change to test a different path.";
    return;
  }
  const next = applyWhatIf(profileInput, key);
  const nextResult = scoreProfile(next);
  const diff = nextResult.total - profileScore;
  whatifResult.innerHTML = `New Guide Score: <strong>${nextResult.total}/100</strong> (${diff >= 0 ? "+" : ""}${diff} points).`;
});

downloadReportButton.addEventListener("click", () => {
  if (!profileInput || profileScore === null) return;
  const result = scoreProfile(profileInput);
  const lines = [
    "ARTHIC — PROFILE REPORT",
    `Date: ${new Date().toLocaleDateString("en-GB")}`,
    "",
    `Guide Score: ${result.total}/100 (${result.band})`,
    `Field: ${profileInput.field}`,
    `Curriculum: ${profileInput.curriculum}`,
    "",
    "BREAKDOWN",
    ...result.breakdown.map((area) => `${area.label}: ${area.value}/${area.max} — ${area.note}`),
    "",
    "ALREADY STRONG",
    ...result.strengths.map((item) => `- ${item}`),
    "",
    "DO NEXT",
    ...result.nextSteps.map((item, index) => `${index + 1}. ${item}`),
    "",
    "This is a guide from your answers, not an official admissions score or a promise of admission.",
    "Always check official university requirements, deadlines and fees.",
  ];
  const blob = new Blob([lines.join("\n")], { type: "text/plain;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "arthic-profile-report.txt";
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
});

// ---------- Universities ----------
function renderFilters(): void {
  regionFilters.innerHTML = REGIONS.map(
    (region) => `
      <button
        class="filter-pill${region === activeRegion ? " is-active" : ""}"
        type="button"
        data-region="${region}"
        aria-pressed="${region === activeRegion}"
      >${region === "All" ? "All regions" : region}</button>`,
  ).join("");
}

function universityCard(school: University): string {
  const fit = getFit(profileScore, school.baseline);
  const added = selectedIds.includes(school.id);
  const assessed = assessedId === school.id;
  const fields = school.fields.map((field) => FIELD_SHORT[field]);
  const fieldText = fields.slice(0, 3).join(", ") + (fields.length > 3 ? " +" : "");
  return `
    <article class="uni-card">
      <div class="uni-card__top">
        <span class="chip">${school.region}</span>
        <span class="fit fit--${fit.key}" title="${escapeHtml(fit.text)}">${fit.label}</span>
      </div>
      <div>
        <h3>${escapeHtml(school.name)}</h3>
        <p class="uni-card__place">${escapeHtml(school.place)} · Guide line ${school.baseline}+</p>
      </div>
      <p class="uni-card__note">${escapeHtml(school.note)}</p>
      <p class="uni-card__meta">${escapeHtml(fieldText)}</p>
      <p class="uni-card__meta">Cost: ${COST_LABELS[school.cost]} · ${AID_LABELS[school.aid]} · ${TEST_POLICY_LABELS[school.testPolicy]}</p>
      <div class="uni-card__actions">
        <button class="btn btn--sm ${added ? "btn--added" : "btn--ghost"}" type="button" data-add="${school.id}" aria-pressed="${added}">
          ${added ? "Added ✓" : "Add to shortlist"}
        </button>
        <button class="btn btn--sm ${assessed ? "btn--dark" : "btn--soft"}" type="button" data-assess="${school.id}" aria-pressed="${assessed}">
          ${assessed ? "Hide assessment" : "Chance Me"}
        </button>
      </div>
    </article>`;
}

function renderUniversities(): void {
  const query = searchQuery.trim().toLowerCase();
  const schools = UNIVERSITIES.filter((school) => {
    const inRegion = activeRegion === "All" || school.region === activeRegion;
    const inField = activeField === "All" || school.fields.includes(activeField);
    const inBudget = activeBudget === "All" || school.cost === activeBudget;
    const fieldNames = school.fields.map((field) => FIELD_SHORT[field]).join(" ");
    const haystack = `${school.name} ${school.place} ${school.region} ${school.note} ${school.entryTest} ${fieldNames}`.toLowerCase();
    return inRegion && inField && inBudget && (query === "" || haystack.includes(query));
  });

  uniCount.textContent = `${schools.length} school${schools.length === 1 ? "" : "s"}`;
  uniGrid.innerHTML = schools.length
    ? schools.map(universityCard).join("")
    : `<p class="uni-empty">No schools match those filters. Try another region, field or search.</p>`;
  renderAssessment();
}

function renderAssessment(): void {
  const school = assessedId ? UNIVERSITIES.find((item) => item.id === assessedId) : undefined;
  if (!school) {
    assessmentCard.hidden = true;
    assessmentCard.innerHTML = "";
    return;
  }
  assessmentCard.hidden = false;
  if (!profileInput || profileScore === null) {
    assessmentCard.innerHTML = `
      <div class="assessment__head">
        <div>
          <p class="kicker">Chance Me</p>
          <h3 class="assessment__title">${escapeHtml(school.name)}</h3>
          <p class="assessment__sub">Complete your profile to see a full Chance Me assessment for this school.</p>
        </div>
        <button class="icon-btn" type="button" data-assess-close aria-label="Close assessment">×</button>
      </div>
      <a class="assessment__link" href="#check">Go to profile check →</a>`;
    return;
  }

  const assessment = assessUniversity(school, profileInput, profileScore);
  const gapText = assessment.gap === null ? "" : `<span>Gap ${assessment.gap >= 0 ? "+" : ""}${assessment.gap}</span>`;
  const reasons = assessment.reasons.map((item) => `<li>${escapeHtml(item)}</li>`).join("");
  const missing = assessment.missing.length
    ? assessment.missing.map((item) => `<li>${escapeHtml(item)}</li>`).join("")
    : "<li>No gaps flagged by these simple checks. Confirm every requirement on the official page.</li>";
  const advice = assessment.advice.map((item) => `<li>${escapeHtml(item)}</li>`).join("");

  assessmentCard.innerHTML = `
    <div class="assessment__head">
      <div>
        <p class="kicker">Chance Me</p>
        <h3 class="assessment__title">${escapeHtml(school.name)}</h3>
        <p class="assessment__sub">
          <span class="fit fit--${assessment.fit.key}">${assessment.fit.label}</span>
          <span>${escapeHtml(school.place)} · Guide line ${school.baseline}+</span>
          ${gapText}
        </p>
      </div>
      <button class="icon-btn" type="button" data-assess-close aria-label="Close assessment">×</button>
    </div>
    <div class="assessment__grid">
      <div class="assessment__col">
        <h4>Why it fits</h4>
        <ul>${reasons}</ul>
      </div>
      <div class="assessment__col assessment__col--missing">
        <h4>Missing or unclear</h4>
        <ul>${missing}</ul>
      </div>
      <div class="assessment__col assessment__col--advice">
        <h4>What to do next</h4>
        <ul>${advice}</ul>
      </div>
    </div>
    <p class="assessment__note">
      Labels are a guide from your score, not an admission chance. Fees, tests and deadlines change.
      <a class="assessment__link" href="${school.website}" target="_blank" rel="noopener noreferrer">Official site ↗</a>
    </p>`;
}

function toggleAdd(id: string | undefined): void {
  if (!id) return;
  if (selectedIds.includes(id)) {
    selectedIds = selectedIds.filter((value) => value !== id);
    compareIds = compareIds.filter((value) => value !== id);
  } else {
    selectedIds = [...selectedIds, id];
  }
  store(LIST_KEY, selectedIds);
  renderUniversities();
  renderMyList();
  renderTracker();
}

function renderCompare(): void {
  const schools = UNIVERSITIES.filter((school) => compareIds.includes(school.id));
  if (schools.length === 0) {
    compareWrap.hidden = true;
    compareWrap.innerHTML = "";
    return;
  }
  compareWrap.hidden = false;
  const head = `
    <div class="compare-head">
      <div>
        <h3>Compare shortlisted schools</h3>
        <p>Side by side for quick checks. Always confirm details on official pages.</p>
      </div>
      <button class="btn btn--soft btn--sm" type="button" data-compare-clear>Clear comparison</button>
    </div>`;
  if (schools.length === 1) {
    compareWrap.innerHTML = `<div class="compare-card">${head}<p class="privacy-note">Pick “Compare” on one more shortlisted school to see a side-by-side table.</p></div>`;
    return;
  }
  const rows: Array<[string, (school: University) => string]> = [
    ["Guide line", (school) => `${school.baseline}+`],
    ["Your fit", (school) => {
      const fit = getFit(profileScore, school.baseline);
      return `<span class="fit fit--${fit.key}">${fit.label}</span>`;
    }],
    ["Fields", (school) => school.fields.map((field) => FIELD_SHORT[field]).join(", ")],
    ["Cost band", (school) => COST_LABELS[school.cost]],
    ["Aid", (school) => AID_LABELS[school.aid]],
    ["Entry requirements", (school) => escapeHtml(school.entryTest)],
    ["Official site", (school) => `<a class="assessment__link" href="${school.website}" target="_blank" rel="noopener noreferrer">Visit site ↗</a>`],
  ];
  const table = `
    <div class="compare-scroll">
      <table class="compare-table">
        <thead>
          <tr><th scope="col">Factor</th>${schools.map((school) => `<th scope="col">${escapeHtml(school.name)}</th>`).join("")}</tr>
        </thead>
        <tbody>
          ${rows.map(([label, value]) => `<tr><th scope="row">${label}</th>${schools.map((school) => `<td>${value(school)}</td>`).join("")}</tr>`).join("")}
        </tbody>
      </table>
    </div>`;
  compareWrap.innerHTML = `<div class="compare-card">${head}${table}</div>`;
}

function renderMyList(): void {
  const selected = UNIVERSITIES.filter((school) => selectedIds.includes(school.id));
  const balance = getListBalance(selected, profileScore);
  listCount.textContent = String(selected.length);
  listMessage.textContent = balance.message;

  const chips = [
    { label: "Reach", count: balance.reach, key: "reach" },
    { label: "Target", count: balance.target, key: "target" },
    { label: "Likely", count: balance.likely, key: "likely" },
  ];
  listBalance.innerHTML =
    selected.length === 0 || profileScore === null
      ? ""
      : chips
          .map(
            (chip) => `
          <li class="balance__item">
            <span class="fit fit--${chip.key}">${chip.label}</span>
            <strong>${chip.count}</strong>
          </li>`,
          )
          .join("");

  if (selected.length === 0) {
    myListItems.innerHTML = "";
  } else {
    myListItems.innerHTML = selected
      .map((school) => {
        const fit = getFit(profileScore, school.baseline);
        const compareOn = compareIds.includes(school.id);
        return `
          <li class="my-list__item">
            <div class="my-list__item-main">
              <strong>${escapeHtml(school.name)}</strong>
              <span>${school.region} · <span class="fit-text fit-text--${fit.key}">${fit.label}</span></span>
            </div>
            <div class="my-list__item-actions">
              <button class="btn--compare${compareOn ? " is-active" : ""}" type="button" data-compare="${school.id}" aria-pressed="${compareOn}">
                ${compareOn ? "Comparing" : "Compare"}
              </button>
              <button class="icon-btn" type="button" data-remove="${school.id}" aria-label="Remove ${escapeHtml(school.name)} from shortlist">×</button>
            </div>
          </li>`;
      })
      .join("");
  }

  const suggestions = getSuggestions(profileInput, profileScore, selectedIds, prefs.region, prefs.budget);
  if (!profileInput || profileScore === null) {
    matcherSuggestions.innerHTML =
      '<p class="suggest-empty">Check your profile to get balanced suggestions for your field, region and budget.</p>';
  } else if (suggestions.length === 0) {
    matcherSuggestions.innerHTML =
      '<p class="suggest-empty">No new suggestions right now. Try another region or budget in the preferences.</p>';
  } else {
    matcherSuggestions.innerHTML = suggestions
      .map((school) => {
        const fit = getFit(profileScore, school.baseline);
        return `
          <div class="suggest-item">
            <div class="suggest-item__info">
              <strong>${escapeHtml(school.name)}</strong>
              <span>${school.region} · ${fit.label} · ${COST_LABELS[school.cost]} cost</span>
            </div>
            <button class="btn btn--sm btn--ghost" type="button" data-add="${school.id}">Add</button>
          </div>`;
      })
      .join("");
  }

  renderCompare();
  renderTracker();
}

regionFilters.addEventListener("click", (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>("[data-region]");
  if (!button) return;
  activeRegion = button.dataset.region as "All" | Region;
  renderFilters();
  renderUniversities();
});

uniSearch.addEventListener("input", () => {
  searchQuery = uniSearch.value;
  renderUniversities();
});

uniField.addEventListener("change", () => {
  activeField = uniField.value as "All" | FieldKey;
  renderUniversities();
});

uniBudget.addEventListener("change", () => {
  activeBudget = uniBudget.value as "All" | CostBand;
  renderUniversities();
});

uniBrowse.addEventListener("click", (event) => {
  const target = event.target as Element;
  const addButton = target.closest<HTMLButtonElement>("[data-add]");
  if (addButton) {
    toggleAdd(addButton.dataset.add);
    return;
  }
  const assessButton = target.closest<HTMLButtonElement>("[data-assess]");
  if (assessButton) {
    const id = assessButton.dataset.assess ?? null;
    assessedId = assessedId === id ? null : id;
    renderUniversities();
    if (assessedId && window.matchMedia("(max-width: 760px)").matches) {
      assessmentCard.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    return;
  }
  if (target.closest("[data-assess-close]")) {
    assessedId = null;
    renderUniversities();
  }
});

myListItems.addEventListener("click", (event) => {
  const target = event.target as Element;
  const removeButton = target.closest<HTMLButtonElement>("[data-remove]");
  if (removeButton) {
    const id = removeButton.dataset.remove;
    if (!id) return;
    selectedIds = selectedIds.filter((value) => value !== id);
    compareIds = compareIds.filter((value) => value !== id);
    store(LIST_KEY, selectedIds);
    renderUniversities();
    renderMyList();
    return;
  }
  const compareButton = target.closest<HTMLButtonElement>("[data-compare]");
  if (compareButton) {
    const id = compareButton.dataset.compare;
    if (!id) return;
    if (compareIds.includes(id)) {
      compareIds = compareIds.filter((value) => value !== id);
    } else {
      compareIds = [...compareIds, id].slice(-3);
    }
    renderMyList();
  }
});

matcherSuggestions.addEventListener("click", (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>("[data-add]");
  if (button) toggleAdd(button.dataset.add);
});

compareWrap.addEventListener("click", (event) => {
  if ((event.target as Element).closest("[data-compare-clear]")) {
    compareIds = [];
    renderMyList();
  }
});

prefRegion.addEventListener("change", () => {
  prefs = { ...prefs, region: prefRegion.value as "All" | Region };
  store(PREFS_KEY, prefs);
  renderMyList();
});

prefBudget.addEventListener("change", () => {
  prefs = { ...prefs, budget: prefBudget.value as "any" | CostBand };
  store(PREFS_KEY, prefs);
  renderMyList();
});

// ---------- Planner ----------
function dateFromInput(value: string): Date | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function formatDate(date: Date): string {
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function formatPlanDate(deadline: Date, weeksBefore: number): string {
  const date = new Date(deadline);
  date.setDate(date.getDate() - weeksBefore * 7);
  return formatDate(date);
}

function renderPlan(): void {
  const deadline = dateFromInput(planState.deadline);
  if (!deadline) {
    planEmpty.hidden = false;
    planBody.hidden = true;
    return;
  }

  planEmpty.hidden = true;
  planBody.hidden = false;
  planTitle.textContent = `Deadline: ${formatDate(deadline)}`;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysLeft = Math.round((deadline.getTime() - today.getTime()) / 86400000);
  if (daysLeft < 0) {
    planCountdown.textContent = "That deadline has passed. Add a new date to update the plan.";
  } else if (daysLeft === 0) {
    planCountdown.textContent = "Deadline is today.";
  } else if (daysLeft < 14) {
    planCountdown.textContent = `${daysLeft} day${daysLeft === 1 ? "" : "s"} left.`;
  } else {
    planCountdown.textContent = `${Math.floor(daysLeft / 7)} weeks left (${daysLeft} days).`;
  }
  planTasks.innerHTML = PLAN_TASKS.map((task) => {
    const done = planState.done.includes(task.id);
    return `
      <li class="plan-task${done ? " is-done" : ""}">
        <label class="plan-task__label">
          <input type="checkbox" data-task="${task.id}" ${done ? "checked" : ""} />
          <span class="plan-task__content">
            <span class="plan-task__when">${task.weeks} weeks before · ${formatPlanDate(deadline, task.weeks)}</span>
            <strong>${task.title}</strong>
            <span class="plan-task__detail">${task.detail}</span>
          </span>
        </label>
      </li>`;
  }).join("");
  updatePlanProgress();
}

function updatePlanProgress(): void {
  const completed = PLAN_TASKS.filter((task) => planState.done.includes(task.id)).length;
  planProgress.textContent = `${completed} of ${PLAN_TASKS.length} done`;
}

function renderTracker(): void {
  const selected = UNIVERSITIES.filter((school) => selectedIds.includes(school.id));
  if (selected.length === 0) {
    appTracker.innerHTML = '<p class="tracker-empty">Add schools to your shortlist, then track each application here.</p>';
    return;
  }
  appTracker.innerHTML = `<ul class="tracker-list">${selected
    .map((school) => {
      const status = statuses[school.id] ?? "not-started";
      const fit = getFit(profileScore, school.baseline);
      return `
        <li class="tracker-item">
          <div class="tracker-item__info">
            <strong>${escapeHtml(school.name)}</strong>
            <span>${school.region} · <span class="fit-text fit-text--${fit.key}">${fit.label}</span></span>
          </div>
          <select data-status="${school.id}" aria-label="Application status for ${escapeHtml(school.name)}">
            ${APPLY_STATUSES.map((option) => `<option value="${option.value}"${option.value === status ? " selected" : ""}>${option.label}</option>`).join("")}
          </select>
        </li>`;
    })
    .join("")}</ul>`;
}

planForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const deadline = planDeadline.value;
  if (!dateFromInput(deadline)) {
    planDeadline.focus();
    return;
  }
  const keepDone = planState.deadline === deadline ? planState.done : [];
  planState = { deadline, done: keepDone.filter((id) => PLAN_TASKS.some((task) => task.id === id)) };
  store(PLAN_KEY, planState);
  renderPlan();
});

planTasks.addEventListener("change", (event) => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || !input.dataset.task) return;
  const id = input.dataset.task;
  if (input.checked) {
    if (!planState.done.includes(id)) planState.done = [...planState.done, id];
  } else {
    planState.done = planState.done.filter((value) => value !== id);
  }
  store(PLAN_KEY, planState);
  input.closest(".plan-task")?.classList.toggle("is-done", input.checked);
  updatePlanProgress();
});

appTracker.addEventListener("change", (event) => {
  const select = event.target;
  if (!(select instanceof HTMLSelectElement) || !select.dataset.status) return;
  const id = select.dataset.status;
  statuses = { ...statuses, [id]: select.value };
  store(STATUS_KEY, statuses);
});

// ---------- Scholarships ----------
function renderScholarships(): void {
  const region = scholarshipRegion.value as "All" | ScholarshipRegion;
  const level = scholarshipLevel.value as "All" | ScholarshipLevel;
  const list = SCHOLARSHIPS.filter((item) => {
    const regionOk = region === "All" || item.region === region;
    const levelOk = level === "All" || (level === "both" ? item.level === "both" : item.level === level || item.level === "both");
    return regionOk && levelOk;
  });
  scholarshipCount.textContent = `${list.length} scholarship${list.length === 1 ? "" : "s"} · ${savedScholarships.length} saved`;
  if (list.length === 0) {
    scholarshipGrid.innerHTML = '<p class="scholarship-empty">No scholarships match those filters. Try another region or level.</p>';
    return;
  }
  scholarshipGrid.innerHTML = list
    .map((item) => {
      const saved = savedScholarships.includes(item.id);
      return `
        <article class="scholarship-card">
          <div class="scholarship-card__head">
            <span class="scholarship-card__provider">${escapeHtml(item.provider)}</span>
            <span class="fit">${item.region}</span>
          </div>
          <h3>${escapeHtml(item.name)}</h3>
          <span class="scholarship-card__level">${LEVEL_LABELS[item.level]}</span>
          <p class="scholarship-card__funding">${escapeHtml(item.funding)}</p>
          <p class="scholarship-card__eligible">${escapeHtml(item.eligible)}</p>
          <p class="scholarship-card__deadline">${escapeHtml(item.deadlineNote)}</p>
          <div class="scholarship-card__actions">
            <a class="scholarship-card__link" href="${item.link}" target="_blank" rel="noopener noreferrer">Official page ↗</a>
            <button class="btn btn--sm ${saved ? "btn--added" : "btn--ghost"}" type="button" data-save-scholarship="${item.id}" aria-pressed="${saved}">
              ${saved ? "Saved ✓" : "Save"}
            </button>
          </div>
        </article>`;
    })
    .join("");
}

scholarshipRegion.addEventListener("change", renderScholarships);
scholarshipLevel.addEventListener("change", renderScholarships);

scholarshipGrid.addEventListener("click", (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>("[data-save-scholarship]");
  if (!button) return;
  const id = button.dataset.saveScholarship;
  if (!id) return;
  if (savedScholarships.includes(id)) {
    savedScholarships = savedScholarships.filter((value) => value !== id);
  } else {
    savedScholarships = [...savedScholarships, id];
  }
  store(SCHOLARSHIP_KEY, savedScholarships);
  renderScholarships();
});

// ---------- Essay Studio ----------
function updateEssayCount(): void {
  const draft = essayDraft.value;
  const words = draft.trim() ? draft.trim().split(/\s+/).filter(Boolean).length : 0;
  essayCount.textContent = `${words} word${words === 1 ? "" : "s"} · ${draft.length} character${draft.length === 1 ? "" : "s"}`;
}

function saveEssay(): void {
  essayState = { type: essayType.value, prompt: essayPrompt.value, draft: essayDraft.value };
  store(ESSAY_KEY, essayState);
}

function renderEssayEmpty(): void {
  essayResults.innerHTML = EMPTY_ESSAY_RESULTS;
}

function renderEssayResults(draft: string): void {
  const trimmed = draft.trim();
  if (!trimmed) {
    renderEssayEmpty();
    return;
  }
  const words = trimmed.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const sentenceParts = trimmed.split(/[.!?]+/).map((part) => part.trim()).filter(Boolean);
  const sentenceCount = Math.max(sentenceParts.length, 1);
  const avgSentence = Math.round((wordCount / sentenceCount) * 10) / 10;
  const paragraphs = trimmed.split(/\n+/).map((part) => part.trim()).filter(Boolean).length;
  const lower = trimmed.toLowerCase();
  const checks: EssayCheck[] = [];

  const foundPhrases = GENERIC_PHRASES.filter((phrase) => lower.includes(phrase));
  if (foundPhrases.length) {
    checks.push({
      kind: "warn",
      title: `${foundPhrases.length} generic phrase${foundPhrases.length === 1 ? "" : "s"} found`,
      detail: `Try: ${foundPhrases.slice(0, 4).map((phrase) => `“${phrase}”`).join(", ")}${foundPhrases.length > 4 ? "…" : ""}. Replace each one with a specific moment, action or result.`,
    });
  } else {
    checks.push({
      kind: "ok",
      title: "No common clichés found",
      detail: "Your draft avoids our starter list of overused phrases. Still check for claims that any applicant could write.",
    });
  }

  const firstSentenceWords = (sentenceParts[0] ?? trimmed).split(/\s+/).filter(Boolean).length;
  if (firstSentenceWords > 32) {
    checks.push({
      kind: "warn",
      title: "Your opening sentence is long",
      detail: `It has about ${firstSentenceWords} words. Shorten it and start with one clear image or moment.`,
    });
  } else if (firstSentenceWords > 0) {
    checks.push({
      kind: "ok",
      title: "Opening length is easy to follow",
      detail: `The first sentence has about ${firstSentenceWords} words. Check that it makes the reader want the next line.`,
    });
  }

  if (wordCount > 180 && paragraphs < 3) {
    checks.push({
      kind: "warn",
      title: "The draft is one long block",
      detail: `It has ${paragraphs} paragraph${paragraphs === 1 ? "" : "s"}. Break it into at least three paragraphs so each idea has room.`,
    });
  } else if (paragraphs >= 3) {
    checks.push({
      kind: "ok",
      title: "Paragraph shape looks clear",
      detail: `${paragraphs} paragraphs found. Read each one aloud and check it has one main job.`,
    });
  }

  if (avgSentence > 26) {
    checks.push({
      kind: "warn",
      title: "Sentences are quite long",
      detail: `Your average sentence is about ${avgSentence} words. Split the longest ones into two short sentences.`,
    });
  } else {
    checks.push({
      kind: "ok",
      title: "Sentence length is comfortable",
      detail: `Your average sentence is about ${avgSentence} words. Mix short and medium sentences for rhythm.`,
    });
  }

  const tokens = lower.match(/[a-z][a-z'-]{3,}/g) ?? [];
  const counts = new Map<string, number>();
  for (const token of tokens) {
    if (STOP_WORDS.has(token)) continue;
    counts.set(token, (counts.get(token) ?? 0) + 1);
  }
  const repeated = [...counts.entries()].filter(([, count]) => count >= 4).sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (repeated.length) {
    checks.push({
      kind: "warn",
      title: "Some words repeat often",
      detail: repeated.map(([word, count]) => `“${word}” appears ${count} times`).join("; ") + ". Use a synonym or cut the extra use.",
    });
  }

  const detailMatches = trimmed.match(/\b\d+(?:[.,]\d+)?\b|[$€£%]/g) ?? [];
  if (detailMatches.length === 0) {
    checks.push({
      kind: "warn",
      title: "Add concrete detail",
      detail: "No numbers or amounts found. Add a real result, size, date or count so the reader can picture your work.",
    });
  } else {
    checks.push({
      kind: "ok",
      title: "Concrete details present",
      detail: `${detailMatches.length} number${detailMatches.length === 1 ? "" : "s"} or amount${detailMatches.length === 1 ? "" : "s"} found. Keep the ones that show real impact.`,
    });
  }

  const firstNameCount = (lower.match(/\b(i|my|me)\b/g) ?? []).length;
  if (wordCount > 80 && firstNameCount === 0) {
    checks.push({
      kind: "warn",
      title: "Your voice is hard to hear",
      detail: "No first-person words found. Use “I”, “my” and “me” to say what you did and what you learned.",
    });
  } else if (firstNameCount > 0) {
    checks.push({
      kind: "ok",
      title: "Your voice is on the page",
      detail: `You use first-person words ${firstNameCount} time${firstNameCount === 1 ? "" : "s"}. Check that your actions, not just your feelings, are clear.`,
    });
  }

  if (wordCount < 80) {
    checks.push({
      kind: "warn",
      title: "This draft is very short",
      detail: "Add one full scene with what you did, what happened and what it shows about you.",
    });
  }

  const limit = ESSAY_LIMITS[essayType.value] ?? 650;
  if (wordCount > limit) {
    checks.push({
      kind: "warn",
      title: "Over the usual word range",
      detail: `You have ${wordCount} words. Many essays of this type ask for about ${limit} words or fewer. Check the exact prompt limit.`,
    });
  }

  const warnings = checks.filter((check) => check.kind === "warn").length;
  const summary =
    warnings === 0
      ? "No major flags from these local checks. Read the draft aloud and ask a teacher or friend for feedback."
      : warnings <= 2
        ? "A few clear fixes will make this draft stronger. Start with the flagged items below."
        : "Several fixes are flagged. Start with the first items below, then check again.";

  essayResults.innerHTML = `
    <p class="kicker">Local essay checks</p>
    <p class="essay-summary">${summary}</p>
    <div class="essay-stats">
      <div class="essay-stat"><strong>${wordCount}</strong><span>words</span></div>
      <div class="essay-stat"><strong>${avgSentence}</strong><span>avg words / sentence</span></div>
      <div class="essay-stat"><strong>${paragraphs}</strong><span>paragraph${paragraphs === 1 ? "" : "s"}</span></div>
    </div>
    <ul class="essay-list">
      ${checks
        .map(
          (check) => `
        <li class="essay-item essay-item--${check.kind}">
          <strong>${escapeHtml(check.title)}</strong>
          <span>${escapeHtml(check.detail)}</span>
        </li>`,
        )
        .join("")}
    </ul>
    <p class="assessment__note">Local checks only. Arthic does not rewrite your essay or predict admission.</p>`;
}

essayDraft.addEventListener("input", () => {
  updateEssayCount();
  saveEssay();
});
essayPrompt.addEventListener("input", saveEssay);
essayType.addEventListener("change", saveEssay);

essayForm.addEventListener("submit", (event) => {
  event.preventDefault();
  saveEssay();
  renderEssayResults(essayDraft.value);
  if (window.matchMedia("(max-width: 980px)").matches && essayDraft.value.trim()) {
    essayResults.scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

essayClear.addEventListener("click", () => {
  essayType.value = "personal";
  essayPrompt.value = "";
  essayDraft.value = "";
  essayState = { type: "personal", prompt: "", draft: "" };
  removeStored(ESSAY_KEY);
  updateEssayCount();
  renderEssayEmpty();
  essayDraft.focus();
});

// ---------- Clear data ----------
clearDataButton.addEventListener("click", () => {
  if (!window.confirm("Clear your profile, shortlist, plan, statuses, essay draft and saved scholarships from this browser?")) return;
  for (const key of [PROFILE_KEY, LIST_KEY, PLAN_KEY, STATUS_KEY, PREFS_KEY, ESSAY_KEY, SCHOLARSHIP_KEY, ...LEGACY_KEYS]) {
    removeStored(key);
  }
  selectedIds = [];
  compareIds = [];
  assessedId = null;
  statuses = {};
  prefs = { region: "All", budget: "any" };
  savedScholarships = [];
  planState = { deadline: "", done: [] };
  planDeadline.value = "";
  planEmpty.hidden = false;
  planBody.hidden = true;
  prefRegion.value = "All";
  prefBudget.value = "any";
  essayType.value = "personal";
  essayPrompt.value = "";
  essayDraft.value = "";
  essayState = { type: "personal", prompt: "", draft: "" };
  updateEssayCount();
  renderEssayEmpty();
  resetProfile();
  renderPlan();
  renderTracker();
  renderScholarships();
});

// ---------- Nav highlight ----------
function initNavHighlight(): void {
  if (!("IntersectionObserver" in window)) return;
  const links = [...document.querySelectorAll<HTMLAnchorElement>(".site-nav a[data-nav]")];
  const setCurrent = (id: string) => {
    for (const link of links) link.classList.toggle("is-current", link.dataset.nav === id);
  };
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) setCurrent(entry.target.id);
      }
    },
    { rootMargin: "-35% 0px -55% 0px" },
  );
  for (const id of ["check", "unis", "plan", "scholarships", "essay"]) {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  }
}

function init(): void {
  footerYear.textContent = String(new Date().getFullYear());
  statUnis.textContent = String(UNIVERSITIES.length);
  statScholarships.textContent = String(SCHOLARSHIPS.length);
  for (const key of LEGACY_KEYS) removeStored(key);

  uniField.value = activeField;
  uniBudget.value = activeBudget;
  prefRegion.value = prefs.region;
  prefBudget.value = prefs.budget;
  planDeadline.value = planState.deadline;
  essayType.value = essayState.type;
  essayPrompt.value = essayState.prompt;
  essayDraft.value = essayState.draft;

  renderFilters();
  renderScholarships();
  renderPlan();
  updateEssayCount();
  if (essayState.draft.trim()) renderEssayResults(essayState.draft);
  else renderEssayEmpty();
  initNavHighlight();

  if (isValidProfile(storedProfile)) {
    fillProfileForm(storedProfile);
    applyProfile(storedProfile, false);
  } else {
    updateCompleteness(null);
    renderUniversities();
    renderMyList();
    renderTracker();
  }
}

init();
