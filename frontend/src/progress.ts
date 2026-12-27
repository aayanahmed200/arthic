import { initCommon } from "./lib/common-init";
import { HISTORY_STORAGE_KEY, clearHistory, loadHistory } from "./lib/local-history";
import { clearProgress, loadProgress } from "./lib/local-progress";
import {
  decodeProgressBackup,
  hasSavedProgressLocally,
  readStoredProgressBackupCode,
  saveProgressBackup,
} from "./lib/progress-backup";
import {
  buildProgressReport,
  formatDuration,
  formatPace,
  type ProgressReport,
} from "./lib/progress-report";
import { shareOrSaveResultCard, scoreBand } from "./lib/result-card";

initCommon();

import "./styles/simple.css";

const EXAM_CODES = ["LCAT", "NET", "CSS", "MDCAT"] as const;
const TOPIC_LIMIT = 10;

const tabs = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-progress-tab]"));
const summary = document.querySelector<HTMLElement>("[data-progress-summary]");
const subjectsList = document.querySelector<HTMLElement>("[data-progress-subjects]");
const topicsList = document.querySelector<HTMLElement>("[data-progress-topics]");
const topicNote = document.querySelector<HTMLElement>("[data-progress-topic-note]");
const mocksList = document.querySelector<HTMLElement>("[data-progress-mocks]");
const practiceLink = document.querySelector<HTMLAnchorElement>("[data-progress-practice]");

function hasTrackData(history: ReturnType<typeof loadHistory>, code: string): boolean {
  return Object.values(history.topics).some((entry) => entry.examCode === code && entry.answered > 0)
    || history.mocks.some((mock) => mock.examCode === code);
}

const requested = (new URLSearchParams(window.location.search).get("exam") ?? "").toUpperCase();
let selectedTrack = "LCAT";
if ((EXAM_CODES as readonly string[]).includes(requested)) {
  selectedTrack = requested;
} else {
  const history = loadHistory();
  const firstWithData = EXAM_CODES.find((code) => hasTrackData(history, code));
  if (firstWithData) selectedTrack = firstWithData;
}

function element(tag: string, className = ""): HTMLElement {
  const node = document.createElement(tag);
  if (className) node.className = className;
  return node;
}

function renderEmpty(container: HTMLElement, message: string): void {
  const empty = element("p", "progress-empty");
  empty.textContent = message;
  container.replaceChildren(empty);
}

function renderStat(container: HTMLElement, label: string, value: string, note: string): void {
  const card = element("div", "progress-stat");
  const labelNode = element("span", "progress-stat__label");
  labelNode.textContent = label;
  const valueNode = element("strong", "progress-stat__value");
  valueNode.textContent = value;
  const noteNode = element("span", "progress-stat__note");
  noteNode.textContent = note;
  card.append(labelNode, valueNode, noteNode);
  container.append(card);
}

function renderRow(
  container: HTMLElement,
  name: string,
  detail: string,
  score: string,
  percent: number,
): void {
  const row = element("div", "progress-row");
  const head = element("div", "progress-row__head");
  const title = element("span", "progress-row__name");
  title.textContent = name;
  const scoreNode = element("strong", "progress-row__score");
  scoreNode.textContent = score;
  head.append(title, scoreNode);
  const detailNode = element("p", "progress-row__detail");
  detailNode.textContent = detail;
  const bar = element("div", "progress-row__bar");
  bar.setAttribute("aria-hidden", "true");
  const fill = element("span");
  fill.style.width = Math.max(0, Math.min(100, percent)) + "%";
  bar.append(fill);
  row.append(head, detailNode, bar);
  container.append(row);
}

function renderSummary(report: ProgressReport): void {
  if (!summary) return;
  summary.replaceChildren();
  renderStat(
    summary,
    "Questions answered",
    String(report.answered),
    report.answered > 0 ? "Answered questions, including mocks." : "Answer a question in practice to start.",
  );
  renderStat(
    summary,
    "Accuracy",
    report.accuracy === null ? "—" : report.accuracy + "%",
    report.answered > 0 ? report.correct + " of " + report.answered + " correct." : "No accuracy saved yet.",
  );
  renderStat(
    summary,
    "Time per question",
    report.avgTimeMs === null ? "—" : formatPace(report.avgTimeMs),
    report.avgTimeMs === null ? "Finish a mock or answer practice questions." : "From timed practice and mocks.",
  );
  renderStat(
    summary,
    "Mocks finished",
    String(report.mocks.length),
    report.mocks.length > 0 ? "Timed mocks and full mocks." : "No mocks saved yet.",
  );
}

function renderSubjects(report: ProgressReport): void {
  if (!subjectsList) return;
  subjectsList.replaceChildren();
  if (!report.subjects.length) {
    renderEmpty(subjectsList, "No subject accuracy for " + report.examName + " yet. Answer a question in practice to start.");
    return;
  }
  report.subjects.forEach((subject) => {
    const detail = subject.correct + " of " + subject.answered + " correct" +
      (subject.avgTimeMs !== null ? " · " + formatPace(subject.avgTimeMs) + " per question" : "");
    renderRow(subjectsList, subject.subjectLabel, detail, subject.accuracy + "%", subject.accuracy);
  });
}

function renderTopics(report: ProgressReport): void {
  if (!topicsList) return;
  topicsList.replaceChildren();
  if (!report.topics.length) {
    if (topicNote) topicNote.textContent = "Weakest topics show first.";
    renderEmpty(topicsList, "No topic accuracy for " + report.examName + " yet. Answer a question in practice to start.");
    return;
  }
  const shown = report.topics.slice(0, TOPIC_LIMIT);
  shown.forEach((topic) => {
    const detail = topic.subjectLabel + " · " + topic.correct + " of " + topic.answered + " correct" +
      (topic.avgTimeMs !== null ? " · " + formatPace(topic.avgTimeMs) + " per question" : "");
    renderRow(topicsList, topic.topic, detail, topic.accuracy + "%", topic.accuracy);
  });
  if (topicNote) {
    topicNote.textContent = report.totalTopics > TOPIC_LIMIT
      ? "Showing the " + TOPIC_LIMIT + " weakest of " + report.totalTopics + " topics."
      : "Weakest topics show first.";
  }
}

function renderMocks(report: ProgressReport): void {
  if (!mocksList) return;
  mocksList.replaceChildren();
  if (!report.mocks.length) {
    renderEmpty(mocksList, "No mock scores saved for " + report.examName + " yet. Finish a timed mock or a full mock in practice.");
    return;
  }
  report.mocks.forEach((mock) => {
    const parts = [mock.accuracy + "%"];
    if (mock.durationMs > 0) parts.push(formatDuration(mock.durationMs) + " total");
    if (mock.avgMs !== null) parts.push(formatPace(mock.avgMs) + " per question");
    if (mock.dateLabel) parts.push(mock.dateLabel);
    renderRow(
      mocksList,
      mock.typeLabel + " · " + report.examName,
      parts.join(" · "),
      mock.correct + " / " + mock.total,
      mock.accuracy,
    );
  });
}

function render(): void {
  const report = buildProgressReport(loadHistory(), selectedTrack);
  tabs.forEach((tab) => {
    const active = tab.dataset.progressTab === selectedTrack;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-pressed", String(active));
  });
  renderSummary(report);
  renderSubjects(report);
  renderTopics(report);
  renderMocks(report);
  if (practiceLink) {
    practiceLink.href = "/practice.html?exam=" + selectedTrack;
    practiceLink.replaceChildren("Start " + report.examName + " practice ");
    const arrow = document.createElement("span");
    arrow.setAttribute("aria-hidden", "true");
    arrow.textContent = "";
    practiceLink.append(arrow);
  }
}

function selectTrack(code: string, focus = false): void {
  selectedTrack = code;
  render();
  if (focus) {
    const tab = tabs.find((item) => item.dataset.progressTab === code);
    tab?.focus();
  }
}

tabs.forEach((tab, index) => {
  tab.addEventListener("click", () => selectTrack(tab.dataset.progressTab ?? "LCAT", false));
  tab.addEventListener("keydown", (event) => {
    let nextIndex = index;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % tabs.length;
    else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + tabs.length) % tabs.length;
    else return;
    event.preventDefault();
    const next = tabs[nextIndex];
    selectTrack(next.dataset.progressTab ?? "LCAT", true);
  });
});

render();

const shareProgress = document.querySelector<HTMLButtonElement>("[data-share-progress]");
const shareProgressStatus = document.querySelector<HTMLElement>("[data-share-progress-status]");
shareProgress?.addEventListener("click", () => {
  const report = buildProgressReport(loadHistory(), selectedTrack);
  const say = (message: string): void => {
    if (shareProgressStatus) shareProgressStatus.textContent = message;
  };
  if (report.answered === 0 && report.mocks.length === 0) {
    say("No saved results for " + report.examName + " yet. Answer a question first.");
    return;
  }

  const latestMock = report.mocks[0];
  const correct = latestMock ? latestMock.correct : report.correct;
  const total = latestMock ? latestMock.total : report.answered;
  const percent = total > 0 ? Math.round((correct / total) * 100) : 0;
  const band = scoreBand(percent);
  const kindLabel = latestMock
    ? latestMock.type === "FULL_MOCK" ? "Latest full mock" : "Latest timed mock"
    : "Practice progress";
  const weak = report.subjects
    .map((subject) => ({
      label: subject.subjectLabel,
      accuracy: subject.accuracy,
      detail: subject.correct + " of " + subject.answered + " correct",
    }))
    .filter((subject) => subject.accuracy < 100)
    .sort((a, b) => a.accuracy - b.accuracy || a.label.localeCompare(b.label))
    .slice(0, 3);
  const linkUrl = "https://www.arthic.tech/practice.html?exam=" + encodeURIComponent(selectedTrack) + "&type=READINESS";
  const shareText = "My Arthic " + report.examName + " progress: " + correct + "/" + total +
    " (" + percent + "%, " + band + ")" +
    (latestMock ? " on my latest mock" : " in practice") +
    (weak.length ? ". Weakest: " + weak.map((subject) => subject.label + " " + subject.accuracy + "%").join(", ") : "") +
    ". Try the readiness check: " + linkUrl;
  void shareOrSaveResultCard({
    examName: report.examName,
    kindLabel,
    correct,
    total,
    weakSubjects: weak,
    linkUrl,
    linkLabel: "Try the readiness check",
    shareText,
    title: "Arthic " + report.examName + " progress card",
  }, say);
});

const exportButton = document.querySelector<HTMLButtonElement>("[data-export-progress]");
const importButton = document.querySelector<HTMLButtonElement>("[data-import-progress]");
const clearLocalButton = document.querySelector<HTMLButtonElement>("[data-clear-local]");
const backupStatus = document.querySelector<HTMLElement>("[data-progress-backup-status]");
const sayBackup = (message: string): void => {
  if (backupStatus) backupStatus.textContent = message;
};
function selectTrackWithRestoredData(): void {
  const history = loadHistory();
  if (hasTrackData(history, selectedTrack)) return;
  const withData = EXAM_CODES.find((code) => hasTrackData(history, code));
  if (withData) selectedTrack = withData;
}

exportButton?.addEventListener("click", async () => {
  const code = readStoredProgressBackupCode();
  if (!code) {
    sayBackup("No saved progress in this browser to copy yet.");
    return;
  }
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(code);
      sayBackup("Progress code copied. Keep it safe.");
      return;
    }
  } catch {
    // Fall back to the visible box below.
  }
  window.prompt("Copy this progress code:", code);
  sayBackup("Copy the code in the box, then keep it safe.");
});

clearLocalButton?.addEventListener("click", () => {
  if (!window.confirm("Clear saved progress, practice history, an unfinished quiz, plan checkmarks and exam dates in this browser?")) return;
  clearProgress();
  clearHistory();
  window.localStorage.removeItem("arthic:active-session:v1");
  window.localStorage.removeItem("arthic.plan.done.v1");
  render();
  sayBackup("Local data cleared in this browser.");
});

importButton?.addEventListener("click", () => {
  const code = window.prompt("Paste your progress code:");
  if (!code) return;
  const backup = decodeProgressBackup(code);
  if (!backup) {
    sayBackup("That code is not valid. Check that you copied all of it.");
    return;
  }
  if (hasSavedProgressLocally() && !window.confirm("This browser already has saved progress. Replace it with the backup?")) {
    sayBackup("Backup not restored.");
    return;
  }
  saveProgressBackup(backup);
  selectTrackWithRestoredData();
  render();
  sayBackup("Progress restored in this browser.");
});

document.querySelector<HTMLFormElement>("[data-progress-email-form]")?.addEventListener("submit", (event) => {
  event.preventDefault();
  const form = event.currentTarget as HTMLFormElement;
  const emailInput = form.querySelector<HTMLInputElement>("input[name='email']");
  const nudgeInput = form.querySelector<HTMLInputElement>("input[name='dailyNudge']");
  const honeypotInput = form.querySelector<HTMLInputElement>("input[name='website']");
  const submitButton = form.querySelector<HTMLButtonElement>("button[type='submit']");
  const status = form.querySelector<HTMLElement>("[data-progress-email-status]");
  const say = (message: string, state = ""): void => {
    if (!status) return;
    status.textContent = message;
    status.dataset.state = state;
  };
  if (!emailInput) return;
  emailInput.value = emailInput.value.trim();
  if (!emailInput.checkValidity()) {
    emailInput.reportValidity();
    say("Enter a valid email address.", "error");
    return;
  }

  const report = buildProgressReport(loadHistory(), selectedTrack);
  if (report.answered === 0 && report.mocks.length === 0) {
    say("No saved results for " + report.examName + " yet. Answer a question first.", "error");
    return;
  }
  const latestMock = report.mocks[0];
  const weakSubjects = report.subjects
    .map((subject) => ({ label: subject.subjectLabel, accuracy: subject.accuracy }))
    .filter((subject) => subject.accuracy < 100)
    .sort((a, b) => a.accuracy - b.accuracy || a.label.localeCompare(b.label))
    .slice(0, 4);
  const localProgress = loadProgress();
  const payload = {
    action: "progress",
    email: emailInput.value,
    exam: selectedTrack,
    examDate: localProgress.examDates[selectedTrack] || undefined,
    progress: {
      answered: report.answered,
      correct: report.correct,
      mocksFinished: report.mocks.length,
      weakSubjects,
      latestMock: latestMock
        ? {
            correct: latestMock.correct,
            total: latestMock.total,
            kind: latestMock.type === "FULL_MOCK" ? "Full mock" : "Timed mock",
          }
        : null,
    },
    dailyNudge: Boolean(nudgeInput?.checked),
    website: honeypotInput?.value ?? "",
  };

  if (submitButton) submitButton.disabled = true;
  say("Sending your summary…");
  fetch("/api/subscribe", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(payload),
  })
    .then(async (response) => {
      const data = await response.json().catch(() => ({})) as { error?: unknown };
      if (!response.ok) {
        say(typeof data.error === "string" && data.error ? data.error : "The summary could not be sent. Try again shortly.", "error");
        return;
      }
      say("Summary sent to your email. You are on the updates list.", "ok");
      form.reset();
    })
    .catch(() => {
      say("Could not reach the server. Check your connection and try again.", "error");
    })
    .finally(() => {
      if (submitButton) submitButton.disabled = false;
    });
});

function restoreFromEmailLink(): void {
  const rawHash = window.location.hash.replace(/^#/, "");
  if (!rawHash) return;
  const raw = new URLSearchParams(rawHash).get("restore");
  if (!raw) return;
  const cleanUrl = window.location.pathname + window.location.search;
  const backup = decodeProgressBackup(raw);
  window.history.replaceState(null, "", cleanUrl);
  if (!backup) {
    sayBackup("That restore link is not valid or incomplete.");
    return;
  }
  if (hasSavedProgressLocally() && !window.confirm("This browser already has saved progress. Replace it with the backup from your email?")) {
    sayBackup("Backup not restored.");
    return;
  }
  saveProgressBackup(backup);
  selectTrackWithRestoredData();
  render();
  sayBackup("Progress and weak-topic history restored in this browser.");
}

restoreFromEmailLink();
window.addEventListener("pageshow", render);
window.addEventListener("storage", (event) => {
  if (event.key === HISTORY_STORAGE_KEY) render();
});
