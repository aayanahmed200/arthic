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

function selectPlan(code: string, focus = false): void {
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
    const response = await fetch("/api/study/questions", {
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
    arrow.textContent = "↗";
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
    container.replaceChildren(head, list, foot);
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
