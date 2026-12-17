import "./legal";
import { loadProgress, progressCounts } from "./lib/local-progress";

/**
 * Exam landing pages: show the student's local progress for this track.
 * Progress lives in this browser only and is shared with the practice page.
 */
const note = document.querySelector<HTMLElement>("[data-exam-progress]");
const examCode = note?.dataset.examProgress ?? "";

function refreshProgress(): void {
  if (!note || !examCode) return;
  const counts = progressCounts(loadProgress(), examCode);
  const startLink = document.querySelector<HTMLAnchorElement>(".exam-landing-hero__actions a.home-button");
  const examName = examCode === "NET" ? "NUST NET" : examCode;
  if (counts.seen === 0) {
    note.hidden = true;
    note.textContent = "";
    return;
  }
  note.hidden = false;
  note.textContent = "You have answered " + counts.seen + " of 294 " + examName + " questions in this browser." +
    (counts.wrong > 0 ? " " + counts.wrong + " ready to review in practice." : "");
  if (startLink?.firstChild && startLink.firstChild.nodeType === Node.TEXT_NODE) {
    startLink.firstChild.textContent = "Continue " + examName + " practice ";
  }
}

refreshProgress();
window.addEventListener("pageshow", refreshProgress);
window.addEventListener("storage", (event) => {
  if (event.key === "arthic:practice-progress:v1") refreshProgress();
});
