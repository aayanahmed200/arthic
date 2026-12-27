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
  { id: "list", weeks: 12, title: "Build a balanced shortlist", detail: "Choose a mix of ambitious, target and more attainable options. Check each programme's official requirements." },
  { id: "recs", weeks: 10, title: "Speak to potential recommenders", detail: "Ask teachers early and share a short note about your interests, projects and goals." },
  { id: "draft", weeks: 8, title: "Start your personal statement", detail: "Choose one specific story or idea. Keep the writing in your own voice." },
  { id: "activities", weeks: 6, title: "Review your activities", detail: "Describe what you did, the time you committed and the impact you can genuinely explain." },
  { id: "tests", weeks: 4, title: "Check tests and documents", detail: "Confirm test dates, transcripts, subject prerequisites and requirements on official university pages." },
  { id: "forms", weeks: 2, title: "Complete application forms", detail: "Review your answers, supporting materials, names and dates before submission." },
  { id: "submit", weeks: 1, title: "Final review", detail: "Check the application portal, documents and fees. Keep a copy of your submitted materials." },
];

function loadStored<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function store(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The experience remains usable when browser storage is unavailable.
  }
}

function qs<T extends Element>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error("Missing element: " + selector);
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
const mobileMenuToggle = qs<HTMLButtonElement>("#mobile-menu-toggle");
const siteNav = qs<HTMLElement>("#site-nav");
const toast = qs<HTMLDivElement>("#toast");

const overviewScoreNumber = qs<HTMLElement>("#overview-score-number");
const overviewScoreLabel = qs<HTMLElement>("#overview-score-label");
const overviewListNumber = qs<HTMLElement>("#overview-list-number");
const overviewListLabel = qs<HTMLElement>("#overview-list-label");
const overviewPlanNumber = qs<HTMLElement>("#overview-plan-number");
const overviewPlanLabel = qs<HTMLElement>("#overview-plan-label");
const journeyProgressLabel = qs<HTMLElement>("#journey-progress-label");
const journeyProgressPercent = qs<HTMLElement>("#journey-progress-percent");
const journeyProgressBar = qs<HTMLElement>("#journey-progressbar");
const journeyProgressFill = qs<HTMLElement>("#journey-progress-fill");
const journeyNext = qs<HTMLElement>("#journey-next");
const journeyNextLink = qs<HTMLAnchorElement>("#journey-next-link");
const stepProfileStatus = qs<HTMLElement>("#step-profile-status");
const stepListStatus = qs<HTMLElement>("#step-list-status");
const stepPlanStatus = qs<HTMLElement>("#step-plan-status");

let profileInput: ProfileInput | null = null;
let profileScore: number | null = null;
let activeRegion: "All" | Region = "All";
let searchQuery = "";
let toastTimer = 0;

const storedProfile = loadStored<unknown>(PROFILE_KEY, null);

function readList(): string[] {
  const value = loadStored<unknown>(LIST_KEY, []);
  if (!Array.isArray(value)) return [];
  return value.filter((id): id is string => typeof id === "string" && UNIVERSITIES.some((school) => school.id === id));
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

function showToast(message: string): void {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 2800);
}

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
    if (control instanceof HTMLInputElement || control instanceof HTMLSelectElement) control.value = value;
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
  resultBand.className = "fit fit--" + result.bandKey;
  resultSummary.textContent = result.summary;

  resultBreakdown.innerHTML = result.breakdown.map((area) =>
    '<li class="breakdown__row">' +
      '<div class="breakdown__head"><span>' + area.label + '</span><strong>' + area.value + '/' + area.max + '</strong></div>' +
      '<progress max="' + area.max + '" value="' + area.value + '" aria-label="' + area.label + '"></progress>' +
      '<p>' + area.note + '</p>' +
    '</li>'
  ).join("");

  resultStrengths.innerHTML = result.strengths.map((item) => "<li>" + item + "</li>").join("");
  resultNext.innerHTML = result.nextSteps.map((item) => "<li>" + item + "</li>").join("");
}

function renderEmptyResult(): void {
  resultEmpty.hidden = false;
  resultBody.hidden = true;
}

function renderOverview(): void {
  const hasProfile = profileScore !== null;
  const hasList = selectedIds.length > 0;
  const hasPlan = planState.deadline !== "";
  const completedTasks = PLAN_TASKS.filter((task) => planState.done.includes(task.id)).length;
  const foundations = [hasProfile, hasList, hasPlan].filter(Boolean).length;
  const percent = Math.round((foundations / 3) * 100);

  overviewScoreNumber.textContent = hasProfile ? String(profileScore) : "—";
  overviewScoreLabel.textContent = hasProfile ? "Your profile guide score is ready." : "Start with a few details about your academics and interests.";
  overviewListNumber.textContent = String(selectedIds.length);
  overviewListLabel.textContent = hasList ? "University options saved for further research." : "Collect options that are worth exploring.";
  overviewPlanNumber.textContent = hasPlan ? completedTasks + "/" + PLAN_TASKS.length : "—";
  overviewPlanLabel.textContent = hasPlan ? "Application milestones completed." : "Add a deadline when you are ready to plan backwards.";

  journeyProgressLabel.textContent = foundations + " of 3 foundations in place";
  journeyProgressPercent.textContent = percent + "%";
  journeyProgressFill.style.width = percent + "%";
  journeyProgressBar.setAttribute("aria-valuenow", String(foundations));

  stepProfileStatus.textContent = hasProfile ? "In place" : "Not started";
  stepListStatus.textContent = hasList ? selectedIds.length + " saved" : "Not started";
  stepPlanStatus.textContent = hasPlan ? completedTasks + " of " + PLAN_TASKS.length + " done" : "Not started";
  document.querySelector('[data-journey-step="profile"]')?.classList.toggle("is-complete", hasProfile);
  document.querySelector('[data-journey-step="list"]')?.classList.toggle("is-complete", hasList);
  document.querySelector('[data-journey-step="plan"]')?.classList.toggle("is-complete", hasPlan);

  if (!hasProfile) {
    journeyNext.textContent = "Start with your profile. Everything else can follow.";
    journeyNextLink.href = "#check";
    journeyNextLink.innerHTML = 'Check my profile <span aria-hidden="true">→</span>';
  } else if (!hasList) {
    journeyNext.textContent = "Your profile has a starting point. Now explore universities that fit your goals.";
    journeyNextLink.href = "#unis";
    journeyNextLink.innerHTML = 'Explore universities <span aria-hidden="true">→</span>';
  } else if (!hasPlan) {
    journeyNext.textContent = "You have options on the table. Give your next application a timeline.";
    journeyNextLink.href = "#plan";
    journeyNextLink.innerHTML = 'Set a deadline <span aria-hidden="true">→</span>';
  } else {
    journeyNext.textContent = "Your foundations are in place. Keep moving through your checklist one milestone at a time.";
    journeyNextLink.href = "#plan";
    journeyNextLink.innerHTML = 'Continue my plan <span aria-hidden="true">→</span>';
  }
}

function applyProfile(input: ProfileInput, persist: boolean): void {
  profileInput = input;
  const result = scoreProfile(input);
  profileScore = result.total;
  renderResult(result);
  if (persist) store(PROFILE_KEY, profileInput);
  renderUniversities();
  renderMyList();
  renderOverview();
}

function universityCard(school: University): string {
  const fit = getFit(profileScore, school.baseline);
  const added = selectedIds.includes(school.id);
  return '<article class="uni-card">' +
    '<div class="uni-card__top"><span class="chip">' + school.region + '</span><span class="fit fit--' + fit.key + '" title="' + fit.text + '">' + fit.label + '</span></div>' +
    '<div><h3>' + school.name + '</h3><p class="uni-card__place">' + school.place + '</p></div>' +
    '<p class="uni-card__note">' + school.note + '</p>' +
    '<p class="uni-card__guide">Profile guide line: ' + school.baseline + '+</p>' +
    '<button class="btn btn--sm ' + (added ? "btn--added" : "btn--outline") + '" type="button" data-add="' + school.id + '" aria-pressed="' + added + '">' +
      (added ? "Saved ✓" : "Save university") +
    '</button>' +
    '</article>';
}

function renderFilters(): void {
  regionFilters.innerHTML = REGIONS.map((region) =>
    '<button class="filter-pill' + (region === activeRegion ? " is-active" : "") + '" type="button" data-region="' + region + '" aria-pressed="' + (region === activeRegion) + '">' + region + '</button>'
  ).join("");
}

function renderUniversities(): void {
  const query = searchQuery.trim().toLowerCase();
  const schools = UNIVERSITIES.filter((school) => {
    const inRegion = activeRegion === "All" || school.region === activeRegion;
    const haystack = (school.name + " " + school.place + " " + school.region + " " + school.note).toLowerCase();
    return inRegion && (query === "" || haystack.includes(query));
  });

  uniCount.textContent = schools.length + " " + (schools.length === 1 ? "university" : "universities");
  uniGrid.innerHTML = schools.length
    ? schools.map(universityCard).join("")
    : '<p class="uni-empty">No universities match that search. Try another name or region.</p>';
}

function renderMyList(): void {
  const selected = UNIVERSITIES.filter((school) => selectedIds.includes(school.id));
  const balance = getListBalance(selected, profileScore);
  listCount.textContent = String(selected.length);
  listMessage.textContent = balance.message;

  const chips = [
    { label: "Reach", count: balance.stretch, key: "stretch" },
    { label: "Target", count: balance.target, key: "target" },
    { label: "Safer guide fit", count: balance.safer, key: "safer" },
    { label: "Long shot", count: balance.long, key: "long" },
  ];

  listBalance.innerHTML = selected.length === 0 ? "" : chips.map((chip) =>
    '<li class="balance__item"><span class="fit fit--' + chip.key + '">' + chip.label + '</span><strong>' + chip.count + '</strong></li>'
  ).join("");

  if (selected.length === 0) {
    myListItems.innerHTML = "";
    renderOverview();
    return;
  }

  myListItems.innerHTML = selected.map((school) => {
    const fit = getFit(profileScore, school.baseline);
    return '<li class="my-list__item"><div><strong>' + school.name + '</strong><span>' + school.region + ' · ' + fit.label + '</span></div>' +
      '<button class="icon-btn" type="button" data-remove="' + school.id + '" aria-label="Remove ' + school.name + ' from shortlist">×</button></li>';
  }).join("");
  renderOverview();
}

function dateFromInput(value: string): Date | null {
  if (!value) return null;
  const date = new Date(value + "T00:00:00");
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

function updatePlanProgress(): void {
  const completed = PLAN_TASKS.filter((task) => planState.done.includes(task.id)).length;
  planProgress.textContent = completed + " of " + PLAN_TASKS.length + " milestones complete";
  renderOverview();
}

function renderPlan(): void {
  const deadline = dateFromInput(planState.deadline);
  if (!deadline) {
    planEmpty.hidden = false;
    planBody.hidden = true;
    renderOverview();
    return;
  }

  planEmpty.hidden = true;
  planBody.hidden = false;
  planTitle.textContent = "Deadline: " + formatDate(deadline);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const daysLeft = Math.round((deadline.getTime() - today.getTime()) / 86400000);
  if (daysLeft < 0) planCountdown.textContent = "That deadline has passed. Update the date to create a fresh plan.";
  else if (daysLeft === 0) planCountdown.textContent = "Your deadline is today.";
  else if (daysLeft < 14) planCountdown.textContent = daysLeft + " day" + (daysLeft === 1 ? "" : "s") + " left.";
  else planCountdown.textContent = Math.floor(daysLeft / 7) + " weeks left (" + daysLeft + " days).";

  planTasks.innerHTML = PLAN_TASKS.map((task) => {
    const done = planState.done.includes(task.id);
    return '<li class="plan-task' + (done ? " is-done" : "") + '">' +
      '<label class="plan-task__label"><input type="checkbox" data-task="' + task.id + '" ' + (done ? "checked" : "") + ' />' +
      '<span class="plan-task__content"><span class="plan-task__when">' + task.weeks + ' weeks before · ' + formatPlanDate(deadline, task.weeks) + '</span>' +
      '<strong>' + task.title + '</strong><span class="plan-task__detail">' + task.detail + '</span></span></label></li>';
  }).join("");

  updatePlanProgress();
}

function resetProfile(): void {
  profileInput = null;
  profileScore = null;
  profileForm.reset();
  hideProfileError();
  try {
    window.localStorage.removeItem(PROFILE_KEY);
  } catch {
    // Ignore browser storage restrictions.
  }
  renderEmptyResult();
  renderUniversities();
  renderMyList();
  renderOverview();
}

regionFilters.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const button = target.closest<HTMLButtonElement>("[data-region]");
  if (!button || !button.dataset.region) return;
  activeRegion = button.dataset.region as "All" | Region;
  renderFilters();
  renderUniversities();
});

uniSearch.addEventListener("input", () => {
  searchQuery = uniSearch.value;
  renderUniversities();
});

uniGrid.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const button = target.closest<HTMLButtonElement>("[data-add]");
  const id = button?.dataset.add;
  if (!id) return;
  if (selectedIds.includes(id)) selectedIds = selectedIds.filter((value) => value !== id);
  else selectedIds = [...selectedIds, id];
  store(LIST_KEY, selectedIds);
  renderUniversities();
  renderMyList();
  showToast(selectedIds.includes(id) ? "Saved to your shortlist." : "Removed from your shortlist.");
});

myListItems.addEventListener("click", (event) => {
  const target = event.target;
  if (!(target instanceof Element)) return;
  const button = target.closest<HTMLButtonElement>("[data-remove]");
  const id = button?.dataset.remove;
  if (!id) return;
  selectedIds = selectedIds.filter((value) => value !== id);
  store(LIST_KEY, selectedIds);
  renderUniversities();
  renderMyList();
  showToast("University removed from your shortlist.");
});

profileForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const input = readProfileForm();
  if (!input) return;
  applyProfile(input, true);
  showToast("Your profile snapshot is ready.");
  if (window.matchMedia("(max-width: 980px)").matches) {
    qs<HTMLElement>("#profile-result").scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

profileReset.addEventListener("click", () => {
  resetProfile();
  showToast("Profile answers cleared.");
});

profileSample.addEventListener("click", () => {
  hideProfileError();
  fillProfileForm(SAMPLE_PROFILE);
  applyProfile(SAMPLE_PROFILE, true);
  showToast("Example profile loaded. Explore how the guide works.");
  if (window.matchMedia("(max-width: 980px)").matches) {
    qs<HTMLElement>("#profile-result").scrollIntoView({ behavior: "smooth", block: "start" });
  }
});

planForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const deadline = planDeadline.value;
  const parsed = dateFromInput(deadline);
  if (!parsed) {
    planDeadline.focus();
    return;
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (parsed.getTime() < today.getTime()) {
    showToast("Choose a future deadline to build your plan.");
    planDeadline.focus();
    return;
  }

  const keepDone = planState.deadline === deadline ? planState.done : [];
  planState = { deadline, done: keepDone.filter((id) => PLAN_TASKS.some((task) => task.id === id)) };
  store(PLAN_KEY, planState);
  renderPlan();
  showToast("Your checklist is ready. Take it one milestone at a time.");
});

planTasks.addEventListener("change", (event) => {
  const target = event.target;
  if (!(target instanceof HTMLInputElement) || !target.dataset.task) return;
  const id = target.dataset.task;
  if (target.checked) {
    if (!planState.done.includes(id)) planState.done = [...planState.done, id];
  } else {
    planState.done = planState.done.filter((value) => value !== id);
  }
  store(PLAN_KEY, planState);
  target.closest(".plan-task")?.classList.toggle("is-done", target.checked);
  updatePlanProgress();
  if (target.checked) showToast("Milestone complete. Nice work.");
});

clearDataButton.addEventListener("click", () => {
  const confirmed = window.confirm("Clear your profile, shortlist and application plan from this browser?");
  if (!confirmed) return;
  try {
    window.localStorage.removeItem(PROFILE_KEY);
    window.localStorage.removeItem(LIST_KEY);
    window.localStorage.removeItem(PLAN_KEY);
  } catch {
    // Ignore browser storage restrictions.
  }
  selectedIds = [];
  planState = { deadline: "", done: [] };
  planDeadline.value = "";
  resetProfile();
  renderPlan();
  renderOverview();
  showToast("Your local Arthic data has been cleared.");
});

mobileMenuToggle.addEventListener("click", () => {
  const isOpen = siteNav.classList.toggle("is-open");
  mobileMenuToggle.setAttribute("aria-expanded", String(isOpen));
  mobileMenuToggle.setAttribute("aria-label", isOpen ? "Close navigation" : "Open navigation");
});

siteNav.addEventListener("click", (event) => {
  const target = event.target;
  if (target instanceof Element && target.closest("a")) {
    siteNav.classList.remove("is-open");
    mobileMenuToggle.setAttribute("aria-expanded", "false");
    mobileMenuToggle.setAttribute("aria-label", "Open navigation");
  }
});

function initNavHighlight(): void {
  if (!("IntersectionObserver" in window)) return;
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>(".site-nav a[data-nav]"));
  const setCurrent = (id: string) => {
    for (const link of links) link.classList.toggle("is-current", link.dataset.nav === id);
  };

  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.isIntersecting) setCurrent(entry.target.id);
    }
  }, { rootMargin: "-35% 0px -55% 0px" });

  ["check", "unis", "plan"].forEach((id) => {
    const section = document.getElementById(id);
    if (section) observer.observe(section);
  });
}

function init(): void {
  footerYear.textContent = String(new Date().getFullYear());
  planDeadline.value = planState.deadline;
  renderFilters();
  renderPlan();
  initNavHighlight();

  if (isValidProfile(storedProfile)) {
    fillProfileForm(storedProfile);
    applyProfile(storedProfile, false);
  } else {
    renderEmptyResult();
    renderUniversities();
    renderMyList();
    renderOverview();
  }
}

init();
