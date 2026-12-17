import { initCommon } from "./lib/common-init";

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
