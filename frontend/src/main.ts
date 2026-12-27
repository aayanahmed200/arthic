import "@fontsource/poppins/400.css";
import "@fontsource/poppins/500.css";
import "@fontsource/poppins/600.css";
import "@fontsource/poppins/700.css";
import "@fontsource/poppins/800.css";
import "./styles.css";
import {
  isValidProfile,
  scoreProfile,
  type EnglishKey,
  type ProfileInput,
  type ProfileResult,
  type RankKey,
} from "./profile";
import {
  getFit,
  getListBalance,
  REGIONS,
  UNIVERSITIES,
  type Region,
  type University,
} from "./universities";

const PROFILE_KEY = "arthic.profile.v1";
const LIST_KEY = "arthic.list.v1";
const PLAN_KEY = "arthic.plan.v1";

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

const SAMPLE_PROFILE: ProfileInput = {
  grades: 90,
  curriculum: "alevels",
  rank: "top5",
  sat: 1450,
  english: "ielts7",
  activities: 2,
  awards: 2,
  essays: 2,
  majorFit: 2,
  field: "cs-eng",
};

const PLAN_TASKS: PlanTask[] = [
  {
    id: "list",
    weeks: 12,
    title: "Build a balanced shortlist",
    detail: "Pick 2 stretch, 2 target and 1 safer school. Add them to My list above.",
  },
  {
    id: "recs",
    weeks: 10,
    title: "Ask two teachers for recommendations",
    detail: "Share your activity list and a short note about what you want each teacher to mention.",
  },
  {
    id: "draft",
    weeks: 8,
    title: "Write your personal statement draft",
    detail: "Tell one specific story about you. Do not try to fit your whole life into it.",
  },
  {
    id: "activities",
    weeks: 6,
    title: "Tighten your activity list",
    detail: "For each activity, write what you did, how much time you gave and what changed.",
  },
  {
    id: "tests",
    weeks: 4,
    title: "Finalise tests and documents",
    detail: "Check English scores, SAT or entry tests, transcripts and each university's official page.",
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

function qs<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing element: ${selector}`);
  return element;
}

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

const regionFilters = qs<HTMLDivElement>("#region-filters");
const uniSearch = qs<HTMLInputElement>("#uni-search");
const uniCount = qs<HTMLParagraphElement>("#uni-count");
const uniGrid = qs<HTMLDivElement>("#uni-grid");
const listCount = qs<HTMLSpanElement>("#list-count");
const listMessage = qs<HTMLParagraphElement>("#list-message");
const listBalance = qs<HTMLUListElement>("#list-balance");
const myListItems = qs<HTMLUListElement>("#my-list-items");

const planForm = qs<HTMLFormElement>("#plan-form");
const planDeadline = qs<HTMLInputElement>("#plan-deadline");
const planEmpty = qs<HTMLDivElement>("#plan-empty");
const planBody = qs<HTMLDivElement>("#plan-body");
const planTitle = qs<HTMLHeadingElement>("#plan-title");
const planCountdown = qs<HTMLParagraphElement>("#plan-countdown");
const planProgress = qs<HTMLParagraphElement>("#plan-progress");
const planTasks = qs<HTMLUListElement>("#plan-tasks");
const clearDataButton = qs<HTMLButtonElement>("#clear-data");
const footerYear = qs<HTMLSpanElement>("#footer-year");

let profileInput: ProfileInput | null = null;
let profileScore: number | null = null;
let activeRegion: "All" | Region = "All";
let searchQuery = "";

const storedProfile = loadStored<unknown>(PROFILE_KEY, null);
function readList(): string[] {
  const value = loadStored<unknown>(LIST_KEY, []);
  if (!Array.isArray(value)) return [];
  return value.filter(
    (id): id is string => typeof id === "string" && UNIVERSITIES.some((school) => school.id === id),
  );
}
let selectedIds = readList();

function readPlan(): PlanState {
  const value = loadStored<Partial<PlanState> | null>(PLAN_KEY, null);
  if (!value || typeof value.deadline !== "string" || !Array.isArray(value.done)) {
    return { deadline: "", done: [] };
  }
  return {
    deadline: value.deadline,
    done: value.done.filter((id): id is string => typeof id === "string"),
  };
}
let planState = readPlan();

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
    awards: String(input.awards),
    essays: String(input.essays),
    majorFit: String(input.majorFit),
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
    curriculum: fieldValue("curriculum"),
    rank: fieldValue("rank") as RankKey,
    sat,
    english: fieldValue("english") as EnglishKey,
    activities: Number(fieldValue("activities")) || 0,
    awards: Number(fieldValue("awards")) || 0,
    essays: Number(fieldValue("essays")) || 0,
    majorFit: Number(fieldValue("majorFit")) || 0,
    field: fieldValue("field"),
  };
}

function renderResult(result: ProfileResult): void {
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
}

function renderEmptyResult(): void {
  resultEmpty.hidden = false;
  resultBody.hidden = true;
}

function applyProfile(input: ProfileInput, persist: boolean): void {
  profileInput = input;
  const result = scoreProfile(input);
  profileScore = result.total;
  renderResult(result);
  if (persist) store(PROFILE_KEY, profileInput);
  renderUniversities();
  renderMyList();
}

function universityCard(school: University): string {
  const fit = getFit(profileScore, school.baseline);
  const added = selectedIds.includes(school.id);
  return `
    <article class="uni-card">
      <div class="uni-card__top">
        <span class="chip">${school.region}</span>
        <span class="fit fit--${fit.key}" title="${fit.text}">${fit.label}</span>
      </div>
      <div>
        <h3>${school.name}</h3>
        <p class="uni-card__place">${school.place} · Guide line ${school.baseline}+</p>
      </div>
      <p class="uni-card__note">${school.note}</p>
      <button class="btn btn--sm ${added ? "btn--added" : "btn--ghost"}" type="button" data-add="${school.id}" aria-pressed="${added}">
        ${added ? "Added ✓" : "Add to my list"}
      </button>
    </article>`;
}

function renderFilters(): void {
  regionFilters.innerHTML = REGIONS.map(
    (region) => `
      <button
        class="filter-pill${region === activeRegion ? " is-active" : ""}"
        type="button"
        data-region="${region}"
        aria-pressed="${region === activeRegion}"
      >${region}</button>`,
  ).join("");
}

function renderUniversities(): void {
  const query = searchQuery.trim().toLowerCase();
  const schools = UNIVERSITIES.filter((school) => {
    const inRegion = activeRegion === "All" || school.region === activeRegion;
    const haystack = `${school.name} ${school.place} ${school.region} ${school.note}`.toLowerCase();
    return inRegion && (query === "" || haystack.includes(query));
  });
  uniCount.textContent = `${schools.length} school${schools.length === 1 ? "" : "s"}`;
  uniGrid.innerHTML = schools.length
    ? schools.map(universityCard).join("")
    : `<p class="uni-empty">No schools match that search. Try another name or clear the search.</p>`;
}

function renderMyList(): void {
  const selected = UNIVERSITIES.filter((school) => selectedIds.includes(school.id));
  const balance = getListBalance(selected, profileScore);
  listCount.textContent = String(selected.length);
  listMessage.textContent = balance.message;

  const chips = [
    { label: "Stretch", count: balance.stretch, key: "stretch" },
    { label: "Target", count: balance.target, key: "target" },
    { label: "Safer", count: balance.safer, key: "safer" },
    { label: "Long shot", count: balance.long, key: "long" },
  ];
  listBalance.innerHTML =
    selected.length === 0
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
    return;
  }

  myListItems.innerHTML = selected
    .map((school) => {
      const fit = getFit(profileScore, school.baseline);
      return `
        <li class="my-list__item">
          <div>
            <strong>${school.name}</strong>
            <span>${school.region} · <span class="fit-text fit-text--${fit.key}">${fit.label}</span></span>
          </div>
          <button class="icon-btn" type="button" data-remove="${school.id}" aria-label="Remove ${school.name} from my list">×</button>
        </li>`;
    })
    .join("");
}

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

function resetProfile(): void {
  profileInput = null;
  profileScore = null;
  profileForm.reset();
  hideProfileError();
  try {
    localStorage.removeItem(PROFILE_KEY);
  } catch {
    // Ignore blocked storage.
  }
  renderEmptyResult();
  renderUniversities();
  renderMyList();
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

uniGrid.addEventListener("click", (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>("[data-add]");
  if (!button) return;
  const id = button.dataset.add;
  if (!id) return;
  if (selectedIds.includes(id)) selectedIds = selectedIds.filter((value) => value !== id);
  else selectedIds = [...selectedIds, id];
  store(LIST_KEY, selectedIds);
  renderUniversities();
  renderMyList();
});

myListItems.addEventListener("click", (event) => {
  const button = (event.target as Element).closest<HTMLButtonElement>("[data-remove]");
  if (!button) return;
  const id = button.dataset.remove;
  if (!id) return;
  selectedIds = selectedIds.filter((value) => value !== id);
  store(LIST_KEY, selectedIds);
  renderUniversities();
  renderMyList();
});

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

clearDataButton.addEventListener("click", () => {
  if (!window.confirm("Clear your profile, list and plan from this browser?")) return;
  try {
    localStorage.removeItem(PROFILE_KEY);
    localStorage.removeItem(LIST_KEY);
    localStorage.removeItem(PLAN_KEY);
  } catch {
    // Ignore blocked storage.
  }
  selectedIds = [];
  planState = { deadline: "", done: [] };
  planDeadline.value = "";
  resetProfile();
  renderPlan();
});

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
  for (const id of ["check", "unis", "plan"]) {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  }
}

function init(): void {
  footerYear.textContent = String(new Date().getFullYear());
  renderFilters();
  renderPlan();
  initNavHighlight();

  if (isValidProfile(storedProfile)) {
    fillProfileForm(storedProfile);
    applyProfile(storedProfile, false);
  } else {
    renderUniversities();
    renderMyList();
  }
}

init();
