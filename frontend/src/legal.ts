import { initCommon } from "./lib/common-init";

initCommon();

import "./styles/simple.css";

const folds = Array.from(document.querySelectorAll<HTMLDetailsElement>(".legal-fold"));
const toggle = document.querySelector<HTMLButtonElement>("[data-legal-toggle]");

if (folds.length && toggle) {
  const sync = () => {
    const allOpen = folds.every((fold) => fold.open);
    toggle.textContent = allOpen ? "Close all sections" : "Open all sections";
    toggle.setAttribute("aria-expanded", String(allOpen));
  };

  toggle.addEventListener("click", () => {
    const open = !folds.every((fold) => fold.open);
    for (const fold of folds) fold.open = open;
    sync();
  });

  for (const fold of folds) fold.addEventListener("toggle", sync);
  sync();
}

function openHashTarget(): void {
  const id = decodeURIComponent(window.location.hash.slice(1));
  if (!id) return;
  const target = document.getElementById(id);
  const fold = target?.closest<HTMLDetailsElement>(".legal-fold");
  if (fold) fold.open = true;
}

window.addEventListener("hashchange", openHashTarget);
openHashTarget();
