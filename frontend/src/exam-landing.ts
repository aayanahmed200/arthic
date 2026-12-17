import "./legal";
import { examCountdown, loadProgress, progressCounts } from "./lib/local-progress";

/**
 * Exam landing pages: show the student's local progress for this track.
 * Progress lives in this browser only and is shared with the practice page.
 */
const note = document.querySelector<HTMLElement>("[data-exam-progress]");
const examCode = note?.dataset.examProgress ?? "";

function refreshProgress(): void {
  if (!note || !examCode) return;
  const progress = loadProgress();
  const counts = progressCounts(progress, examCode);
  const startLink = document.querySelector<HTMLAnchorElement>(".exam-landing-hero__actions a.home-button");
  const examName = examCode === "NET" ? "NUST NET" : examCode;
  const countdown = examCountdown(progress.examDates[examCode]);
  const parts: string[] = [];
  if (counts.seen > 0) {
    parts.push("You have answered " + counts.seen + " " + examName + (counts.seen === 1 ? " question" : " questions") + " in this browser." +
      (counts.wrong > 0 ? " " + counts.wrong + " ready to review in practice." : ""));
  }
  if (countdown.state === "today") {
    parts.push(examName + " is today (" + countdown.dateLabel + ").");
  } else if (countdown.state === "future") {
    parts.push(countdown.label + " until " + examName + " (" + countdown.dateLabel + ").");
  } else if (countdown.state === "past") {
    parts.push(examName + " exam date has passed (" + countdown.dateLabel + ").");
  }
  if (!parts.length) {
    note.hidden = true;
    note.textContent = "";
    return;
  }
  note.hidden = false;
  note.textContent = parts.join(" ");
  if (counts.seen > 0 && startLink?.firstChild && startLink.firstChild.nodeType === Node.TEXT_NODE) {
    startLink.firstChild.textContent = "Continue " + examName + " practice ";
  }
}

refreshProgress();
window.addEventListener("pageshow", refreshProgress);
window.addEventListener("storage", (event) => {
  if (event.key === "arthic:practice-progress:v1") refreshProgress();
});
