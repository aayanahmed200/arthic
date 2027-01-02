import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "./styles.css";
import { setupSiteNav } from "./nav";
import {
  FIELD_LABELS,
  FIELD_SHORT,
  getProfileArchetype,
  getProfileDimensions,
  isValidProfile,
  scoreProfile,
  type CurriculumKey,
  type EnglishKey,
  type FieldKey,
  type ProfileDimension,
  type ProfileField,
  type ProfileInput,
  type ProfileResult,
  type RankKey,
} from "./profile";
import {
  AID_LABELS,
  assessUniversity,
  COST_LABELS,
  getFit,
  getListBalance,
  getSuggestions,
  logoFor,
  REGIONS,
  TEST_POLICY_LABELS,
  UNIVERSITIES,
  type CostBand,
  type FitInfo,
  type Region,
  type University,
} from "./universities";
import { LEVEL_LABELS, SCHOLARSHIPS, type ScholarshipLevel, type ScholarshipRegion } from "./scholarships";
import { configureUniProfileModal, initUniProfileModal } from "./uni-profile";
import {
  AuthError,
  clearSession,
  getSession,
  loadCloudData,
  saveCloudData,
  signIn,
  signInWithGoogle,
  signOut,
  signUp,
  type Session,
} from "./auth";

type AppTab = "overview" | "profile" | "chance" | "universities" | "planner" | "essay" | "costs" | "scholarships" | "settings";
type AuthMode = "login" | "signup";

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

interface EssayVersion {
  id: string;
  savedAt: string;
  type: string;
  prompt: string;
  draft: string;
  words: number;
}

interface EssayState {
  type: string;
  prompt: string;
  draft: string;
  history: EssayVersion[];
}

type ReaderLens = "academic" | "community" | "critical";

interface EssayCheck {
  kind: "warn" | "ok";
  lens: ReaderLens;
  title: string;
  detail: string;
}

interface SchoolApplication {
  deadline: string;
  checklist: string[];
  notes: string;
}

type ApplicationsState = Record<string, SchoolApplication>;

interface PrefsState {
  region: "All" | Region;
  budget: "any" | CostBand;
}

interface CostPlan {
  coa: number | null;
  aid: number | null;
  years: number;
}

type CostsState = Record<string, CostPlan>;

const APP_TABS: AppTab[] = ["overview", "profile", "chance", "universities", "planner", "essay", "costs", "scholarships", "settings"];
const TAB_PAGES = new Set<string>(APP_TABS);
const ESSAY_TYPE_VALUES = ["common", "personal", "supplemental", "sop", "scholarship"];
const APPLY_STATUSES = [
  { value: "not-started", label: "Not started" },
  { value: "in-progress", label: "In progress" },
  { value: "documents", label: "Documents" },
  { value: "ready", label: "Ready to submit" },
  { value: "submitted", label: "Submitted" },
  { value: "decision", label: "Decision received" },
];
const APPLY_STATUS_VALUES = APPLY_STATUSES.map((item) => item.value);
const ESSAY_LIMITS: Record<string, number> = { common: 650, personal: 650, supplemental: 250, sop: 800, scholarship: 500 };
const ESSAY_TYPE_LABELS: Record<string, string> = {
  common: "Common App essay",
  personal: "Personal statement",
  supplemental: "Supplemental essay",
  sop: "Statement of purpose",
  scholarship: "Scholarship essay",
};
const READER_LENSES: Array<{ key: ReaderLens; label: string; short: string; blurb: string }> = [
  { key: "academic", label: "Academic reader", short: "Academic", blurb: "Structure, sentence length, concrete detail, and word range." },
  { key: "community", label: "Community reader", short: "Community", blurb: "Voice, named people and places, and the change you show." },
  { key: "critical", label: "Critical reader", short: "Critical", blurb: "Clichés, opening hook, repetition, and spelling." },
];
const APP_REQUIREMENTS = [
  { id: "form", label: "Application form" },
  { id: "essay", label: "Essays and supplements" },
  { id: "recs", label: "Recommendation letters" },
  { id: "transcript", label: "Transcript and grades" },
  { id: "tests", label: "Tests and English requirement" },
  { id: "aid", label: "Scholarships or financial aid" },
  { id: "submit", label: "Final check before submit" },
];
const SCHOOL_NAME_STOP_WORDS = new Set([
  "University", "College", "Institute", "School", "National", "Technology", "Science", "Sciences", "Academy",
  "The", "And", "For", "Of",
]);

const PLAN_TASKS: PlanTask[] = [
  { id: "list", weeks: 12, title: "Build a balanced shortlist", detail: "Pick reach, target and likely schools." },
  { id: "recs", weeks: 10, title: "Ask for recommendation letters", detail: "Share your activity list with each teacher." },
  { id: "draft", weeks: 8, title: "Draft your personal statement", detail: "Tell one specific story. Then run a Final Read." },
  { id: "activities", weeks: 6, title: "Tighten your activities list", detail: "Say what you did, how long, and what changed." },
  { id: "tests", weeks: 4, title: "Finalise tests and documents", detail: "Check test scores, transcripts and official pages." },
  { id: "forms", weeks: 2, title: "Fill forms and supplements", detail: "Check names, dates, and every short answer." },
  { id: "submit", weeks: 1, title: "Final check and submit", detail: "Confirm fees, documents and answers. Submit early." },
];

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
];

const COMMON_TYPOS: Array<[RegExp, string]> = [
  [/\balot\b/i, "alot → a lot"],
  [/\bdefinately\b/i, "definately → definitely"],
  [/\brecieve\b/i, "recieve → receive"],
  [/\bseperate\b/i, "seperate → separate"],
  [/\boccured\b/i, "occured → occurred"],
  [/\buntill\b/i, "untill → until"],
];

const STOP_WORDS = new Set([
  "this", "that", "with", "have", "from", "they", "them", "their", "there", "were", "been", "being", "about", "would",
  "could", "should", "which", "when", "where", "what", "your", "yours", "into", "through", "because", "also", "more",
  "most", "some", "such", "than", "then", "very", "just", "like", "made", "make", "will", "want", "much", "many",
  "each", "even", "only", "over", "after", "before", "while", "other", "these", "those", "really", "well",
]);

// ---------- State ----------

let session: Session | null = null;
let profileInput: ProfileInput | null = null;
let shortlist: string[] = [];
let planState: PlanState = { deadline: "", done: [] };
let statuses: Record<string, string> = {};
let prefs: PrefsState = { region: "All", budget: "any" };
let essayState: EssayState = { type: "common", prompt: "", draft: "", history: [] };
let essayLens: ReaderLens = "academic";
let savedScholarships: string[] = [];
let applications: ApplicationsState = {};
let activeAppSchool: string | null = null;
let costs: CostsState = {};
let activeCostSchool: string | null = null;
let assessedId: string | null = null;
let authMode: AuthMode = "login";
let activeRegion: "All" | Region = "All";
let activeField: "All" | FieldKey = "All";
let activeCost: "All" | CostBand = "All";
let searchQuery = "";
let scholarshipRegion: "All" | ScholarshipRegion = "All";
let scholarshipLevel: "All" | ScholarshipLevel = "All";
let saveTimer: number | undefined;
let saving = false;
let pendingSave = false;
let sessionRefreshTimer: number | undefined;

// ---------- Helpers ----------

function byId<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error(`Missing element: #${id}`);
  return node as T;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function firstSentence(text: string): string {
  const index = text.indexOf(". ");
  return index === -1 ? text : text.slice(0, index + 1);
}

function greetingWord(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function daysUntil(dateStr: string): number | null {
  if (!dateStr) return null;
  const target = new Date(`${dateStr}T23:59:59`);
  if (Number.isNaN(target.getTime())) return null;
  return Math.ceil((target.getTime() - Date.now()) / 86_400_000);
}

function currentResult(): ProfileResult | null {
  return profileInput ? scoreProfile(profileInput) : null;
}

function fitLabel(fit: FitInfo): string {
  return fit.key === "unknown" ? "Profile first" : fit.label;
}

const moneyFormatter = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

function formatMoney(value: number): string {
  return moneyFormatter.format(Math.max(0, Math.round(value)));
}

function shortName(school: University): string {
  return school.name
    .replace(/^University of /, "")
    .replace(/ University$/, "")
    .replace("University College London", "UCL")
    .replace("Imperial College London", "Imperial")
    .replace("Queen Mary University of London", "Queen Mary")
    .replace("Technical University of Munich", "TUM")
    .replace("Arizona State University", "Arizona State");
}

// ---------- Profile UI ----------

function radarSvg(dims: ProfileDimension[]): string {
  const cx = 110;
  const cy = 104;
  const r = 64;
  const n = dims.length;
  const pointAt = (index: number, radius: number): [number, number] => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / n;
    return [cx + radius * Math.cos(angle), cy + radius * Math.sin(angle)];
  };
  const ring = (factor: number) =>
    dims
      .map((_, index) => {
        const [x, y] = pointAt(index, r * factor);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(" ");
  const axes = dims
    .map((_, index) => {
      const [x, y] = pointAt(index, r);
      return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="rgba(255,255,255,.14)" stroke-width=".7"/>`;
    })
    .join("");
  const grids = [1, 0.75, 0.5, 0.25]
    .map(
      (level) =>
        `<polygon points="${ring(level)}" fill="${level === 1 ? "rgba(255,255,255,.04)" : "none"}" stroke="rgba(255,255,255,.16)" stroke-width=".7"/>`,
    )
    .join("");
  const shape = dims
    .map((dim, index) => {
      const [x, y] = pointAt(index, Math.max(r * (dim.value / 100), 3));
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const dots = dims
    .map((dim, index) => {
      const [x, y] = pointAt(index, Math.max(r * (dim.value / 100), 3));
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="1.7" fill="#fff"/>`;
    })
    .join("");
  const labels = dims
    .map((dim, index) => {
      const [x, y] = pointAt(index, r + 18);
      return `<text x="${x.toFixed(1)}" y="${(y + 2.5).toFixed(1)}" text-anchor="middle">${escapeHtml(dim.label)}</text>`;
    })
    .join("");
  return `<svg class="radar" viewBox="0 0 220 200" role="img" aria-label="Profile dimensions radar">${axes}${grids}<polygon points="${shape}" fill="rgba(240,178,62,.26)" stroke="#f4c46f" stroke-width="1.6" stroke-linejoin="round"/>${dots}${labels}</svg>`;
}

function profileCardHTML(result: ProfileResult): string {
  const dims = getProfileDimensions(result);
  const archetype = getProfileArchetype(result);
  return `<div class="profile-card">
    <div class="profile-card__top">
      <span class="profile-card__kicker">My profile</span>
      <span class="profile-card__badge">Guide score ${result.total}/100</span>
    </div>
    <h3 class="profile-card__title">${escapeHtml(archetype.name)}</h3>
    <p class="profile-card__line">${escapeHtml(archetype.line)}</p>
    ${radarSvg(dims)}
    <div class="profile-card__bars">
      ${dims
        .map(
          (dim) => `<div class="pbar"><div class="pbar__row"><span>${escapeHtml(dim.label)}</span><strong>${dim.value}</strong></div><div class="pbar__track"><span style="width:${dim.value}%"></span></div></div>`,
        )
        .join("")}
    </div>
    <p class="profile-card__foot"><span>${escapeHtml(result.band)}</span><span>Guide only</span></p>
  </div>`;
}

function emptyProfileCardHTML(): string {
  return `<div class="profile-card profile-card--empty">
    <div class="profile-card__top"><span class="profile-card__kicker">My profile</span></div>
    <h3 class="profile-card__title">No profile yet</h3>
    <p class="profile-card__line">Add your grades, tests, and activities to see your archetype, radar, and score.</p>
    <button class="btn btn--light btn--sm" type="button" data-goto-page="profile">Complete profile</button>
  </div>`;
}

function improvementHTML(result: ProfileResult): string {
  const weakest = [...result.breakdown].sort((a, b) => a.value / a.max - b.value / b.max)[0];
  return `<h2>Biggest improvement</h2>
    <p class="improvement-card__label">${escapeHtml(weakest.label)} <span>· ${Math.round(weakest.value)}/${weakest.max}</span></p>
    <p class="muted small">${escapeHtml(result.nextSteps[0])}</p>`;
}

function setFieldValue(id: string, value: string): void {
  byId<HTMLInputElement | HTMLSelectElement>(id).value = value;
}

function resetProfileForm(): void {
  setFieldValue("p-grades", "");
  setFieldValue("p-curriculum", "");
  setFieldValue("p-rank", "unknown");
  setFieldValue("p-sat", "");
  setFieldValue("p-english", "none");
  setFieldValue("p-field", "undecided");
  setFieldValue("p-activities", "0");
  setFieldValue("p-leadership", "0");
  setFieldValue("p-awards", "0");
  setFieldValue("p-experience", "0");
  setFieldValue("p-subject", "0");
  byId("profile-error").hidden = true;
  byId("profile-saved").textContent = "";
}

function fillProfileForm(input: ProfileInput): void {
  setFieldValue("p-grades", String(input.grades));
  setFieldValue("p-curriculum", input.curriculum);
  setFieldValue("p-rank", input.rank);
  setFieldValue("p-sat", input.sat === null ? "" : String(input.sat));
  setFieldValue("p-english", input.english);
  setFieldValue("p-field", input.field);
  setFieldValue("p-activities", String(input.activities));
  setFieldValue("p-leadership", String(input.leadership));
  setFieldValue("p-awards", String(input.awards));
  setFieldValue("p-experience", String(input.experience));
  setFieldValue("p-subject", String(input.subjectFit));
  byId("profile-error").hidden = true;
}

function readProfileForm(): ProfileInput | null {
  const gradesRaw = byId<HTMLInputElement>("p-grades").value.trim();
  const satRaw = byId<HTMLInputElement>("p-sat").value.trim();
  const candidate: ProfileInput = {
    grades: gradesRaw === "" ? Number.NaN : Number(gradesRaw),
    curriculum: byId<HTMLSelectElement>("p-curriculum").value as CurriculumKey,
    rank: byId<HTMLSelectElement>("p-rank").value as RankKey,
    sat: satRaw === "" ? null : Number(satRaw),
    english: byId<HTMLSelectElement>("p-english").value as EnglishKey,
    field: byId<HTMLSelectElement>("p-field").value as ProfileField,
    activities: Number(byId<HTMLSelectElement>("p-activities").value),
    leadership: Number(byId<HTMLSelectElement>("p-leadership").value),
    awards: Number(byId<HTMLSelectElement>("p-awards").value),
    experience: Number(byId<HTMLSelectElement>("p-experience").value),
    subjectFit: Number(byId<HTMLSelectElement>("p-subject").value),
  };
  return isValidProfile(candidate) ? candidate : null;
}

function renderProfileSide(): void {
  const card = byId("profile-card");
  const next = byId("profile-next-card");
  const result = currentResult();
  if (!result) {
    card.innerHTML = emptyProfileCardHTML();
    next.innerHTML = `<h2>Biggest improvement</h2><p class="muted small">Save your profile to see your next best step.</p>`;
    return;
  }
  card.innerHTML = profileCardHTML(result);
  next.innerHTML = improvementHTML(result);
}

// ---------- Overview ----------

function suggestionCardHTML(school: University): string {
  const added = shortlist.includes(school.id);
  return `<article class="suggest-card">
    <div class="suggest-card__top">
      <img src="${logoFor(school.id)}" width="34" height="34" alt="" loading="lazy" />
      <div><strong>${escapeHtml(school.name)}</strong><span>${escapeHtml(school.place)}</span></div>
    </div>
    <div class="suggest-card__actions">
      <button class="btn btn--sm ${added ? "btn--added" : "btn--ghost"}" type="button" data-toggle-shortlist="${school.id}">${added ? "Added ✓" : "Add to shortlist"}</button>
      <button class="link-btn" type="button" data-chance="${school.id}">Chance Me</button>
    </div>
  </article>`;
}

interface OverviewDeadline {
  title: string;
  date: string;
  days: number;
  logo?: string;
}

function overviewDateLabel(dateStr: string): string {
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function overviewDaysLabel(days: number): string {
  if (days === 0) return "today";
  const count = Math.abs(days);
  const unit = `${count} day${count === 1 ? "" : "s"}`;
  return days > 0 ? `in ${unit}` : `${unit} overdue`;
}

function overviewAppProgress(schoolId: string): number {
  const app = applications[schoolId];
  const status = statuses[schoolId] ?? "not-started";
  const done = app ? APP_REQUIREMENTS.filter((item) => app.checklist.includes(item.id)).length : 0;
  const checklistPct = Math.round((done / APP_REQUIREMENTS.length) * 100);
  if (status === "submitted" || status === "decision") return 100;
  if (status === "ready") return Math.max(checklistPct, 80);
  if (status === "documents") return Math.max(checklistPct, 55);
  if (status === "in-progress") return Math.max(checklistPct, 25);
  return checklistPct;
}

function renderOverview(): void {
  const result = currentResult();
  const firstName = session?.user.name.trim().split(/\s+/)[0] || "there";
  byId("overview-eyebrow").textContent = `${greetingWord()},`;
  byId("overview-name").textContent = firstName;
  byId("overview-score").textContent = result ? String(result.total) : "—";
  byId("overview-shortlist").textContent = String(shortlist.length);

  const deadlineCandidates = [
    planState.deadline,
    ...shortlist.map((id) => applications[id]?.deadline ?? ""),
  ].filter((value) => value && daysUntil(value) !== null);
  deadlineCandidates.sort((a, b) => a.localeCompare(b));
  const nextDeadline = deadlineCandidates.find((value) => (daysUntil(value) ?? -1) >= 0) ?? deadlineCandidates[0] ?? "";
  const days = daysUntil(nextDeadline);
  byId("overview-deadline").textContent = days === null ? "—" : days < 0 ? "Passed" : `${days}d`;

  const primary = byId<HTMLButtonElement>("overview-primary");
  const primaryLabel = byId("overview-primary-label");
  if (!result) {
    primaryLabel.textContent = "Complete profile";
    primary.dataset.gotoPage = "profile";
  } else if (shortlist.length === 0) {
    primaryLabel.textContent = "Start an application";
    primary.dataset.gotoPage = "universities";
  } else {
    primaryLabel.textContent = "Resume application";
    primary.dataset.gotoPage = "planner";
  }

  const appRows = shortlist
    .map((id) => ({ id, school: UNIVERSITIES.find((item) => item.id === id) }))
    .filter((row): row is { id: string; school: University } => Boolean(row.school));
  byId("overview-applications").innerHTML = appRows.length
    ? appRows
        .slice(0, 6)
        .map(({ id, school }, index) => {
          const pct = overviewAppProgress(id);
          return `<article class="ov-app-card ov-app-card--${(index % 3) + 1}">
            <div class="ov-app-card__top"><span class="ov-app-card__badge"><img src="${logoFor(school.id)}" width="24" height="24" alt="" loading="lazy" /> Application</span></div>
            <div class="ov-app-card__body">
              <strong class="ov-app-card__title">${escapeHtml(school.name)}</strong>
              <div class="ov-app-card__progress"><span>Progress</span><span>${pct}%</span></div>
              <div class="ov-bar"><span style="width:${pct}%"></span></div>
              <button class="ov-pill" type="button" data-goto-page="planner">Open <span aria-hidden="true">›</span></button>
            </div>
          </article>`;
        })
        .join("")
    : `<article class="ov-app-card ov-app-card--1 ov-app-card--empty">
        <div class="ov-app-card__top"><span class="ov-app-card__badge"><img src="/images/logo-owl.webp?v=2" width="24" height="24" alt="" /> College applications</span></div>
        <div class="ov-app-card__body">
          <strong class="ov-app-card__title">Start your first application</strong>
          <div class="ov-app-card__progress"><span>Progress</span><span>0%</span></div>
          <div class="ov-bar"><span style="width:0%"></span></div>
          <button class="ov-pill" type="button" data-goto-page="universities">Open <span aria-hidden="true">›</span></button>
        </div>
      </article>`;

  const essayWords = essayState.draft.trim() ? essayState.draft.trim().split(/\s+/).filter(Boolean).length : 0;
  const essayLimit = ESSAY_LIMITS[essayState.type] ?? 650;
  const essayPct = Math.min(100, Math.round((essayWords / essayLimit) * 100));
  const essayTitle = essayState.type === "common" ? "Common App Essay" : ESSAY_TYPE_LABELS[essayState.type] ?? "Essay";
  const essayNote = essayWords
    ? `${essayWords} word${essayWords === 1 ? "" : "s"} · ${essayPct}% of ${essayLimit}`
    : "Not started yet";
  byId("overview-essays").innerHTML = `<button class="ov-essay-card" type="button" data-goto-page="essay">
    <span class="ov-ring" style="--pct:${essayPct}"><span>${essayPct}%</span></span>
    <span class="ov-essay-card__copy"><strong>${escapeHtml(essayTitle)}</strong><span>${escapeHtml(essayNote)}</span></span>
    <span class="ov-essay-card__chev" aria-hidden="true">›</span>
  </button>`;

  const deadlineTasks: OverviewDeadline[] = [];
  for (const row of appRows) {
    const date = applications[row.id]?.deadline ?? "";
    const taskDays = date ? daysUntil(date) : null;
    if (date && taskDays !== null) {
      deadlineTasks.push({ title: `${row.school.name} application`, date, days: taskDays, logo: logoFor(row.id) });
    }
  }
  if (planState.deadline && daysUntil(planState.deadline) !== null && !deadlineTasks.some((task) => task.date === planState.deadline)) {
    deadlineTasks.push({ title: "Application deadline", date: planState.deadline, days: daysUntil(planState.deadline) ?? 0 });
  }
  deadlineTasks.sort((a, b) => a.date.localeCompare(b.date));

  const plannerList = byId("overview-planner-list");
  plannerList.innerHTML = deadlineTasks.length
    ? deadlineTasks
        .slice(0, 5)
        .map((task) => {
          const icon = task.logo
            ? `<img src="${task.logo}" width="22" height="22" alt="" loading="lazy" />`
            : `<svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`;
          return `<button class="ov-task" type="button" data-goto-page="planner">
            <span class="ov-task__icon">${icon}</span>
            <span class="ov-task__copy"><strong>${escapeHtml(task.title)}</strong><span>${escapeHtml(overviewDateLabel(task.date))} · ${escapeHtml(overviewDaysLabel(task.days))}</span></span>
            <span class="ov-task__chev" aria-hidden="true">›</span>
          </button>`;
        })
        .join("")
    : `<div class="ov-planner__empty"><span class="ov-task__icon"><svg viewBox="0 0 24 24" width="19" height="19" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14.5" rx="2.5" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M12 13.5v3M10.5 15h3" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></span><div><strong>No deadlines planned yet</strong><span>Add a shortlist school or set your earliest deadline to build a plan.</span></div><button class="ov-pill" type="button" data-goto-page="planner">Open planner</button></div>`;

  const overdue = deadlineTasks.filter((task) => task.days < 0);
  const today = deadlineTasks.filter((task) => task.days === 0);
  byId("overview-overdue-count").textContent = `${overdue.length} to do`;
  byId("overview-overdue").innerHTML = overdue.length
    ? overdue
        .slice(0, 4)
        .map((task) => `<div class="ov-mini-row"><strong>${escapeHtml(task.title)}</strong><span>${escapeHtml(overviewDaysLabel(task.days))}</span></div>`)
        .join("")
    : `<span class="ov-planner__nothing">Nothing overdue</span>`;
  byId("overview-today").innerHTML = today.length
    ? today
        .slice(0, 4)
        .map((task) => `<div class="ov-mini-row"><strong>${escapeHtml(task.title)}</strong><span>${escapeHtml(overviewDateLabel(task.date))}</span></div>`)
        .join("")
    : `<span class="ov-planner__nothing">Nothing planned</span>`;
}

// ---------- Universities ----------

function uniCardHTML(school: University, score: number | null): string {
  const fit = getFit(score, school.baseline);
  const added = shortlist.includes(school.id);
  const tags = [...school.fields.slice(0, 2).map((field) => FIELD_SHORT[field]), `${COST_LABELS[school.cost]} cost`, AID_LABELS[school.aid]];
  return `<article class="uni-card" data-uni-profile="${school.id}" tabindex="0" role="button" aria-label="Open profile for ${escapeHtml(school.name)}">
    <div class="uni-card__top">
      <img class="school-logo" src="${logoFor(school.id)}" width="48" height="48" alt="" loading="lazy" />
      <div class="uni-card__meta"><h3>${escapeHtml(school.name)}</h3><p>${escapeHtml(school.place)}</p></div>
      <span class="fit-pill fit-pill--${fit.key}">${fitLabel(fit)}</span>
    </div>
    <div class="uni-card__tags">${tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join("")}</div>
    <div class="uni-card__actions">
      <button class="btn ${added ? "btn--added" : "btn--primary"}" type="button" data-toggle-shortlist="${school.id}">${added ? "Added ✓" : "Add"}</button>
      <button class="btn btn--ghost" type="button" data-chance="${school.id}">Chance Me</button>
      <span class="uni-card__hint">Profile →</span>
    </div>
  </article>`;
}

function updateRegionFilterState(): void {
  for (const button of document.querySelectorAll<HTMLElement>("[data-region-filter]")) {
    button.classList.toggle("is-active", button.dataset.regionFilter === activeRegion);
  }
}

function prepareAppLists(): void {
  byId("region-filters").innerHTML = REGIONS.map(
    (region) => `<button type="button" class="pill ${region === activeRegion ? "is-active" : ""}" data-region-filter="${region}">${region}</button>`,
  ).join("");

  const fieldSelect = byId<HTMLSelectElement>("uni-field");
  fieldSelect.innerHTML =
    `<option value="All">All fields</option>` +
    (Object.keys(FIELD_SHORT) as FieldKey[]).map((key) => `<option value="${key}">${escapeHtml(FIELD_SHORT[key])}</option>`).join("");
  fieldSelect.value = activeField;
  const costSelect = byId<HTMLSelectElement>("uni-cost");
  costSelect.innerHTML =
    `<option value="All">All costs</option>` +
    (["low", "mid", "high"] as CostBand[]).map((band) => `<option value="${band}">${escapeHtml(COST_LABELS[band])} cost</option>`).join("");
  costSelect.value = activeCost;
  byId<HTMLInputElement>("uni-search").value = searchQuery;

  const chanceSelect = byId<HTMLSelectElement>("chance-uni");
  chanceSelect.innerHTML =
    `<option value="">Choose a university</option>` +
    [...UNIVERSITIES]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((school) => `<option value="${school.id}">${escapeHtml(school.name)}</option>`)
      .join("");

  const regionSelect = byId<HTMLSelectElement>("scholarship-region");
  regionSelect.innerHTML =
    `<option value="All">All regions</option>` +
    (["Pakistan", "UK", "US", "Europe"] as ScholarshipRegion[]).map((region) => `<option value="${region}">${region}</option>`).join("");
  regionSelect.value = scholarshipRegion;

  const levelSelect = byId<HTMLSelectElement>("scholarship-level");
  levelSelect.innerHTML =
    `<option value="All">All levels</option>` +
    (["undergrad", "postgrad", "both"] as ScholarshipLevel[])
      .map((level) => `<option value="${level}">${escapeHtml(LEVEL_LABELS[level])}</option>`)
      .join("");
  levelSelect.value = scholarshipLevel;

  const costSchool = byId<HTMLSelectElement>("cost-school");
  costSchool.innerHTML =
    `<option value="">Choose a university</option>` +
    [...UNIVERSITIES]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((school) => `<option value="${school.id}">${escapeHtml(school.name)}</option>`)
      .join("");
}

function renderShortlistSide(result: ProfileResult | null): void {
  const score = result?.total ?? null;
  byId("list-count").textContent = String(shortlist.length);
  const selected = shortlist
    .map((id) => UNIVERSITIES.find((school) => school.id === id))
    .filter((school): school is University => Boolean(school));
  const balance = getListBalance(selected, score);

  const balanceRows: Array<[string, string, number]> = [
    ["reach", "Reach", balance.reach],
    ["target", "Target", balance.target],
    ["likely", "Likely", balance.likely],
  ];
  byId("list-balance").innerHTML =
    balanceRows
      .map(
        ([key, label, count]) =>
          `<li><span><i class="balance-dot balance-dot--${key}"></i>${label}</span><strong>${count}</strong></li>`,
      )
      .join("") + (balance.unknown ? `<li><span><i class="balance-dot balance-dot--target"></i>Profile first</span><strong>${balance.unknown}</strong></li>` : "");
  byId("list-message").textContent = balance.message;
  byId("my-list-items").innerHTML = selected
    .map(
      (school) =>
        `<li><img src="${logoFor(school.id)}" width="28" height="28" alt="" loading="lazy" /><strong>${escapeHtml(school.name)}</strong><button class="remove-btn" type="button" data-toggle-shortlist="${school.id}" aria-label="Remove ${escapeHtml(school.name)} from shortlist">×</button></li>`,
    )
    .join("");

  const compare = byId("compare-wrap");
  if (selected.length >= 2) {
    const columns = selected.slice(0, 3);
    compare.innerHTML = `<h3>Compare</h3>
      <table class="compare-table">
        <thead><tr><th></th>${columns
          .map(
            (school) =>
              `<td><span class="compare-name"><img src="${logoFor(school.id)}" width="18" height="18" alt="" />${escapeHtml(shortName(school))}</span></td>`,
          )
          .join("")}</tr></thead>
        <tbody>
          <tr><th>Fit</th>${columns.map((school) => `<td>${fitLabel(getFit(score, school.baseline))}</td>`).join("")}</tr>
          <tr><th>Cost</th>${columns.map((school) => `<td>${COST_LABELS[school.cost]}</td>`).join("")}</tr>
          <tr><th>Aid</th>${columns.map((school) => `<td>${AID_LABELS[school.aid]}</td>`).join("")}</tr>
          <tr><th>Tests</th>${columns.map((school) => `<td>${escapeHtml(TEST_POLICY_LABELS[school.testPolicy])}</td>`).join("")}</tr>
        </tbody>
      </table>`;
  } else if (selected.length === 1) {
    compare.innerHTML = `<h3>Compare</h3><p class="muted small">Add one more school to compare up to three side by side.</p>`;
  } else {
    compare.innerHTML = "";
  }

  const suggestNote = byId("suggest-note");
  const suggestEl = byId("matcher-suggestions");
  if (!profileInput || score === null) {
    suggestNote.textContent = "Complete your profile to unlock suggestions.";
    suggestEl.innerHTML = `<button class="btn btn--sm btn--ghost" type="button" data-goto-page="profile">Complete profile</button>`;
  } else {
    const suggestions = getSuggestions(profileInput, score, shortlist, activeRegion, "any");
    suggestNote.textContent = "Picks that fit your profile and filters.";
    suggestEl.innerHTML = suggestions.length
      ? suggestions.map((school) => suggestionCardHTML(school)).join("")
      : `<p class="muted small">No more picks for these filters.</p>`;
  }
}

function renderUniversities(): void {
  const result = currentResult();
  const score = result?.total ?? null;
  const fieldSelect = byId<HTMLSelectElement>("uni-field");
  if (!fieldSelect.options.length) prepareAppLists();
  fieldSelect.value = activeField;
  const query = searchQuery.trim().toLowerCase();
  const filtered = UNIVERSITIES.filter(
    (school) =>
      (activeRegion === "All" || school.region === activeRegion) &&
      (activeField === "All" || school.fields.includes(activeField)) &&
      (activeCost === "All" || school.cost === activeCost) &&
      (!query || `${school.name} ${school.place} ${school.region}`.toLowerCase().includes(query)),
  );
  byId("uni-count").textContent = `${filtered.length} of ${UNIVERSITIES.length}`;
  byId("uni-grid").innerHTML = filtered.length
    ? filtered.map((school) => uniCardHTML(school, score)).join("")
    : `<div class="empty-mini">No universities match these filters.</div>`;
  renderShortlistSide(result);
}

function setRegion(value: string): void {
  if (!REGIONS.includes(value as "All" | Region)) return;
  activeRegion = value as "All" | Region;
  prefs.region = activeRegion;
  updateRegionFilterState();
  scheduleSave();
  renderUniversities();
}

// ---------- Chance Me ----------

function stackItemHTML(name: string, label: string, value: number): string {
  const radius = 18;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, value));
  const dash = (clamped / 100) * circumference;
  return `<div class="stack-item">
    <div><strong>${escapeHtml(name)}</strong><span>${escapeHtml(label)}</span></div>
    <span class="ring">
      <svg viewBox="0 0 44 44" aria-hidden="true">
        <circle class="ring__track" cx="22" cy="22" r="${radius}" />
        <circle class="ring__value" cx="22" cy="22" r="${radius}" stroke-dasharray="${dash.toFixed(1)} ${circumference.toFixed(1)}" />
      </svg>
      <span class="ring__text">${clamped}</span>
    </span>
  </div>`;
}

function renderChancePicks(): void {
  const wrap = byId("chance-shortlist");
  const selected = shortlist
    .map((id) => UNIVERSITIES.find((school) => school.id === id))
    .filter((school): school is University => Boolean(school));
  if (!selected.length) {
    wrap.hidden = true;
    wrap.innerHTML = "";
    return;
  }
  wrap.hidden = false;
  wrap.innerHTML = `<span class="chance-picks__label">Your shortlist</span>${selected
    .map(
      (school) =>
        `<button class="chance-pick${school.id === assessedId ? " is-active" : ""}" type="button" data-chance="${school.id}" aria-pressed="${school.id === assessedId}"><img src="${logoFor(school.id)}" width="22" height="22" alt="" /><span>${escapeHtml(shortName(school))}</span></button>`,
    )
    .join("")}`;
}

function renderChance(): void {
  const select = byId<HTMLSelectElement>("chance-uni");
  if (!select.options.length) prepareAppLists();
  select.value = assessedId && UNIVERSITIES.some((school) => school.id === assessedId) ? assessedId : "";
  renderChancePicks();

  const content = byId("chance-content");
  const side = byId("chance-profile-card");
  const result = currentResult();

  if (!result || !profileInput) {
    side.innerHTML = emptyProfileCardHTML();
    content.innerHTML = `<div class="card chance-empty"><h2>Complete your profile first.</h2><p>Chance Me uses your grades, tests, activities, and goals to review each university.</p><button class="btn btn--primary" type="button" data-goto-page="profile">Complete profile</button></div>`;
    return;
  }
  side.innerHTML = profileCardHTML(result);

  const school = assessedId ? UNIVERSITIES.find((item) => item.id === assessedId) ?? null : null;
  if (!school) {
    content.innerHTML = `<div class="card chance-empty"><h2>Pick a university to review.</h2><p>Choose a school above, or open one from Universities and press Chance Me.</p><button class="btn btn--primary" type="button" data-goto-page="universities">Browse universities</button></div>`;
    return;
  }

  const assessment = assessUniversity(school, profileInput, result.total);
  const added = shortlist.includes(school.id);
  const dims = getProfileDimensions(result);
  const majorScore = dims.find((dim) => dim.key === "fit")?.value ?? 0;
  const academicScore = dims.find((dim) => dim.key === "academic")?.value ?? 0;
  const activitiesScore = Math.round(
    ((dims.find((dim) => dim.key === "activities")?.value ?? 0) + (dims.find((dim) => dim.key === "leadership")?.value ?? 0)) / 2,
  );
  const reasons = assessment.reasons.slice(0, 3);
  const gaps = [...assessment.missing];
  if (assessment.fit.key === "reach" && typeof assessment.gap === "number" && assessment.gap < -2) {
    gaps.unshift(`Guide score is ${Math.abs(assessment.gap)} points below this school's guide line.`);
  } else if (!gaps.length && assessment.fit.key === "target") {
    gaps.push("You are close to this guide line. Strengthen your weakest area to move further ahead.");
  }
  const missing = gaps.slice(0, 3);

  content.innerHTML = `
    <div class="card chance-card">
      <div class="school-head">
        <img class="school-logo school-logo--lg" src="${logoFor(school.id)}" width="54" height="54" alt="" />
        <div><h2>${escapeHtml(school.name)}</h2><p>${escapeHtml(school.place)} · Guide line ${school.baseline}+</p></div>
        <span class="fit-pill fit-pill--${assessment.fit.key}">${fitLabel(assessment.fit)}</span>
      </div>
      <p class="chance-read">${escapeHtml(assessment.fit.text)}</p>
      <div class="chance-check-grid">
        <div>
          <p class="check-heading">What stands out</p>
          <ul class="check-list">${reasons
            .map((reason) => `<li><span class="check-icon check-icon--ok">✓</span><span>${escapeHtml(reason)}</span></li>`)
            .join("")}</ul>
        </div>
        <div>
          <p class="check-heading">What to improve</p>
          <ul class="check-list">${
            missing.length
              ? missing
                  .map((gap) => `<li><span class="check-icon check-icon--miss">×</span><span>${escapeHtml(gap)}</span></li>`)
                  .join("")
              : `<li><span class="check-icon check-icon--ok">✓</span><span>No major gaps found for this school.</span></li>`
          }</ul>
        </div>
      </div>
    </div>
    <div class="card improvement-card">${improvementHTML(result)}</div>
    <div class="card stack-card">
      <h2>How you stack up</h2>
      <div class="stack-grid">
        ${stackItemHTML(FIELD_LABELS[profileInput.field], "Intended major", majorScore)}
        ${stackItemHTML("Academics", "Grades, rank, curriculum", academicScore)}
        ${stackItemHTML("Activities", "Leadership and impact", activitiesScore)}
      </div>
    </div>
    <div class="chance-actions">
      <button class="btn ${added ? "btn--added" : "btn--primary"}" type="button" data-toggle-shortlist="${school.id}">${added ? "On your shortlist ✓" : "Add to shortlist"}</button>
      <button class="btn btn--soft" type="button" data-cost-open="${school.id}">Estimate cost</button>
      <a class="btn btn--ghost" href="${escapeHtml(school.website)}" target="_blank" rel="noopener noreferrer">Official site ↗</a>
      <button class="btn btn--ghost" type="button" data-goto-page="profile">Update profile</button>
      <span class="muted">A guide for planning, not an admission probability.</span>
    </div>`;
}

// ---------- Planner ----------

function renderTracker(): void {
  const tracker = byId("app-tracker");
  const selected = shortlist
    .map((id) => UNIVERSITIES.find((school) => school.id === id))
    .filter((school): school is University => Boolean(school));
  if (!selected.length) {
    tracker.innerHTML = `<div class="tracker-empty"><p class="muted small">No schools yet. Add a few from Universities to track each application.</p><button class="btn btn--sm btn--ghost" type="button" data-goto-page="universities">Add universities</button></div>`;
    return;
  }
  tracker.innerHTML = selected
    .map((school) => {
      const current = statuses[school.id] && APPLY_STATUS_VALUES.includes(statuses[school.id]) ? statuses[school.id] : "not-started";
      return `<div class="tracker-row">
        <img src="${logoFor(school.id)}" width="32" height="32" alt="" loading="lazy" />
        <strong>${escapeHtml(school.name)}</strong>
        <select class="status-select" data-status-school="${school.id}" aria-label="Application status for ${escapeHtml(school.name)}">
          ${APPLY_STATUSES.map((status) => `<option value="${status.value}" ${status.value === current ? "selected" : ""}>${status.label}</option>`).join("")}
        </select>
      </div>`;
    })
    .join("");
}

function getApplication(id: string): SchoolApplication {
  return applications[id] ?? { deadline: "", checklist: [], notes: "" };
}

function updateApplication(id: string, patch: Partial<SchoolApplication>, save = true): void {
  const next = { ...getApplication(id), ...patch };
  if (!next.deadline && next.checklist.length === 0 && !next.notes.trim()) {
    delete applications[id];
  } else {
    applications = { ...applications, [id]: next };
  }
  if (save) scheduleSave();
}

function deadlineHint(dateValue: string): string {
  if (!dateValue) return "No deadline set";
  const days = daysUntil(dateValue);
  if (days === null) return "No deadline set";
  if (days < 0) return `Passed ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago`;
  if (days === 0) return "Due today";
  return `${days} day${days === 1 ? "" : "s"} left`;
}

function renderApplicationWorkspace(): void {
  const list = byId("workspace-list");
  const detail = byId("workspace-detail");
  const selected = shortlist
    .map((id) => UNIVERSITIES.find((school) => school.id === id))
    .filter((school): school is University => Boolean(school));
  byId("workspace-count").textContent = String(selected.length);

  if (!selected.length) {
    activeAppSchool = null;
    list.innerHTML = `<div class="tracker-empty"><p class="muted small">Add schools from Universities to build a checklist and deadline for each one.</p><button class="btn btn--sm btn--ghost" type="button" data-goto-page="universities">Add universities</button></div>`;
    detail.innerHTML = `<div class="workspace-empty"><img class="state-art state-art--md" src="/images/mascot-plan.webp?v=2" width="140" height="140" alt="" loading="lazy" /><h2>Your school checklists live here.</h2><p>Shortlist schools to track a deadline, documents, and notes for every application.</p><button class="btn btn--sm btn--primary" type="button" data-goto-page="universities">Explore universities</button></div>`;
    return;
  }

  if (!activeAppSchool || !selected.some((school) => school.id === activeAppSchool)) activeAppSchool = selected[0].id;

  list.innerHTML = selected
    .map((school) => {
      const app = getApplication(school.id);
      const done = APP_REQUIREMENTS.filter((item) => app.checklist.includes(item.id)).length;
      const pct = Math.round((done / APP_REQUIREMENTS.length) * 100);
      const status = statuses[school.id] && APPLY_STATUS_VALUES.includes(statuses[school.id]) ? statuses[school.id] : "not-started";
      const statusLabel = APPLY_STATUSES.find((item) => item.value === status)?.label ?? "Not started";
      const active = school.id === activeAppSchool;
      return `<button class="workspace-item${active ? " is-active" : ""}" type="button" data-app-open="${school.id}" aria-pressed="${active}">
        <img src="${logoFor(school.id)}" width="34" height="34" alt="" loading="lazy" />
        <span class="workspace-item__main">
          <strong>${escapeHtml(school.name)}</strong>
          <span>${escapeHtml(deadlineHint(app.deadline))} · ${done}/${APP_REQUIREMENTS.length} tasks</span>
          <span class="workspace-progress"><i style="width: ${pct}%"></i></span>
        </span>
        <span class="status-pill" data-status="${status}">${escapeHtml(statusLabel)}</span>
      </button>`;
    })
    .join("");

  const school = selected.find((item) => item.id === activeAppSchool) ?? selected[0];
  activeAppSchool = school.id;
  const app = getApplication(school.id);
  const done = APP_REQUIREMENTS.filter((item) => app.checklist.includes(item.id)).length;
  const pct = Math.round((done / APP_REQUIREMENTS.length) * 100);
  const status = statuses[school.id] && APPLY_STATUS_VALUES.includes(statuses[school.id]) ? statuses[school.id] : "not-started";

  detail.innerHTML = `<div class="workspace-detail__head">
      <div class="school-head">
        <img class="school-logo school-logo--lg" src="${logoFor(school.id)}" width="48" height="48" alt="" />
        <div><h2>${escapeHtml(school.name)}</h2><p>${escapeHtml(school.place)} · <a href="${escapeHtml(school.website)}" target="_blank" rel="noopener noreferrer">Official site ↗</a></p></div>
      </div>
      <label class="field workspace-status"><span>Status</span>
        <select data-status-school="${school.id}" aria-label="Application status for ${escapeHtml(school.name)}">
          ${APPLY_STATUSES.map((item) => `<option value="${item.value}" ${item.value === status ? "selected" : ""}>${item.label}</option>`).join("")}
        </select>
      </label>
    </div>
    <div class="workspace-detail__grid">
      <div class="workspace-block">
        <div class="workspace-block__head"><h3>Deadline</h3><span class="muted small">${escapeHtml(deadlineHint(app.deadline))}</span></div>
        <label class="sr-only" for="app-deadline">Deadline for ${escapeHtml(school.name)}</label>
        <input id="app-deadline" type="date" value="${escapeHtml(app.deadline)}" data-app-deadline="${school.id}" />
        <p class="muted small">Use the deadline on the school's official page. Earlier deadlines can go into the deadline plan above.</p>
      </div>
      <div class="workspace-block">
        <div class="workspace-block__head"><h3>Checklist</h3><span class="muted small">${done}/${APP_REQUIREMENTS.length} done</span></div>
        <span class="workspace-progress workspace-progress--lg"><i style="width: ${pct}%"></i></span>
        <ul class="app-checklist">
          ${APP_REQUIREMENTS.map((item) => {
            const checked = app.checklist.includes(item.id);
            return `<li><label><input type="checkbox" data-app-check="${item.id}" ${checked ? "checked" : ""} /><span>${escapeHtml(item.label)}</span></label></li>`;
          }).join("")}
        </ul>
      </div>
    </div>
    <div class="workspace-notes">
      <label for="app-notes">Notes</label>
      <textarea id="app-notes" data-app-notes="${school.id}" rows="3" maxlength="4000" placeholder="Portal login steps, fee amounts, document reminders, or questions for the admissions office.">${escapeHtml(app.notes)}</textarea>
    </div>
    <div class="workspace-detail__foot">
      <button class="btn btn--sm btn--soft" type="button" data-chance="${school.id}">Chance Me</button>
      <button class="btn btn--sm btn--soft" type="button" data-cost-open="${school.id}">Estimate cost</button>
      <span class="muted small">A planning checklist, not the school's official list. Confirm requirements on the official page.</span>
    </div>`;
}

function renderPlanner(): void {
  const deadlineInput = byId<HTMLInputElement>("plan-deadline");
  deadlineInput.value = planState.deadline;
  const hasDeadline = Boolean(planState.deadline);
  byId("plan-empty").hidden = hasDeadline;
  byId("plan-body").hidden = !hasDeadline;

  if (hasDeadline) {
    const deadlineDate = new Date(`${planState.deadline}T12:00:00`);
    if (!Number.isNaN(deadlineDate.getTime())) {
      byId("plan-title").textContent = `Earliest deadline · ${deadlineDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
    }
    const days = daysUntil(planState.deadline);
    byId("plan-countdown").textContent =
      days === null ? "" : days < 0 ? "Deadline passed. Update it to plan the next round." : `${days} day${days === 1 ? "" : "s"} left · ${PLAN_TASKS.length} steps`;
    byId("plan-progress").textContent = `${planState.done.length}/${PLAN_TASKS.length} done`;
    byId("plan-tasks").innerHTML = PLAN_TASKS.map((task) => {
      const date = new Date(`${planState.deadline}T12:00:00`);
      if (!Number.isNaN(date.getTime())) date.setDate(date.getDate() - task.weeks * 7);
      const dateLabel = Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
      const done = planState.done.includes(task.id);
      return `<li class="${done ? "is-done" : ""}">
        <input type="checkbox" data-plan-task="${task.id}" ${done ? "checked" : ""} aria-label="Mark ${escapeHtml(task.title)} as done" />
        <div><strong>${escapeHtml(task.title)}</strong><p>${escapeHtml(task.detail)}</p></div>
        <span class="task-date">${dateLabel}</span>
      </li>`;
    }).join("");
  }
  renderTracker();
  renderApplicationWorkspace();
}

// ---------- Scholarships ----------

function renderScholarships(): void {
  const regionSelect = byId<HTMLSelectElement>("scholarship-region");
  const levelSelect = byId<HTMLSelectElement>("scholarship-level");
  if (!regionSelect.options.length) prepareAppLists();
  regionSelect.value = scholarshipRegion;
  levelSelect.value = scholarshipLevel;
  const list = SCHOLARSHIPS.filter(
    (item) =>
      (scholarshipRegion === "All" || item.region === scholarshipRegion) &&
      (scholarshipLevel === "All" || item.level === scholarshipLevel),
  );
  byId("scholarship-count").textContent = `${list.length} of ${SCHOLARSHIPS.length}`;
  byId("scholarship-grid").innerHTML = list.length
    ? list
        .map((item) => {
          const saved = savedScholarships.includes(item.id);
          return `<article class="scholar-card">
            <div class="scholar-card__tags"><span class="tag tag--region">${escapeHtml(item.region)}</span><span class="tag">${escapeHtml(LEVEL_LABELS[item.level])}</span></div>
            <h3>${escapeHtml(item.name)}</h3>
            <p class="scholar-card__provider">${escapeHtml(item.provider)}</p>
            <p class="scholar-card__funding">${escapeHtml(firstSentence(item.funding))}</p>
            <p class="scholar-card__deadline">${escapeHtml(firstSentence(item.deadlineNote))}</p>
            <div class="scholar-card__actions">
              <a href="${escapeHtml(item.link)}" target="_blank" rel="noopener noreferrer">Official page ↗</a>
              <button type="button" class="btn ${saved ? "btn--added" : "btn--ghost"}" data-save-scholarship="${item.id}" aria-pressed="${saved}">${saved ? "Saved ✓" : "Save"}</button>
            </div>
          </article>`;
        })
        .join("")
    : `<div class="empty-mini">No scholarships match these filters.</div>`;
}

// ---------- Essay Final Read ----------

function updateEssayCount(): void {
  const draft = byId<HTMLTextAreaElement>("essay-draft").value;
  const words = draft.trim() ? draft.trim().split(/\s+/).filter(Boolean).length : 0;
  byId("essay-count").textContent = `${words} word${words === 1 ? "" : "s"} · ${draft.length} character${draft.length === 1 ? "" : "s"}`;
}

function syncEssayFromForm(): void {
  essayState = {
    ...essayState,
    type: byId<HTMLSelectElement>("essay-type").value,
    prompt: byId<HTMLInputElement>("essay-prompt").value,
    draft: byId<HTMLTextAreaElement>("essay-draft").value,
  };
}

function saveEssayVersion(): void {
  const draft = byId<HTMLTextAreaElement>("essay-draft").value;
  const prompt = byId<HTMLInputElement>("essay-prompt").value;
  const type = byId<HTMLSelectElement>("essay-type").value;
  const trimmed = draft.trim();
  if (!trimmed) return;
  const latest = essayState.history[0];
  if (latest && latest.draft === trimmed && latest.type === type && latest.prompt === prompt) return;
  const version: EssayVersion = {
    id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    savedAt: new Date().toISOString(),
    type,
    prompt,
    draft,
    words: trimmed.split(/\s+/).filter(Boolean).length,
  };
  essayState = { ...essayState, type, prompt, draft, history: [version, ...essayState.history].slice(0, 8) };
}

function renderEssayHistory(): void {
  const wrap = byId("essay-history");
  byId("essay-history-count").textContent = String(essayState.history.length);
  if (!essayState.history.length) {
    wrap.innerHTML = `<p class="muted small">No versions yet. Paste a draft and press “Get a final read” to save your first version.</p>`;
    return;
  }
  wrap.innerHTML = essayState.history
    .map((version, index) => {
      const saved = new Date(version.savedAt);
      const when = Number.isNaN(saved.getTime())
        ? "Saved draft"
        : saved.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
      const snippet = version.draft.replace(/\s+/g, " ").trim();
      const label = index === 0 ? "Latest version" : `Version ${essayState.history.length - index}`;
      return `<div class="history-row">
        <div class="history-row__meta">
          <strong>${escapeHtml(label)}</strong>
          <span>${escapeHtml(when)} · ${version.words} words · ${escapeHtml(ESSAY_TYPE_LABELS[version.type] ?? "Essay")}</span>
        </div>
        <p class="history-row__snippet">${escapeHtml(snippet.slice(0, 160))}${snippet.length > 160 ? "…" : ""}</p>
        <button class="btn btn--sm btn--ghost" type="button" data-essay-restore="${version.id}">Restore</button>
      </div>`;
    })
    .join("");
}

function restoreEssayVersion(id: string): void {
  const version = essayState.history.find((item) => item.id === id);
  if (!version) return;
  essayState = { ...essayState, type: version.type, prompt: version.prompt, draft: version.draft };
  setFieldValue("essay-type", version.type);
  setFieldValue("essay-prompt", version.prompt);
  setFieldValue("essay-draft", version.draft);
  updateEssayCount();
  renderEssayResults(version.draft);
  scheduleSave();
  byId<HTMLTextAreaElement>("essay-draft").focus();
}

function findSchoolMentions(text: string): Array<{ school: University; keyword: string }> {
  const lower = text.toLowerCase();
  const mentions: Array<{ school: University; keyword: string }> = [];
  for (const id of shortlist) {
    const school = UNIVERSITIES.find((item) => item.id === id);
    if (!school) continue;
    const acronym = shortName(school);
    if (acronym.length >= 2 && acronym.length <= 6 && /^[A-Z0-9-]+$/.test(acronym) && new RegExp(`\\b${acronym.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(text)) {
      mentions.push({ school, keyword: acronym });
      continue;
    }
    const keywords = school.name
      .split(/\s+/)
      .map((word) => word.replace(/[^A-Za-z]/g, ""))
      .filter((word) => word.length >= 4 && !SCHOOL_NAME_STOP_WORDS.has(word));
    const hit = keywords.find((word) => new RegExp(`\\b${word}\\b`, "i").test(lower));
    if (hit) mentions.push({ school, keyword: hit });
  }
  return mentions;
}

function renderEssayEmpty(): void {
  byId("essay-results").innerHTML = `<p class="eyebrow">Final Read</p>
    <div class="essay-empty">
      <img class="state-art state-art--md" src="/images/mascot-essay.webp?v=2" width="140" height="140" alt="" loading="lazy" />
      <h3>Your final read will show here.</h3>
      <p class="muted small">Paste a draft and press “Get a final read”. Read it through three lenses: Academic, Community, and Critical. Each read checks school mentions and saves a version.</p>
    </div>`;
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
      lens: "critical",
      title: `${foundPhrases.length} generic phrase${foundPhrases.length === 1 ? "" : "s"} found`,
      detail: `Replace ${foundPhrases.slice(0, 3).map((phrase) => `“${phrase}”`).join(", ")}${foundPhrases.length > 3 ? "…" : ""} with a specific moment or result.`,
    });
  } else {
    checks.push({ kind: "ok", lens: "critical", title: "No common clichés found", detail: "Your draft avoids our starter list of overused phrases." });
  }

  const firstSentenceWords = (sentenceParts[0] ?? trimmed).split(/\s+/).filter(Boolean).length;
  if (firstSentenceWords > 32) {
    checks.push({
      kind: "warn",
      lens: "critical",
      title: "Your opening sentence is long",
      detail: `It has about ${firstSentenceWords} words. Shorten it and start with one clear image or moment.`,
    });
  } else if (firstSentenceWords > 0) {
    checks.push({ kind: "ok", lens: "critical", title: "Opening length is easy to follow", detail: `The first sentence has about ${firstSentenceWords} words.` });
  }

  if (wordCount > 180 && paragraphs < 3) {
    checks.push({
      kind: "warn",
      lens: "academic",
      title: "The draft is one long block",
      detail: `It has ${paragraphs} paragraph${paragraphs === 1 ? "" : "s"}. Break it into at least three so each idea has room.`,
    });
  } else if (paragraphs >= 3) {
    checks.push({ kind: "ok", lens: "academic", title: "Paragraph shape looks clear", detail: `${paragraphs} paragraphs found.` });
  }

  if (avgSentence > 26) {
    checks.push({
      kind: "warn",
      lens: "academic",
      title: "Sentences are quite long",
      detail: `Your average sentence is about ${avgSentence} words. Split the longest ones in two.`,
    });
  } else {
    checks.push({ kind: "ok", lens: "academic", title: "Sentence length is comfortable", detail: `Your average sentence is about ${avgSentence} words.` });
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
      lens: "critical",
      title: "Some words repeat often",
      detail: repeated.map(([word, count]) => `“${word}” appears ${count} times`).join("; ") + ".",
    });
  }

  const detailMatches = trimmed.match(/\b\d+(?:[.,]\d+)?\b|[$€£%]/g) ?? [];
  if (detailMatches.length === 0) {
    checks.push({
      kind: "warn",
      lens: "academic",
      title: "Add concrete detail",
      detail: "No numbers or amounts found. Add a real result, size, date, or count.",
    });
  } else {
    checks.push({
      kind: "ok",
      lens: "academic",
      title: "Concrete details present",
      detail: `${detailMatches.length} number${detailMatches.length === 1 ? "" : "s"} or amount${detailMatches.length === 1 ? "" : "s"} found.`,
    });
  }

  const typoMatches = COMMON_TYPOS.filter(([pattern]) => pattern.test(lower)).map(([, label]) => label);
  if (typoMatches.length) {
    checks.push({ kind: "warn", lens: "critical", title: "Spelling to check", detail: `Check: ${typoMatches.join(", ")}.` });
  }

  const firstNameCount = (lower.match(/\b(i|my|me)\b/g) ?? []).length;
  if (wordCount > 80) {
    if (firstNameCount === 0) {
      checks.push({
        kind: "warn",
        lens: "community",
        title: "Your voice is hard to hear",
        detail: "No first-person words found. Use “I”, “my”, and “me” to say what you did.",
      });
    } else {
      checks.push({
        kind: "ok",
        lens: "community",
        title: "First-person voice present",
        detail: `Found ${firstNameCount} first-person word${firstNameCount === 1 ? "" : "s"}. Make sure they show what you chose or changed.`,
      });
    }
  }

  const nameStop = new Set([
    "The", "This", "That", "They", "There", "Then", "When", "What", "While", "After", "Before", "Because", "Also",
    "Every", "Some", "Most", "Many", "Each", "From", "With", "Your", "Their", "Our", "And", "But", "For", "Not",
    "One", "Two", "Three", "Finally", "First", "Second", "Last", "However", "Growing", "Learning", "Working",
    "Building", "Making", "During", "Through", "Although", "Since", "Using", "Being", "Having", "My", "His", "Her",
    "Ever", "Once", "Today", "Now", "Still", "Even", "Only", "Just", "Both", "When", "Where", "Who", "Why", "How",
  ]);
  const properNames = [
    ...new Set((trimmed.match(/\b[A-Z][a-z]{2,}\b/g) ?? []).filter((word) => !nameStop.has(word))),
  ].slice(0, 5);
  if (properNames.length) {
    checks.push({
      kind: "ok",
      lens: "community",
      title: "Named people, places, or groups found",
      detail: `Found: ${properNames.join(", ")}. Specific names make a story easier to picture.`,
    });
  } else {
    checks.push({
      kind: "warn",
      lens: "community",
      title: "Add a real name or place",
      detail: "No specific names found. Name a person, club, place, or group so the reader can picture the scene.",
    });
  }

  const actionMatch = trimmed.match(
    /\b(built|led|raised|won|organized|created|started|taught|improved|grew|published|designed|volunteered|collected|trained|launched|founded|helped|changed|increased|reduced|mentored|coordinated)\b/i,
  );
  if (actionMatch) {
    checks.push({
      kind: "ok",
      lens: "community",
      title: "Shows action or change",
      detail: `Found the action word “${actionMatch[0].toLowerCase()}”. Make sure the result or change is clear too.`,
    });
  } else {
    checks.push({
      kind: "warn",
      lens: "community",
      title: "Show what you did or changed",
      detail: "No clear action word found. Say what you built, led, or changed, and what happened next.",
    });
  }

  if (wordCount < 80) {
    checks.push({
      kind: "warn",
      lens: "academic",
      title: "This draft is very short",
      detail: "Add one full scene: what you did, what happened, and what it shows.",
    });
  }

  const limit = ESSAY_LIMITS[essayTypeValue()] ?? 650;
  if (wordCount > limit) {
    checks.push({
      kind: "warn",
      lens: "academic",
      title: "Over the usual word range",
      detail: `You have ${wordCount} words. Many essays of this type ask for about ${limit} or fewer.`,
    });
  }

  const mentions = findSchoolMentions(trimmed);
  const essayType = essayTypeValue();
  const mentionNames = mentions.map((item) => shortName(item.school)).join(", ");
  const mentionNote = mentions.length
    ? essayType === "supplemental" || essayType === "sop" || essayType === "scholarship"
      ? `This draft mentions ${mentionNames}. Check that the mention fits this prompt and school.`
      : `This draft mentions ${mentionNames}. ${ESSAY_TYPE_LABELS[essayType] ?? "This essay"} often goes to more than one school, so make sure naming one school is intended.`
    : shortlist.length
      ? "No shortlisted school names found."
      : "Shortlist schools to check for accidental school names.";

  const activeLens = READER_LENSES.find((lens) => lens.key === essayLens) ?? READER_LENSES[0];
  const lensChecks = checks.filter((check) => check.lens === activeLens.key);
  const lensWarnings = lensChecks.filter((check) => check.kind === "warn").length;
  const summary =
    lensWarnings === 0
      ? `The ${activeLens.short.toLowerCase()} reader found no flags. Read it aloud and ask a teacher or friend for feedback.`
      : lensWarnings <= 2
        ? `The ${activeLens.short.toLowerCase()} reader flagged ${lensWarnings} item${lensWarnings === 1 ? "" : "s"} to strengthen.`
        : `The ${activeLens.short.toLowerCase()} reader flagged ${lensWarnings} items. Start with the top ones, then run another read.`;

  const tabs = READER_LENSES.map((lens) => {
    const lensWarnCount = checks.filter((check) => check.lens === lens.key && check.kind === "warn").length;
    return `<button class="reader-tab${lens.key === activeLens.key ? " is-active" : ""}" type="button" role="tab" aria-selected="${lens.key === activeLens.key}" data-reader-lens="${lens.key}">${lens.short}${lensWarnCount ? `<span class="reader-tab__count">${lensWarnCount}</span>` : ""}</button>`;
  }).join("");

  byId("essay-results").innerHTML = `<p class="eyebrow">Final Read</p>
    <p class="essay-summary">${escapeHtml(summary)}</p>
    <div class="essay-stats">
      <div class="essay-stat"><strong>${wordCount}</strong><span>words</span></div>
      <div class="essay-stat"><strong>${avgSentence}</strong><span>avg words / sentence</span></div>
      <div class="essay-stat"><strong>${paragraphs}</strong><span>paragraph${paragraphs === 1 ? "" : "s"}</span></div>
    </div>
    <div class="school-mentions${mentions.length ? " has-mention" : ""}">
      <strong>School mention check</strong>
      <span>${escapeHtml(mentionNote)}</span>
    </div>
    <div class="reader-tabs" role="tablist" aria-label="Reader lens">${tabs}</div>
    <p class="reader-blurb">${escapeHtml(activeLens.blurb)}</p>
    <ul class="essay-list">
      ${lensChecks
        .map(
          (check) =>
            `<li class="essay-item essay-item--${check.kind}"><span class="essay-item__dot">${check.kind === "warn" ? "!" : "✓"}</span><div><strong>${escapeHtml(check.title)}</strong><span>${escapeHtml(check.detail)}</span></div></li>`,
        )
        .join("")}
    </ul>
    <p class="essay-note">Rule-based checks only. Arthic does not rewrite your essay or predict admission.</p>`;
}

function essayTypeValue(): string {
  return byId<HTMLSelectElement>("essay-type").value;
}

// ---------- Cost planner ----------

function readCostAmount(id: string): number | null {
  const raw = byId<HTMLInputElement>(id).value.trim();
  if (raw === "") return null;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

function costYears(): number {
  const raw = byId<HTMLInputElement>("cost-years").value.trim();
  if (raw === "") return 4;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return 4;
  return Math.min(7, Math.max(1, Math.round(parsed)));
}

function renderCostPreview(): void {
  const preview = byId("cost-preview");
  const meta = byId("cost-meta");
  const school = activeCostSchool ? UNIVERSITIES.find((item) => item.id === activeCostSchool) ?? null : null;

  if (!school) {
    meta.textContent = "Pick a university to see its cost band and start a plan.";
    preview.innerHTML = `<div class="cost-empty"><img class="state-art state-art--md" src="/images/mascot-costs.webp?v=2" width="140" height="140" alt="" loading="lazy" /><span class="cost-preview__eyebrow">Your cost plan</span><h2>Start with a university</h2><p>Choose a school, then enter its yearly cost of attendance and the aid you expect. Arthic shows your net price and multi-year total.</p></div>`;
    return;
  }

  const bandNote = `${COST_LABELS[school.cost]} cost band · ${AID_LABELS[school.aid]}`;
  meta.textContent = `${bandNote} · Check the school's official page for current costs and aid rules.`;
  const coa = readCostAmount("cost-coa");
  const aid = readCostAmount("cost-aid") ?? 0;
  const years = costYears();
  const schoolHead = `<div class="cost-school"><img src="${logoFor(school.id)}" alt="" width="44" height="44" /><div><strong>${escapeHtml(school.name)}</strong><span>${escapeHtml(school.place)}</span></div></div>`;

  if (coa === null) {
    preview.innerHTML = `<span class="cost-preview__eyebrow">Your cost plan</span>${schoolHead}<div class="cost-empty cost-empty--compact"><h2>Add cost of attendance</h2><p>Enter the school's yearly cost of attendance to see your net price. ${escapeHtml(bandNote)}.</p></div>`;
    return;
  }

  const net = Math.max(0, coa - aid);
  const total = net * years;
  const aidTotal = aid * years;
  const aidShare = coa > 0 ? Math.min(100, (aid / coa) * 100) : 0;
  const netShare = coa > 0 ? Math.max(0, 100 - aidShare) : 0;
  const yearLabel = years === 1 ? "year" : "years";

  preview.innerHTML = `<span class="cost-preview__eyebrow">Your cost plan</span>${schoolHead}
    <div class="cost-preview__price">
      <span>Net price per year</span>
      <strong>${formatMoney(net)}</strong>
      <em>${years}-${yearLabel} net total: ${formatMoney(total)}</em>
    </div>
    <div class="cost-breakdown">
      <div class="cost-line"><span>Cost of attendance</span><strong>${formatMoney(coa)}</strong></div>
      <div class="cost-line"><span>Grants and scholarships</span><strong>− ${formatMoney(aid)}</strong></div>
      <div class="cost-line"><span>Aid over ${years} ${yearLabel}</span><strong>${formatMoney(aidTotal)}</strong></div>
      <div class="cost-line cost-line--total"><span>Total net for ${years} ${yearLabel}</span><strong>${formatMoney(total)}</strong></div>
    </div>
    <div class="cost-bar"><span class="cost-bar__aid" style="width: ${aidShare.toFixed(1)}%"></span><span class="cost-bar__net" style="width: ${netShare.toFixed(1)}%"></span></div>
    <div class="cost-legend"><span><i class="cost-legend__aid"></i>Aid ${Math.round(aidShare)}%</span><span><i class="cost-legend__net"></i>Net ${Math.round(netShare)}%</span></div>
    <p class="cost-disclaimer">Illustrative estimate based on the numbers you entered. Confirm current costs and aid rules on the school's official page.</p>`;
}

function renderCostSaved(): void {
  const container = byId("cost-saved");
  const entries = Object.entries(costs)
    .map(([id, plan]) => ({ school: UNIVERSITIES.find((item) => item.id === id), plan }))
    .filter((entry): entry is { school: University; plan: CostPlan } => Boolean(entry.school))
    .sort((a, b) => a.school.name.localeCompare(b.school.name));

  if (entries.length === 0) {
    container.innerHTML = `<p class="muted small">No saved cost plans yet. Pick a university above and enter its costs to keep a plan here.</p>`;
    return;
  }

  container.innerHTML = entries
    .map(({ school, plan }) => {
      const net = plan.coa !== null ? Math.max(0, plan.coa - (plan.aid ?? 0)) : null;
      const subtitle =
        net !== null
          ? `${formatMoney(net)} net / year · ${formatMoney(net * plan.years)} over ${plan.years} yr`
          : `Aid ${formatMoney(plan.aid ?? 0)} / year`;
      return `<div class="cost-row">
        <img src="${logoFor(school.id)}" alt="" width="34" height="34" />
        <div class="cost-row__name"><strong>${escapeHtml(school.name)}</strong><span>${escapeHtml(subtitle)}</span></div>
        <div class="cost-row__amount"><strong>${net !== null ? `${formatMoney(net)}/yr` : "—"}</strong><span>${net !== null ? `${plan.years} years` : "Add cost"}</span></div>
        <div class="cost-row__actions">
          <button class="btn btn--ghost" type="button" data-cost-open="${school.id}">Open</button>
          <button class="btn btn--ghost" type="button" data-cost-remove="${school.id}">Remove</button>
        </div>
      </div>`;
    })
    .join("");
}

function renderCostPage(fillForm = true): void {
  const select = byId<HTMLSelectElement>("cost-school");
  if (!activeCostSchool && shortlist.length > 0) activeCostSchool = shortlist[0];
  if (activeCostSchool && !UNIVERSITIES.some((school) => school.id === activeCostSchool)) activeCostSchool = null;
  select.value = activeCostSchool ?? "";

  if (fillForm) {
    const plan = activeCostSchool ? costs[activeCostSchool] : undefined;
    byId<HTMLInputElement>("cost-coa").value = plan && plan.coa !== null ? String(plan.coa) : "";
    byId<HTMLInputElement>("cost-aid").value = plan && plan.aid !== null ? String(plan.aid) : "";
    byId<HTMLInputElement>("cost-years").value = String(plan?.years ?? 4);
    const error = byId("cost-error");
    error.hidden = true;
    error.textContent = "";
  }
  renderCostPreview();
  renderCostSaved();
}

function saveCostFromForm(): void {
  if (!activeCostSchool) return;
  const coaInput = byId<HTMLInputElement>("cost-coa");
  const aidInput = byId<HTMLInputElement>("cost-aid");
  const yearsInput = byId<HTMLInputElement>("cost-years");
  const error = byId("cost-error");
  const rawCoa = coaInput.value.trim();
  const rawAid = aidInput.value.trim();
  const invalid = [rawCoa, rawAid].some((value) => value !== "" && (!Number.isFinite(Number(value)) || Number(value) < 0));
  error.hidden = !invalid;
  error.textContent = invalid ? "Enter amounts of 0 or more." : "";
  if (invalid) {
    renderCostPreview();
    return;
  }

  const years = costYears();
  yearsInput.value = String(years);
  const coa = rawCoa === "" ? null : Number(rawCoa);
  const aid = rawAid === "" ? null : Number(rawAid);
  if (coa === null && aid === null) {
    delete costs[activeCostSchool];
  } else {
    costs = { ...costs, [activeCostSchool]: { coa, aid, years } };
  }
  scheduleSave();
  renderCostPreview();
  renderCostSaved();
}

// ---------- Cloud state ----------

function cloudSnapshot() {
  return {
    profile: profileInput ?? {},
    shortlist,
    plan: planState,
    statuses,
    prefs,
    essay: essayState,
    saved_scholarships: savedScholarships,
    applications,
    costs,
  };
}

function setSyncStatus(text: string, isError = false): void {
  const status = byId("sync-status");
  status.textContent = text;
  status.classList.toggle("is-error", isError);
}

function scheduleSave(): void {
  if (!session) return;
  setSyncStatus("Saving…");
  if (saveTimer !== undefined) window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    saveTimer = undefined;
    void flushSave();
  }, 450);
}

async function flushSave(): Promise<void> {
  if (!session) return;
  if (saving) {
    pendingSave = true;
    return;
  }
  saving = true;
  try {
    await saveCloudData(cloudSnapshot());
    setSyncStatus("All changes saved");
    const saved = byId("profile-saved");
    if (saved.textContent) saved.textContent = "Saved to your account";
  } catch (error) {
    if (error instanceof AuthError) {
      handleSessionLost();
    } else {
      setSyncStatus("Could not save. Retrying…", true);
      const saved = byId("profile-saved");
      if (saved.textContent) saved.textContent = "Not saved yet";
      if (session) {
        if (saveTimer !== undefined) window.clearTimeout(saveTimer);
        saveTimer = window.setTimeout(() => {
          saveTimer = undefined;
          void flushSave();
        }, 4000);
      }
    }
  } finally {
    saving = false;
    if (pendingSave) {
      pendingSave = false;
      void flushSave();
    }
  }
}

function parsePlan(value: unknown): PlanState {
  if (!value || typeof value !== "object") return { deadline: "", done: [] };
  const raw = value as Partial<PlanState>;
  if (typeof raw.deadline !== "string" || !Array.isArray(raw.done)) return { deadline: "", done: [] };
  return {
    deadline: raw.deadline,
    done: raw.done.filter((id): id is string => typeof id === "string" && PLAN_TASKS.some((task) => task.id === id)),
  };
}

function parseStatuses(value: unknown): Record<string, string> {
  const result: Record<string, string> = {};
  if (!value || typeof value !== "object") return result;
  for (const [key, status] of Object.entries(value as Record<string, unknown>)) {
    if (UNIVERSITIES.some((school) => school.id === key) && typeof status === "string" && APPLY_STATUS_VALUES.includes(status)) {
      result[key] = status;
    }
  }
  return result;
}

function parsePrefs(value: unknown): PrefsState {
  if (!value || typeof value !== "object") return { region: "All", budget: "any" };
  const raw = value as Partial<PrefsState>;
  const region = typeof raw.region === "string" && REGIONS.includes(raw.region as "All" | Region) ? (raw.region as "All" | Region) : "All";
  const budget = raw.budget === "low" || raw.budget === "mid" || raw.budget === "high" ? raw.budget : "any";
  return { region, budget };
}

function parseCostPlan(value: unknown): CostPlan | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Partial<CostPlan>;
  const coa = typeof raw.coa === "number" && Number.isFinite(raw.coa) && raw.coa >= 0 ? raw.coa : null;
  const aid = typeof raw.aid === "number" && Number.isFinite(raw.aid) && raw.aid >= 0 ? raw.aid : null;
  const years =
    typeof raw.years === "number" && Number.isFinite(raw.years) ? Math.min(7, Math.max(1, Math.round(raw.years))) : 4;
  if (coa === null && aid === null) return null;
  return { coa, aid, years };
}

function parseCosts(value: unknown): CostsState {
  const result: CostsState = {};
  if (!value || typeof value !== "object") return result;
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!UNIVERSITIES.some((school) => school.id === key)) continue;
    const plan = parseCostPlan(raw);
    if (plan) result[key] = plan;
  }
  return result;
}

function parseApplication(value: unknown): SchoolApplication {
  const empty: SchoolApplication = { deadline: "", checklist: [], notes: "" };
  if (!value || typeof value !== "object") return empty;
  const raw = value as Partial<SchoolApplication>;
  return {
    deadline: typeof raw.deadline === "string" && /^\d{4}-\d{2}-\d{2}$/.test(raw.deadline) ? raw.deadline : "",
    checklist: Array.isArray(raw.checklist)
      ? [...new Set(raw.checklist.filter((id): id is string => typeof id === "string" && APP_REQUIREMENTS.some((item) => item.id === id)))]
      : [],
    notes: typeof raw.notes === "string" ? raw.notes.slice(0, 4000) : "",
  };
}

function parseApplications(value: unknown): ApplicationsState {
  const result: ApplicationsState = {};
  if (!value || typeof value !== "object") return result;
  for (const [key, raw] of Object.entries(value as Record<string, unknown>)) {
    if (!UNIVERSITIES.some((school) => school.id === key)) continue;
    const app = parseApplication(raw);
    if (app.deadline || app.checklist.length || app.notes.trim()) result[key] = app;
  }
  return result;
}

function parseEssayHistory(value: unknown): EssayVersion[] {
  if (!Array.isArray(value)) return [];
  const versions: EssayVersion[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== "object") continue;
    const item = raw as Partial<EssayVersion>;
    if (typeof item.id !== "string" || typeof item.draft !== "string" || !item.draft.trim()) continue;
    versions.push({
      id: item.id,
      savedAt: typeof item.savedAt === "string" ? item.savedAt : new Date().toISOString(),
      type: typeof item.type === "string" && ESSAY_TYPE_VALUES.includes(item.type) ? item.type : "common",
      prompt: typeof item.prompt === "string" ? item.prompt : "",
      draft: item.draft,
      words: typeof item.words === "number" && Number.isFinite(item.words) ? Math.max(0, Math.round(item.words)) : item.draft.trim().split(/\s+/).filter(Boolean).length,
    });
    if (versions.length >= 8) break;
  }
  return versions;
}

function parseEssay(value: unknown): EssayState {
  if (!value || typeof value !== "object") return { type: "common", prompt: "", draft: "", history: [] };
  const raw = value as Partial<EssayState>;
  return {
    type: typeof raw.type === "string" && ESSAY_TYPE_VALUES.includes(raw.type) ? raw.type : "common",
    prompt: typeof raw.prompt === "string" ? raw.prompt : "",
    draft: typeof raw.draft === "string" ? raw.draft : "",
    history: parseEssayHistory(raw.history),
  };
}

function hydrateState(record: Awaited<ReturnType<typeof loadCloudData>>): void {
  profileInput = record && isValidProfile(record.profile) ? record.profile : null;
  shortlist =
    record && Array.isArray(record.shortlist)
      ? [
          ...new Set(
            record.shortlist.filter(
              (id): id is string => typeof id === "string" && UNIVERSITIES.some((school) => school.id === id),
            ),
          ),
        ]
      : [];
  planState = parsePlan(record?.plan);
  statuses = parseStatuses(record?.statuses);
  prefs = parsePrefs(record?.prefs);
  essayState = parseEssay(record?.essay);
  essayLens = "academic";
  applications = parseApplications(record?.applications);
  activeAppSchool = null;
  costs = parseCosts(record?.costs);
  activeCostSchool = null;
  savedScholarships =
    record && Array.isArray(record.saved_scholarships)
      ? record.saved_scholarships.filter(
          (id): id is string => typeof id === "string" && SCHOLARSHIPS.some((item) => item.id === id),
        )
      : [];
  activeRegion = prefs.region;
  activeField = "All";
  activeCost = "All";
  searchQuery = "";
  scholarshipRegion = "All";
  scholarshipLevel = "All";
  assessedId = shortlist[0] ?? null;
}

// ---------- Auth / routing ----------

function syncAppHeaderHeight(): void {
  const header = document.querySelector<HTMLElement>(".app-header");
  if (!header) return;
  document.documentElement.style.setProperty("--app-header-h", `${header.offsetHeight}px`);
}

function showView(view: "landing" | "auth" | "app"): void {
  byId("landing").hidden = view !== "landing";
  byId("auth-view").hidden = view !== "auth";
  byId("app-view").hidden = view !== "app";
  if (view === "app") syncAppHeaderHeight();
}

function setHash(hash: string): void {
  if (window.location.hash !== hash) history.replaceState(null, "", hash);
}

function updateAuthUI(): void {
  const signup = authMode === "signup";
  byId("auth-title").textContent = signup ? "Create your account" : "Sign in";
  byId("auth-sub").textContent = signup
    ? "Start your admissions workspace in one place."
    : "Welcome back. Log in to open your workspace.";
  byId("auth-name-field").hidden = !signup;
  byId("auth-submit").textContent = signup ? "Create account" : "Continue with email";
  byId("auth-switch-text").textContent = signup ? "Already have an account?" : "New to Arthic?";
  byId("auth-switch").textContent = signup ? "Log in" : "Create an account";
  const password = byId<HTMLInputElement>("auth-password");
  password.type = "password";
  password.autocomplete = signup ? "new-password" : "current-password";
  const toggle = byId<HTMLButtonElement>("auth-toggle-password");
  toggle.textContent = "Show";
  toggle.setAttribute("aria-label", "Show password");
  const error = byId("auth-error");
  error.hidden = true;
  error.textContent = "";
}

function replayAuthEnter(): void {
  const box = document.querySelector<HTMLElement>(".auth__box");
  if (!box) return;
  box.classList.remove("auth-enter");
  void box.offsetWidth;
  box.classList.add("auth-enter");
}

function setAuthMode(mode: AuthMode): void {
  authMode = mode;
  showView("auth");
  updateAuthUI();
  setHash(mode === "signup" ? "#/signup" : "#/login");
  window.scrollTo({ top: 0, behavior: "auto" });
  replayAuthEnter();
}

function showAuthError(message: string): void {
  const error = byId("auth-error");
  error.classList.remove("is-success");
  error.textContent = message;
  error.hidden = false;
}

function showAuthNotice(message: string, success = false): void {
  const notice = byId("auth-error");
  notice.classList.toggle("is-success", success);
  notice.textContent = message;
  notice.hidden = false;
}

function showVerificationSent(email: string): void {
  setAuthMode("login");
  byId<HTMLInputElement>("auth-email").value = email;
  byId<HTMLInputElement>("auth-password").value = "";
  byId("auth-title").textContent = "Check your inbox";
  byId("auth-sub").textContent = `We sent a verification link to ${email}. Confirm your email, then log in to open your workspace.`;
  showAuthNotice("Verification email sent. Check your inbox and spam folder.", true);
  byId<HTMLInputElement>("auth-email").focus();
}

function startSessionRefresh(): void {
  if (sessionRefreshTimer !== undefined) window.clearInterval(sessionRefreshTimer);
  sessionRefreshTimer = window.setInterval(() => {
    void getSession();
  }, 5 * 60 * 1000);
}

const AVATAR_KEY = "arthic.avatar.v1";
const AVATAR_COUNT = 12;

function avatarFile(index: number): string {
  return `/images/pfps/owl-${String(index).padStart(2, "0")}.webp`;
}

function currentAvatarIndex(): number {
  try {
    const stored = Number(localStorage.getItem(AVATAR_KEY));
    if (Number.isInteger(stored) && stored >= 1 && stored <= AVATAR_COUNT) return stored;
  } catch {
    // Use the default avatar for this view.
  }
  const seed = session?.user.id || session?.user.email || "arthic";
  let hash = 0;
  for (let i = 0; i < seed.length; i++) hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  return (hash % AVATAR_COUNT) + 1;
}

function currentAvatarUrl(): string {
  return avatarFile(currentAvatarIndex());
}

function renderSettings(): void {
  const picker = document.getElementById("avatar-picker");
  if (!picker) return;
  const active = currentAvatarIndex();
  picker.innerHTML = Array.from({ length: AVATAR_COUNT }, (_, i) => {
    const n = i + 1;
    return `<button class="avatar-option${n === active ? " is-active" : ""}" type="button" data-avatar="${n}" aria-label="Use owl avatar ${n}" aria-pressed="${n === active}"><img src="${avatarFile(n)}" width="48" height="48" alt="" loading="lazy" /></button>`;
  }).join("");
  const label = document.getElementById("settings-theme-label");
  if (label) label.textContent = document.documentElement.dataset.theme === "dark" ? "Dark theme: on" : "Dark theme: off";
}

function updateAccountUI(): void {
  const name = session?.user.name || "Student";
  const avatarMarkup = `<img src="${currentAvatarUrl()}" alt="" />`;
  byId("account-avatar").innerHTML = avatarMarkup;
  const sidebarAvatar = document.getElementById("sidebar-avatar");
  if (sidebarAvatar) sidebarAvatar.innerHTML = avatarMarkup;
  const sidebarName = document.getElementById("sidebar-name");
  if (sidebarName) sidebarName.textContent = name;
  byId("account-name").textContent = name.split(/\s+/)[0] || name;
  byId("account-menu-name").textContent = name;
  byId("account-menu-email").textContent = session?.user.email ?? "";
}

function closeAccountMenu(): void {
  byId("account-menu").hidden = true;
  byId("account-button").setAttribute("aria-expanded", "false");
}

function resetStateForSignOut(): void {
  if (saveTimer !== undefined) {
    window.clearTimeout(saveTimer);
    saveTimer = undefined;
  }
  if (sessionRefreshTimer !== undefined) {
    window.clearInterval(sessionRefreshTimer);
    sessionRefreshTimer = undefined;
  }
  saving = false;
  pendingSave = false;
  session = null;
  profileInput = null;
  shortlist = [];
  planState = { deadline: "", done: [] };
  statuses = {};
  prefs = { region: "All", budget: "any" };
  essayState = { type: "common", prompt: "", draft: "", history: [] };
  essayLens = "academic";
  applications = {};
  activeAppSchool = null;
  costs = {};
  activeCostSchool = null;
  savedScholarships = [];
  assessedId = null;
  activeRegion = "All";
  activeField = "All";
  activeCost = "All";
  searchQuery = "";
  scholarshipRegion = "All";
  scholarshipLevel = "All";
  resetProfileForm();
  setFieldValue("cost-coa", "");
  setFieldValue("cost-aid", "");
  setFieldValue("cost-years", "4");
  setFieldValue("essay-type", "common");
  setFieldValue("essay-prompt", "");
  setFieldValue("essay-draft", "");
  updateEssayCount();
  byId<HTMLInputElement>("auth-password").value = "";
  const error = byId("auth-error");
  error.hidden = true;
  error.textContent = "";
}

function handleSessionLost(): void {
  clearSession();
  resetStateForSignOut();
  closeAccountMenu();
  setAuthMode("login");
  showAuthError("Your session has ended. Log in again.");
}

async function enterApp(nextSession: Session): Promise<void> {
  session = nextSession;
  let loadFailed = false;
  let record: Awaited<ReturnType<typeof loadCloudData>> = null;
  try {
    record = await loadCloudData();
  } catch (error) {
    if (error instanceof AuthError) {
      handleSessionLost();
      return;
    }
    loadFailed = true;
  }

  hydrateState(record);
  prepareAppLists();
  if (profileInput) fillProfileForm(profileInput);
  else resetProfileForm();
  byId("profile-saved").textContent = "";
  setFieldValue("essay-type", essayState.type);
  setFieldValue("essay-prompt", essayState.prompt);
  setFieldValue("essay-draft", essayState.draft);
  updateEssayCount();
  if (essayState.draft.trim()) renderEssayResults(essayState.draft);
  else renderEssayEmpty();
  renderEssayHistory();

  if (!hasChosenTheme()) applyTheme("dark");
  updateAccountUI();
  closeAccountMenu();
  setSyncStatus(loadFailed ? "Could not load saved work." : "All changes saved", loadFailed);
  showView("app");

  const hash = window.location.hash;
  const hashTab = hash.startsWith("#/app/") ? hash.split("/")[2] : "";
  const targetTab: AppTab = TAB_PAGES.has(hashTab ?? "") ? (hashTab as AppTab) : "overview";
  switchTab(targetTab, false);
  setHash(`#/app/${targetTab}`);
  startSessionRefresh();
}

function switchTab(tab: AppTab, updateHash = true): void {
  if (!session) return;
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-app-tab]")) {
    button.classList.toggle("is-active", button.dataset.appTab === tab);
  }
  for (const page of document.querySelectorAll<HTMLElement>("[data-app-page]")) {
    page.hidden = page.dataset.appPage !== tab;
  }
  const tabButton = document.querySelector<HTMLButtonElement>(`[data-app-tab="${tab}"]`);
  revealActiveTab(tabButton);
  if (tabButton && typeof document.fonts?.ready?.then === "function") {
    void document.fonts.ready.then(() => {
      if (document.querySelector(".app-nav__item.is-active") === tabButton) revealActiveTab(tabButton);
    });
  }
  const topbarTitle = byId("app-topbar-title");
  if (topbarTitle) topbarTitle.textContent = tabButton?.textContent?.trim() || "Overview";
  if (tab === "overview") renderOverview();
  else if (tab === "profile") renderProfileSide();
  else if (tab === "chance") renderChance();
  else if (tab === "universities") renderUniversities();
  else if (tab === "planner") renderPlanner();
  else if (tab === "costs") renderCostPage(true);
  else if (tab === "scholarships") renderScholarships();
  else if (tab === "settings") renderSettings();
  if (updateHash) setHash(`#/app/${tab}`);
  window.scrollTo({ top: 0, behavior: "auto" });
}

function revealActiveTab(tabButton: HTMLButtonElement | null): void {
  if (!tabButton) return;
  const nav = tabButton.parentElement;
  if (!nav || nav.scrollWidth <= nav.clientWidth + 1) return;
  const navRect = nav.getBoundingClientRect();
  const buttonRect = tabButton.getBoundingClientRect();
  if (buttonRect.left < navRect.left + 4 || buttonRect.right > navRect.right - 4) {
    nav.scrollLeft += (buttonRect.left + buttonRect.right) / 2 - (navRect.left + navRect.right) / 2;
  }
}

function syncRouteFromLocation(): void {
  const hash = window.location.hash;
  const params = new URLSearchParams(window.location.search);
  const fromVerification = params.get("verified") === "1" || /(?:^|[#&])type=signup(?:&|$)/.test(hash);
  if (!session && fromVerification) {
    history.replaceState(null, "", "/#/login");
    authMode = "login";
    showView("auth");
    updateAuthUI();
    showAuthNotice("Your email is verified. Log in to open your workspace.", true);
    return;
  }
  if (session) {
    if (hash.startsWith("#/app")) {
      showView("app");
      const tab = hash.split("/")[2];
      switchTab(TAB_PAGES.has(tab ?? "") ? (tab as AppTab) : "overview", false);
    } else {
      showView("app");
      switchTab("overview", false);
      setHash("#/app/overview");
    }
    return;
  }
  if (hash === "#/login" || hash === "#/signup") {
    authMode = hash === "#/signup" ? "signup" : "login";
    showView("auth");
    updateAuthUI();
  } else if (hash.startsWith("#/app")) {
    authMode = "login";
    showView("auth");
    updateAuthUI();
    setHash("#/login");
  } else {
    showView("landing");
  }
}

function openAuth(mode: AuthMode): void {
  setAuthMode(mode);
  const focusTarget = mode === "signup" ? byId<HTMLInputElement>("auth-name") : byId<HTMLInputElement>("auth-email");
  window.setTimeout(() => focusTarget.focus(), 30);
}

async function handleSignOut(): Promise<void> {
  closeAccountMenu();
  await signOut();
  resetStateForSignOut();
  showView("landing");
  setHash("#/");
  void loadStats(true);
  window.scrollTo({ top: 0, behavior: "auto" });
}

// ---------- Actions ----------

function toggleShortlist(id: string): void {
  if (!UNIVERSITIES.some((school) => school.id === id)) return;
  if (shortlist.includes(id)) shortlist = shortlist.filter((value) => value !== id);
  else shortlist = [...shortlist, id];
  scheduleSave();
  renderOverview();
  renderProfileSide();
  renderChance();
  renderUniversities();
  renderPlanner();
}

function toggleScholarship(id: string): void {
  if (!SCHOLARSHIPS.some((item) => item.id === id)) return;
  if (savedScholarships.includes(id)) savedScholarships = savedScholarships.filter((value) => value !== id);
  else savedScholarships = [...savedScholarships, id];
  scheduleSave();
  renderScholarships();
}

// ---------- Theme ----------

const THEME_KEY = "arthic.theme.v1";
const THEME_CHOSEN_KEY = "arthic.theme.chosen";

function hasChosenTheme(): boolean {
  try {
    return localStorage.getItem(THEME_CHOSEN_KEY) === "1";
  } catch {
    return false;
  }
}

function currentTheme(): "light" | "dark" {
  try {
    return localStorage.getItem(THEME_KEY) === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

function applyTheme(theme: "light" | "dark"): void {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // The theme still applies for this page view.
  }
  const label = theme === "dark" ? "Switch to light theme" : "Switch to dark theme";
  for (const button of document.querySelectorAll<HTMLButtonElement>("[data-theme-toggle]")) {
    button.setAttribute("aria-label", label);
    button.setAttribute("title", label);
  }
  const themeLabel = document.getElementById("settings-theme-label");
  if (themeLabel) themeLabel.textContent = theme === "dark" ? "Dark theme: on" : "Dark theme: off";
}

function initTheme(): void {
  applyTheme(currentTheme());
}

// ---------- Stats + reviews carousel ----------

type StatKey = "students" | "essays_reviewed" | "ai_chats" | "schools_cracked";
const STAT_KEYS: StatKey[] = ["students", "essays_reviewed", "ai_chats", "schools_cracked"];
const STAT_FALLBACK: Record<StatKey, number> = { students: 200, essays_reviewed: 4026, ai_chats: 900, schools_cracked: 53 };

const STAT_COUNT_MS = 1500;
let statsFrame = 0;

function statText(value: number): string {
  return value.toLocaleString("en-US");
}

function renderStats(stats: Partial<Record<StatKey, number>> | null | undefined): void {
  for (const key of STAT_KEYS) {
    const value = typeof stats?.[key] === "number" ? (stats[key] as number) : STAT_FALLBACK[key];
    const text = statText(value);
    for (const el of document.querySelectorAll<HTMLElement>(`[data-stat="${key}"]`)) {
      el.textContent = text;
    }
  }
}

function animateStats(stats: Partial<Record<StatKey, number>> | null | undefined): void {
  const targets = STAT_KEYS.map((key) => ({
    target: typeof stats?.[key] === "number" ? (stats[key] as number) : STAT_FALLBACK[key],
    nodes: Array.from(document.querySelectorAll<HTMLElement>(`[data-stat="${key}"]`)),
  })).filter((item) => item.nodes.length > 0);
  if (!targets.length) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    renderStats(stats);
    return;
  }
  if (statsFrame) cancelAnimationFrame(statsFrame);
  const start = performance.now();
  const tick = (now: number): void => {
    const progress = Math.min(1, (now - start) / STAT_COUNT_MS);
    const eased = 1 - Math.pow(1 - progress, 3);
    for (const item of targets) {
      const text = statText(Math.round(item.target * eased));
      for (const node of item.nodes) node.textContent = text;
    }
    if (progress < 1) {
      statsFrame = requestAnimationFrame(tick);
    } else {
      statsFrame = 0;
      renderStats(stats);
    }
  };
  statsFrame = requestAnimationFrame(tick);
}

async function loadStats(animate = false): Promise<void> {
  try {
    const response = await fetch("/api/stats", { cache: "no-store", headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error("stats request failed");
    const data = (await response.json()) as { stats?: Partial<Record<StatKey, number>> };
    if (animate) animateStats(data.stats);
    else renderStats(data.stats);
  } catch {
    if (animate) animateStats(STAT_FALLBACK);
    else renderStats(STAT_FALLBACK);
  }
}

async function trackStat(key: StatKey): Promise<void> {
  if (key === "students") return;
  const token = session?.access_token;
  if (!token) return;
  try {
    const response = await fetch("/api/stats", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify({ event: key }),
    });
    if (!response.ok) return;
    const data = (await response.json()) as { stats?: Partial<Record<StatKey, number>> };
    renderStats(data.stats);
  } catch {
    // Keep the current counters if the request fails.
  }
}

function setupReviews(): void {
  const track = document.getElementById("reviews-track");
  if (!track) return;
  const cards = Array.from(track.querySelectorAll<HTMLElement>(".review-card"));
  if (!cards.length) return;
  // Shuffle on each visit so the carousel feels fresh.
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  const flow = document.createElement("div");
  flow.className = "reviews-flow";
  const makeGroup = (clone: boolean): HTMLElement => {
    const group = document.createElement("div");
    group.className = "reviews-group";
    if (clone) group.setAttribute("aria-hidden", "true");
    for (const card of cards) {
      const copy = card.cloneNode(true) as HTMLElement;
      if (clone) copy.setAttribute("aria-hidden", "true");
      group.appendChild(copy);
    }
    return group;
  };
  flow.appendChild(makeGroup(false));
  flow.appendChild(makeGroup(true));
  track.replaceChildren(flow);
}

// ---------- Events ----------

function bindEvents(): void {
  initTheme();
  document.addEventListener("dragstart", (event) => {
    const target = event.target as Element | null;
    if (target?.closest?.("img")) event.preventDefault();
  });
  document.addEventListener("click", (event) => {
    const toggle = (event.target as HTMLElement | null)?.closest<HTMLElement>("[data-theme-toggle]");
    if (!toggle) return;
    try {
      localStorage.setItem(THEME_CHOSEN_KEY, "1");
    } catch {
      // The toggle still works for this page view.
    }
    applyTheme(document.documentElement.dataset.theme === "dark" ? "light" : "dark");
  });

  byId("auth-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const error = byId("auth-error");
    error.hidden = true;
    error.textContent = "";
    const name = byId<HTMLInputElement>("auth-name").value.trim();
    const email = byId<HTMLInputElement>("auth-email").value.trim();
    const password = byId<HTMLInputElement>("auth-password").value;

    if (authMode === "signup" && name.length < 2) {
      showAuthError("Enter your full name.");
      byId<HTMLInputElement>("auth-name").focus();
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      showAuthError("Enter a valid email address.");
      byId<HTMLInputElement>("auth-email").focus();
      return;
    }
    if (password.length < 8) {
      showAuthError("Use at least 8 characters for your password.");
      byId<HTMLInputElement>("auth-password").focus();
      return;
    }

    const submit = byId<HTMLButtonElement>("auth-submit");
    submit.disabled = true;
    submit.textContent = authMode === "signup" ? "Creating account…" : "Logging in…";
    try {
      if (authMode === "signup") {
        const nextSession = await signUp(name, email, password);
        if (!nextSession) {
          showVerificationSent(email);
          return;
        }
        await enterApp(nextSession);
      } else {
        await enterApp(await signIn(email, password));
      }
    } catch (caught) {
      showAuthError(caught instanceof AuthError ? caught.message : "Something went wrong. Please try again.");
    } finally {
      submit.disabled = false;
      submit.textContent = authMode === "signup" ? "Create account" : "Continue with email";
    }
  });

  byId("auth-switch").addEventListener("click", () => {
    const nextMode: AuthMode = authMode === "login" ? "signup" : "login";
    byId<HTMLInputElement>("auth-password").value = "";
    setAuthMode(nextMode);
    const target = nextMode === "signup" ? byId<HTMLInputElement>("auth-name") : byId<HTMLInputElement>("auth-email");
    target.focus();
  });

  byId("auth-google").addEventListener("click", () => {
    window.location.assign("/api/google");
  });

  byId("auth-toggle-password").addEventListener("click", () => {
    const input = byId<HTMLInputElement>("auth-password");
    const toggle = byId<HTMLButtonElement>("auth-toggle-password");
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    toggle.textContent = show ? "Hide" : "Show";
    toggle.setAttribute("aria-label", show ? "Hide password" : "Show password");
  });

  byId("profile-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const next = readProfileForm();
    const error = byId("profile-error");
    if (!next) {
      error.textContent = "Enter a grade average from 0 to 100 and choose your curriculum.";
      error.hidden = false;
      return;
    }
    error.hidden = true;
    profileInput = next;
    byId("profile-saved").textContent = "Saving…";
    scheduleSave();
    renderOverview();
    renderProfileSide();
    renderChance();
    renderUniversities();
  });

  byId("plan-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const value = byId<HTMLInputElement>("plan-deadline").value;
    planState.deadline = value;
    if (!value) planState.done = [];
    scheduleSave();
    renderPlanner();
    renderOverview();
  });

  byId("essay-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const result = byId("essay-results");
    const draft = byId<HTMLTextAreaElement>("essay-draft").value;
    syncEssayFromForm();
    saveEssayVersion();
    scheduleSave();
    renderEssayHistory();
    renderEssayResults(draft);
    if (draft.trim()) void trackStat("essays_reviewed");
    if (window.matchMedia("(max-width: 960px)").matches && draft.trim()) {
      result.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  byId("cost-clear").addEventListener("click", () => {
    if (activeCostSchool) {
      delete costs[activeCostSchool];
      scheduleSave();
    }
    renderCostPage(true);
    byId<HTMLInputElement>("cost-coa").focus();
  });

  byId("essay-clear").addEventListener("click", () => {
    essayState = { type: "common", prompt: "", draft: "", history: essayState.history };
    setFieldValue("essay-type", "common");
    setFieldValue("essay-prompt", "");
    setFieldValue("essay-draft", "");
    updateEssayCount();
    renderEssayEmpty();
    renderEssayHistory();
    scheduleSave();
    byId<HTMLTextAreaElement>("essay-draft").focus();
  });

  byId("account-button").addEventListener("click", (event) => {
    event.stopPropagation();
    const menu = byId("account-menu");
    const willOpen = menu.hidden;
    menu.hidden = !willOpen;
    byId("account-button").setAttribute("aria-expanded", String(willOpen));
  });

  byId("sign-out").addEventListener("click", () => {
    void handleSignOut();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeAccountMenu();
  });

  document.addEventListener("click", (event) => {
    const target = event.target as Element | null;
    if (!target) return;

    const avatarButton = target.closest<HTMLElement>("[data-avatar]");
    if (avatarButton) {
      const picked = Number(avatarButton.dataset.avatar);
      if (Number.isInteger(picked) && picked >= 1 && picked <= AVATAR_COUNT) {
        try {
          localStorage.setItem(AVATAR_KEY, String(picked));
        } catch {
          // The avatar still applies for this page view.
        }
        updateAccountUI();
        renderSettings();
      }
      return;
    }

    const authTrigger = target.closest<HTMLElement>("[data-auth]");
    if (authTrigger) {
      event.preventDefault();
      openAuth(authTrigger.dataset.auth === "signup" ? "signup" : "login");
      return;
    }

    const tabButton = target.closest<HTMLElement>("[data-app-tab]");
    if (tabButton) {
      event.preventDefault();
      const tab = tabButton.dataset.appTab;
      if (tab && TAB_PAGES.has(tab)) switchTab(tab as AppTab);
      return;
    }

    const goto = target.closest<HTMLElement>("[data-goto-page]");
    if (goto) {
      event.preventDefault();
      const page = goto.dataset.gotoPage;
      if (page && TAB_PAGES.has(page)) {
        if (session) switchTab(page as AppTab);
        else openAuth("login");
      }
      return;
    }

    const toggle = target.closest<HTMLElement>("[data-toggle-shortlist]");
    if (toggle) {
      event.preventDefault();
      toggleShortlist(toggle.dataset.toggleShortlist ?? "");
      return;
    }

    const chance = target.closest<HTMLElement>("[data-chance]");
    if (chance) {
      event.preventDefault();
      assessedId = chance.dataset.chance ?? null;
      if (assessedId) void trackStat("ai_chats");
      if (session) switchTab("chance");
      return;
    }

    const appOpen = target.closest<HTMLElement>("[data-app-open]");
    if (appOpen) {
      event.preventDefault();
      activeAppSchool = appOpen.dataset.appOpen ?? null;
      renderApplicationWorkspace();
      return;
    }

    const readerTab = target.closest<HTMLElement>("[data-reader-lens]");
    if (readerTab) {
      event.preventDefault();
      const lens = readerTab.dataset.readerLens;
      if (lens === "academic" || lens === "community" || lens === "critical") {
        essayLens = lens;
        renderEssayResults(byId<HTMLTextAreaElement>("essay-draft").value);
      }
      return;
    }

    const restoreVersion = target.closest<HTMLElement>("[data-essay-restore]");
    if (restoreVersion) {
      event.preventDefault();
      restoreEssayVersion(restoreVersion.dataset.essayRestore ?? "");
      renderEssayHistory();
      return;
    }

    const costOpen = target.closest<HTMLElement>("[data-cost-open]");
    if (costOpen) {
      event.preventDefault();
      activeCostSchool = costOpen.dataset.costOpen ?? null;
      if (session) switchTab("costs");
      return;
    }

    const costRemove = target.closest<HTMLElement>("[data-cost-remove]");
    if (costRemove) {
      event.preventDefault();
      const id = costRemove.dataset.costRemove ?? "";
      delete costs[id];
      scheduleSave();
      if (activeCostSchool === id) renderCostPage(true);
      else renderCostSaved();
      return;
    }

    const saveScholarship = target.closest<HTMLElement>("[data-save-scholarship]");
    if (saveScholarship) {
      event.preventDefault();
      toggleScholarship(saveScholarship.dataset.saveScholarship ?? "");
      return;
    }

    const regionButton = target.closest<HTMLElement>("[data-region-filter]");
    if (regionButton) {
      event.preventDefault();
      setRegion(regionButton.dataset.regionFilter ?? "All");
      return;
    }

    if (!target.closest(".account")) closeAccountMenu();
  });

  document.addEventListener("change", (event) => {
    const target = event.target as HTMLInputElement | HTMLSelectElement | null;
    if (!target) return;

    if (target.id === "uni-field") {
      activeField = target.value as "All" | FieldKey;
      renderUniversities();
      return;
    }
    if (target.id === "uni-cost") {
      activeCost = target.value as "All" | CostBand;
      renderUniversities();
      return;
    }
    if (target.id === "chance-uni") {
      assessedId = target.value || null;
      if (assessedId) void trackStat("ai_chats");
      renderChance();
      return;
    }
    if (target.id === "cost-school") {
      activeCostSchool = target.value || null;
      renderCostPage(true);
      return;
    }
    if (target.id === "cost-coa" || target.id === "cost-aid" || target.id === "cost-years") {
      saveCostFromForm();
      return;
    }
    if (target.id === "scholarship-region") {
      scholarshipRegion = target.value as "All" | ScholarshipRegion;
      renderScholarships();
      return;
    }
    if (target.id === "scholarship-level") {
      scholarshipLevel = target.value as "All" | ScholarshipLevel;
      renderScholarships();
      return;
    }
    if (target.id === "essay-type") {
      syncEssayFromForm();
      scheduleSave();
      const draft = byId<HTMLTextAreaElement>("essay-draft").value;
      if (draft.trim()) renderEssayResults(draft);
      return;
    }
    if (target instanceof HTMLInputElement && target.dataset.appDeadline) {
      updateApplication(target.dataset.appDeadline, { deadline: target.value });
      renderApplicationWorkspace();
      return;
    }
    if (target instanceof HTMLInputElement && target.dataset.appCheck && activeAppSchool) {
      const itemId = target.dataset.appCheck;
      const current = getApplication(activeAppSchool).checklist;
      const nextChecklist = target.checked
        ? [...new Set([...current, itemId])]
        : current.filter((value) => value !== itemId);
      updateApplication(activeAppSchool, { checklist: nextChecklist });
      renderApplicationWorkspace();
      return;
    }
    if (target instanceof HTMLInputElement && target.dataset.planTask) {
      const id = target.dataset.planTask;
      if (target.checked) {
        if (!planState.done.includes(id)) planState.done = [...planState.done, id];
      } else {
        planState.done = planState.done.filter((value) => value !== id);
      }
      scheduleSave();
      renderPlanner();
      renderOverview();
      return;
    }
    if (target instanceof HTMLSelectElement && target.dataset.statusSchool) {
      const id = target.dataset.statusSchool;
      const previous = statuses[id];
      statuses = { ...statuses, [id]: target.value };
      if (target.value === "decision" && previous !== "decision") void trackStat("schools_cracked");
      scheduleSave();
      renderTracker();
      renderApplicationWorkspace();
    }
  });

  document.addEventListener("input", (event) => {
    const target = event.target as HTMLInputElement | HTMLTextAreaElement | null;
    if (!target) return;
    if (target.id === "uni-search") {
      searchQuery = target.value;
      renderUniversities();
    } else if (target.id === "essay-draft") {
      syncEssayFromForm();
      updateEssayCount();
      scheduleSave();
    } else if (target.id === "essay-prompt") {
      syncEssayFromForm();
      scheduleSave();
    } else if (target.id === "cost-coa" || target.id === "cost-aid" || target.id === "cost-years") {
      saveCostFromForm();
    } else if (target.dataset.appNotes) {
      updateApplication(target.dataset.appNotes, { notes: target.value });
    }
  });

  window.addEventListener("hashchange", () => {
    syncRouteFromLocation();
  });
}

function readCookie(name: string): string {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : "";
}

function clearCookie(name: string): void {
  document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Lax`;
}

const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  cancelled: "Google sign in was cancelled. Try again when you are ready.",
  state: "Your Google sign in link expired or is not valid. Please try again.",
  oauth: "Google could not sign you in. Please try again.",
  config: "Google sign in is not set up right now. Use email and password to sign in.",
  token: "Google did not return a sign in token. Please try again.",
  claims: "We could not verify your Google account. Please try again.",
  account: "We could not create or find your Arthic account. Please try again.",
  link: "We could not finish signing you in. Please try again.",
  server: "Google sign in failed on our side. Please try again.",
};

function googleErrorMessage(code: string): string {
  return GOOGLE_ERROR_MESSAGES[code] ?? "Google sign in did not finish. Please try again.";
}

async function handleGoogleRedirect(): Promise<boolean> {
  const failed = readCookie("arthic_google_error");
  const token = readCookie("arthic_google");
  if (failed) {
    clearCookie("arthic_google_error");
    authMode = "login";
    showView("auth");
    updateAuthUI();
    setHash("#/login");
    showAuthError(googleErrorMessage(failed));
    return true;
  }
  if (!token) return false;
  clearCookie("arthic_google");
  authMode = "login";
  showView("auth");
  updateAuthUI();
  setHash("#/login");
  try {
    const nextSession = await signInWithGoogle(token);
    await enterApp(nextSession);
  } catch (caught) {
    showAuthError(caught instanceof AuthError ? caught.message : "Google sign in did not finish. Please try again.");
  }
  return true;
}

const WALL_SCHOOLS = ["MIT", "Stanford", "Harvard", "Oxford", "Cambridge", "Imperial", "UCL", "University of Toronto", "UBC", "McGill", "LUMS", "NUST", "FAST", "GIKI", "IBA", "Aga Khan", "TU Delft", "Bocconi"];

function renderLogoWall(): void {
  const grid = document.querySelector<HTMLElement>("#logo-grid");
  if (!grid) return;
  grid.innerHTML = WALL_SCHOOLS.map((name, index) => {
    const crest = String(index + 1).padStart(2, "0");
    return `<div class="logo-item" tabindex="0" aria-label="${escapeHtml(name)}"><img src="/images/crests/crest-${crest}.webp" width="64" height="64" alt="" loading="lazy" draggable="false" /><span class="logo-tip" role="tooltip">${escapeHtml(name)}</span></div>`;
  }).join("");
}

async function init(): Promise<void> {
  setupSiteNav();
  configureUniProfileModal({
    isSignedIn: () => Boolean(session),
    isShortlisted: (id) => shortlist.includes(id),
    onToggleShortlist: (id) => toggleShortlist(id),
    onChance: (id) => {
      assessedId = id;
      void trackStat("ai_chats");
      switchTab("chance");
    },
    onCost: (id) => {
      activeCostSchool = id;
      switchTab("costs");
    },
    onCompare: (id) => {
      if (!shortlist.includes(id)) toggleShortlist(id);
      if (session) switchTab("universities");
      window.setTimeout(() => {
        const card = document.querySelector<HTMLElement>(".shortlist-card");
        if (!card) return;
        card.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
        card.classList.add("is-highlight");
        window.setTimeout(() => card.classList.remove("is-highlight"), 1600);
        const target = card.querySelector<HTMLElement>("#compare-wrap") || card;
        target.setAttribute("tabindex", "-1");
        target.focus({ preventScroll: true });
      }, 80);
    },
  });
  initUniProfileModal();
  bindEvents();
  renderLogoWall();
  setupReviews();
  void loadStats(true);
  window.addEventListener("pageshow", (event) => {
    if (event.persisted) void loadStats(true);
  });
  window.setInterval(() => {
    const landing = document.getElementById("landing");
    if (landing && !landing.hidden) void loadStats();
  }, 45000);
  syncAppHeaderHeight();
  window.addEventListener("resize", syncAppHeaderHeight);
  try {
    const googleHandled = await handleGoogleRedirect();
    if (!googleHandled) {
      const existing = await getSession();
      if (existing) {
        await enterApp(existing);
      } else {
        syncRouteFromLocation();
      }
    }
  } catch {
    syncRouteFromLocation();
  }
}

void init();
