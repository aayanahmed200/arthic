import { initCommon } from "./lib/common-init";
import {
  dueReviewIds,
  examCountdown,
  loadProgress,
  PROGRESS_STORAGE_KEY,
  type LocalProgress,
} from "./lib/local-progress";
import {
  buildDailyPlan,
  type PlanQuestionMeta,
  type PlanTask,
} from "./lib/study-plan";

initCommon();

import "./styles/simple.css";

const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-plan-tab]"));
const panels = Array.from(document.querySelectorAll<HTMLElement>("[data-plan-panel]"));
const DONE_KEY = "arthic.plan.done.v1";
type DoneEntry = { lastDone: string; streak: number };
type DoneMap = Record<string, DoneEntry>;
let selectedPlanCode = "LCAT";

function todayKey(now = new Date()): string {
  return now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0");
}

function yesterdayKey(now = new Date()): string {
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  return todayKey(yesterday);
}

function loadDone(): DoneMap {
  try {
    const raw = window.localStorage.getItem(DONE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" ? parsed as DoneMap : {};
  } catch {
    return {};
  }
}

function markDoneToday(code: string): void {
  const done = loadDone();
  const today = todayKey();
  const entry = done[code];
  if (entry?.lastDone === today) return;
  done[code] = {
    lastDone: today,
    streak: entry?.lastDone === yesterdayKey() ? (entry.streak || 0) + 1 : 1,
  };
  try {
    window.localStorage.setItem(DONE_KEY, JSON.stringify(done));
  } catch {
    // The streak is a small extra; ignore storage errors.
  }
}

function showShareStatus(message: string): void {
  const status = document.querySelector<HTMLElement>("[data-share-plan-status]");
  if (status) status.textContent = message;
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the share sheet or a visible prompt.
  }
  return false;
}

document.querySelector<HTMLButtonElement>("[data-share-plan]")?.addEventListener("click", async () => {
  const url = window.location.origin + "/plan.html?exam=" + encodeURIComponent(selectedPlanCode);
  if (navigator.share) {
    try {
      await navigator.share({ title: "Arthic study plan", text: "My " + selectedPlanCode + " study plan on Arthic", url });
      showShareStatus("Plan shared.");
      return;
    } catch {
      // The reader closed the share sheet; try the clipboard instead.
    }
  }
  if (await copyText(url)) {
    showShareStatus("Plan link copied.");
  } else {
    showShareStatus("Copy this link: " + url);
  }
});

document.querySelector<HTMLButtonElement>("[data-email-plan]")?.addEventListener("click", () => {
  const url = window.location.origin + "/plan.html?exam=" + encodeURIComponent(selectedPlanCode);
  const examName = selectedPlanCode === "NET" ? "NUST NET" : selectedPlanCode;
  const subject = "My " + examName + " study plan on Arthic";
  const body = "My " + examName + " one-week study plan:\n\n" + url +
    "\n\nEach day shows a topic and a 10-question set. Mark the day done when you finish.";
  window.location.href = "mailto:?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
  showShareStatus("Your email app opens with the plan. Enter your own address to send it.");
});

function selectPlan(code: string, focus = false): void {
  selectedPlanCode = code;
  tabs.forEach((tab) => {
    const active = tab.dataset.planTab === code;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-pressed", String(active));
    if (active && focus) tab.focus();
  });
  panels.forEach((panel) => {
    panel.hidden = panel.dataset.planPanel !== code;
  });
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectPlan(tab.dataset.planTab ?? "LCAT", false));
  tab.addEventListener("keydown", (event) => {
    let nextIndex = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + tabs.length) % tabs.length;
    else return;
    event.preventDefault();
    const next = tabs[nextIndex];
    selectPlan(next.dataset.planTab ?? "LCAT", false);
    next.focus();
  });
});

const requested = (new URLSearchParams(window.location.search).get("exam") ?? "").toUpperCase();
const initial = tabs.some((tab) => tab.dataset.planTab === requested) ? requested : "LCAT";
selectPlan(initial);

let planQuestions = new Map<string, PlanQuestionMeta>();
let metaRequested = false;

function parsePlanMeta(payload: unknown): Map<string, PlanQuestionMeta> | null {
  if (!payload || typeof payload !== "object" || !("questions" in payload)) return null;
  const incoming = (payload as { questions?: unknown }).questions;
  if (!Array.isArray(incoming)) return null;
  const map = new Map<string, PlanQuestionMeta>();
  for (const raw of incoming) {
    if (!raw || typeof raw !== "object") continue;
    const question = raw as Record<string, unknown>;
    if (
      typeof question.id === "string" &&
      typeof question.examCode === "string" &&
      typeof question.subjectCode === "string" &&
      typeof question.topic === "string"
    ) {
      map.set(question.id, {
        id: question.id,
        examCode: question.examCode,
        subjectCode: question.subjectCode,
        topic: question.topic,
      });
    }
  }
  return map.size ? map : null;
}

async function requestPlanQuestions(): Promise<void> {
  try {
    const response = await fetch("/api/study/questions?meta=1", {
      headers: { Accept: "application/json" },
      credentials: "same-origin",
    });
    if (!response.ok) return;
    const parsed = parsePlanMeta(await response.json());
    if (parsed) planQuestions = parsed;
  } catch {
    // The plan still works without topic names; review and exam-date tasks stay.
  }
}

function ensurePlanQuestions(progress: LocalProgress): void {
  if (metaRequested || Object.keys(progress.wrong).length === 0) return;
  metaRequested = true;
  void requestPlanQuestions().then(() => renderPlan());
}

/**
 * Show the saved exam-date countdown and due-review count for every track.
 * The data is the same browser progress the practice page saves.
 */
function renderTrackStatus(progress: LocalProgress): void {
  const now = Date.now();
  panels.forEach((panel) => {
    const code = panel.dataset.planPanel ?? "";
    if (!code) return;
    const countdownText = panel.querySelector<HTMLElement>("[data-plan-countdown]");
    if (countdownText) {
      const countdown = examCountdown(progress.examDates[code], now);
      if (countdown.state === "none") {
        countdownText.textContent = "No exam date saved yet.";
      } else if (countdown.state === "today") {
        countdownText.textContent = "Exam is today (" + countdown.dateLabel + ").";
      } else if (countdown.state === "future") {
        countdownText.textContent = countdown.label + " (" + countdown.dateLabel + ").";
      } else {
        countdownText.textContent = "Exam date " + countdown.dateLabel + " has passed.";
      }
    }
    const dueText = panel.querySelector<HTMLElement>("[data-plan-due]");
    if (dueText) {
      const dueCount = dueReviewIds(progress, code, now).length;
      dueText.textContent = dueCount === 0
        ? "No reviews due now."
        : dueCount + (dueCount === 1 ? " review due now." : " reviews due now.");
    }
  });
}

function element(tag: string, className = ""): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function renderTask(task: PlanTask, index: number): HTMLLIElement {
  const item = document.createElement("li");
  item.className = "plan-task";
  const label = element("span", "plan-task__label");
  label.textContent = "Task " + (index + 1);
  const heading = element("h4");
  heading.textContent = task.title;
  const detail = element("p");
  detail.textContent = task.detail;
  const actions = element("div", "plan-task__actions");
  task.actions.forEach((action) => {
    const link = document.createElement("a");
    link.className = "home-button home-button--secondary";
    link.href = action.href;
    link.append(action.label + " ");
    const arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "";
    link.append(arrow);
    actions.append(link);
  });
  item.append(label, heading, detail, actions);
  return item;
}

function renderTodayTasks(progress: LocalProgress): void {
  const now = Date.now();
  panels.forEach((panel) => {
    const code = panel.dataset.planPanel ?? "";
    const container = panel.querySelector<HTMLElement>("[data-plan-today]");
    if (!code || !container) return;
    const plan = buildDailyPlan(code, progress, planQuestions, now);

    const head = element("div", "plan-today__head");
    const copy = element("div");
    const label = element("span", "plan-day__label");
    label.textContent = "Today";
    const title = element("h3", "plan-today__title");
    title.textContent = plan.title;
    copy.append(label, title);
    const note = element("p", "plan-today__note");
    note.textContent = plan.note;
    head.append(copy, note);

    const list = document.createElement("ol");
    list.className = "plan-today__list";
    plan.tasks.forEach((task, index) => list.append(renderTask(task, index)));

    const foot = element("p", "plan-today__foot");
    foot.textContent = plan.foot;

    const doneRow = element("div", "plan-today__done");
    const doneEntry = loadDone()[code];
    const doneToday = doneEntry?.lastDone === todayKey();
    const doneStatus = element("span", "plan-today__done-status");
    doneStatus.setAttribute("role", "status");
    if (doneToday) {
      doneStatus.textContent = "Done today. Streak: " + (doneEntry?.streak || 1) + " day" + ((doneEntry?.streak || 1) === 1 ? "" : "s") + ".";
    } else if (doneEntry?.streak) {
      doneStatus.textContent = "Current streak: " + doneEntry.streak + " day" + (doneEntry.streak === 1 ? "" : "s") + ".";
    } else {
      doneStatus.textContent = "Mark today done when you finish your tasks.";
    }
    const doneButton = document.createElement("button");
    doneButton.type = "button";
    doneButton.className = "home-button home-button--secondary";
    doneButton.textContent = doneToday ? "Done today" : "Mark today done";
    doneButton.disabled = doneToday;
    doneButton.addEventListener("click", () => {
      markDoneToday(code);
      renderPlan();
    });
    doneRow.append(doneStatus, doneButton);
    container.replaceChildren(head, list, foot, doneRow);
  });
}

function renderPlan(): void {
  const progress = loadProgress();
  renderTrackStatus(progress);
  renderTodayTasks(progress);
  ensurePlanQuestions(progress);
}

renderPlan();
window.addEventListener("pageshow", renderPlan);
window.addEventListener("storage", (event) => {
  if (event.key === PROGRESS_STORAGE_KEY) renderPlan();
});
