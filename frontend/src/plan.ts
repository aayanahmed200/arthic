import { initCommon } from "./lib/common-init";
import { dueReviewIds, examCountdown, loadProgress } from "./lib/local-progress";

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

/**
 * Show the saved exam-date countdown and due-review count for every track.
 * The data is the same browser-only progress the practice page saves.
 */
function renderTrackStatus(): void {
  const progress = loadProgress();
  const now = Date.now();
  panels.forEach((panel) => {
    const code = panel.dataset.planPanel ?? "";
    if (!code) return;
    const countdownText = panel.querySelector<HTMLElement>("[data-plan-countdown]");
    if (countdownText) {
      const countdown = examCountdown(progress.examDates[code], now);
      if (countdown.state === "none") {
        countdownText.textContent = "No exam date saved yet. Set your date in practice.";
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

renderTrackStatus();
window.addEventListener("pageshow", renderTrackStatus);
window.addEventListener("storage", (event) => {
  if (event.key === "arthic:practice-progress:v1") renderTrackStatus();
});
