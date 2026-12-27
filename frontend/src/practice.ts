import type { StudyExamCode, StudyQuestionPrompt } from "./data/sample-questions";
import {
  EXAM_PATTERNS,
  checkPatternCoverage,
  patternSummary,
  selectFullMockQuestions,
  type ExamPattern,
} from "./data/exam-patterns";
import { initCommon } from "./lib/common-init";
import { readStudentToken, saveCompletedSession } from "./lib/student-session";
import { clearHistory, recordAttempt, recordMockSession } from "./lib/local-history";
import {
  clearExamDate,
  clearProgress,
  dueReviewIds,
  examCountdown,
  loadProgress,
  PROGRESS_STORAGE_KEY,
  nextReviewDueAt,
  progressCounts,
  recordAnswer,
  setExamDate,
  type LocalProgress,
} from "./lib/local-progress";
import {
  decodeProgressBackup,
  hasSavedProgressLocally,
  readStoredProgressBackupCode,
  saveProgressBackup,
} from "./lib/progress-backup";
import { track } from "./lib/telemetry";
import { OFFLINE_SAMPLES } from "./data/offline-samples";
import { shareOrSaveResultCard, scoreBand, type ResultCardInput, type ResultWeakSubject } from "./lib/result-card";

initCommon();

interface StudyOptionNote {
  key: string;
  note: string;
}

interface StudyUrduHint {
  word: string;
  urdu: string;
}

interface StudyAnswer {
  selected: string;
  correct: string;
  isCorrect: boolean;
  explanation: string;
  takeaway: string;
  optionNotes?: StudyOptionNote[];
  urduHint?: StudyUrduHint;
}

function parseOptionNotes(value: unknown): StudyOptionNote[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const notes = value.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const raw = entry as Record<string, unknown>;
    if (typeof raw.key !== "string" || typeof raw.note !== "string") return [];
    const key = raw.key.trim();
    const note = raw.note.trim();
    return key && note ? [{ key, note }] : [];
  });
  return notes.length ? notes : undefined;
}

function parseUrduHint(value: unknown): StudyUrduHint | undefined {
  if (!value || typeof value !== "object") return undefined;
  const raw = value as Record<string, unknown>;
  if (typeof raw.word !== "string" || typeof raw.urdu !== "string") return undefined;
  const word = raw.word.trim();
  const urdu = raw.urdu.trim();
  return word && urdu ? { word, urdu } : undefined;
}

interface StudyKey {
  answer: string;
  explanation: string;
  takeaway: string;
  optionNotes?: StudyOptionNote[];
  urduHint?: StudyUrduHint;
}

const SUBJECT_LABELS: Record<string, string> = {
  BIO: "Biology", CHEM: "Chemistry", PHY: "Physics", MATH: "Mathematics",
  CS: "Computer science", ENGLISH: "English", VERBAL: "Verbal reasoning",
  LOGIC: "Logical reasoning", GENERAL: "General studies", ANALYTICAL: "Analytical reasoning",
  PAKISTAN: "Pakistan studies", ECONOMICS: "Economics", INTERNATIONAL: "International relations",
  URDU: "Urdu", ISLAMIC: "Islamic studies", CIVICS: "Civics & ethics",
  GENERAL_ABILITIES: "General abilities", GENERAL_KNOWLEDGE: "General knowledge",
  ENVIRONMENT: "Environment", GEOGRAPHY: "Geography", DEVELOPMENT: "Development studies",
  SCIENCE: "General science", GOVERNANCE: "Governance",
};
const EXAM_LABELS: Record<string, string> = { MDCAT: "MDCAT", LCAT: "LCAT", NET: "NUST NET", CSS: "CSS", ALL: "All tracks" };

let QUESTION_FEED: StudyQuestionPrompt[] = [];
let QUESTION_FEED_READY: Promise<void> = Promise.resolve();
let BANK_TOTAL = 0;
let questionFeedLoading = true;
let questionFeedUnavailable = false;
// True when the board is serving the bundled questions because the API failed.
let offlineMode = false;
const OFFLINE_BY_ID = new Map(OFFLINE_SAMPLES.map((question) => [question.id, question]));
// Keys for the questions already on the board, loaded in one request, so a tap
// is marked at once instead of waiting on a round trip.
const PREFETCHED = new Map<string, StudyKey>();

async function prefetchKeys(questionList: StudyQuestionPrompt[]): Promise<void> {
  const ids = questionList
    .map((question) => question.id)
    .filter((id) => !PREFETCHED.has(id) && !OFFLINE_BY_ID.has(id));
  if (!ids.length) return;

  try {
    const response = await fetch("/api/study/check", {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ ids }),
    });
    if (!response.ok) return;
    const payload = await response.json() as { answers?: unknown };
    if (!Array.isArray(payload.answers)) return;
    for (const entry of payload.answers) {
      if (!entry || typeof entry !== "object") continue;
      const key = entry as Record<string, unknown>;
      if (typeof key.id !== "string" || typeof key.answer !== "string") continue;
      PREFETCHED.set(key.id, {
        answer: key.answer,
        explanation: typeof key.explanation === "string" ? key.explanation : "",
        takeaway: typeof key.takeaway === "string" ? key.takeaway : "",
        optionNotes: parseOptionNotes(key.optionNotes),
        urduHint: parseUrduHint(key.urduHint),
      });
    }
  } catch {
    // A failed preload only costs the round trip; the checker still answers.
  }
}

function displaySubjectCode(question: StudyQuestionPrompt): string {
  if (question.examCode === "LCAT" && ["ENGLISH", "LOGIC", "ANALYTICAL"].includes(question.subjectCode)) return "VERBAL";
  return question.subjectCode;
}

function subjectLabel(code: string): string {
  return SUBJECT_LABELS[code] ?? code;
}

async function loadQuestionFeed(examCode: string): Promise<{ questions: StudyQuestionPrompt[]; totalQuestions: number }> {
  const response = await fetch("/api/study/questions?exam=" + encodeURIComponent(examCode), {
    headers: { Accept: "application/json" },
    credentials: "same-origin",
  });
  if (!response.ok) throw new Error("Question feed request failed with " + response.status);
  const payload: unknown = await response.json();
  if (!payload || typeof payload !== "object" || !("questions" in payload)) {
    throw new Error("Question feed response was incomplete");
  }
  const incoming = (payload as { questions?: unknown }).questions;
  if (!Array.isArray(incoming) || incoming.length === 0) {
    throw new Error("Question feed was empty");
  }
  const valid = incoming.every((raw): raw is StudyQuestionPrompt => {
    if (!raw || typeof raw !== "object") return false;
    const q = raw as Partial<StudyQuestionPrompt>;
    return typeof q.id === "string" &&
      ["LCAT", "NET", "CSS", "MDCAT"].includes(String(q.examCode)) &&
      typeof q.subjectCode === "string" && typeof q.topic === "string" &&
      typeof q.prompt === "string" &&
      ["EASY", "STANDARD", "CHALLENGING"].includes(String(q.difficulty)) &&
      typeof q.sourceKind === "string" && typeof q.sourceNote === "string" &&
      Array.isArray(q.options) && q.options.length === 4 &&
      q.options.every((o) => o && typeof o.key === "string" && typeof o.text === "string");
  });
  if (!valid) throw new Error("Question feed contained invalid records");
  const totalQuestions = Number((payload as { totalQuestions?: unknown }).totalQuestions);
  return { questions: incoming, totalQuestions: Number.isFinite(totalQuestions) ? totalQuestions : 0 };
}

const root = document.querySelector<HTMLElement>("[data-study-preview]");
if (root) {
  const questionScreen = root.querySelector<HTMLElement>("[data-study-question-screen]");
  const completeScreen = root.querySelector<HTMLElement>("[data-study-complete]");
  const number = root.querySelector<HTMLElement>("[data-question-number]");
  const topic = root.querySelector<HTMLElement>("[data-question-topic]");
  const prompt = root.querySelector<HTMLElement>("[data-question-prompt]");
  const instruction = root.querySelector<HTMLElement>("[data-question-instruction]");
  const studySession = root.querySelector<HTMLElement>(".study-session");
  const boardLoading = root.querySelector<HTMLElement>("[data-board-loading]");
  const boardLoadingLabel = root.querySelector<HTMLElement>("[data-board-loading-label]");
  const optionList = root.querySelector<HTMLElement>("[data-question-options]");
  const feedback = root.querySelector<HTMLElement>("[data-question-feedback]");
  const feedbackTitle = root.querySelector<HTMLElement>("[data-feedback-title]");
  const feedbackAnswer = root.querySelector<HTMLElement>("[data-feedback-answer]");
  const feedbackPoints = root.querySelector<HTMLElement>("[data-feedback-points]");
  const feedbackNotes = root.querySelector<HTMLDetailsElement>("[data-feedback-notes]");
  const feedbackNotesList = root.querySelector<HTMLUListElement>("[data-feedback-notes-list]");
  const feedbackUrdu = root.querySelector<HTMLElement>("[data-feedback-urdu]");
  const feedbackUrduWord = root.querySelector<HTMLElement>("[data-feedback-urdu-word]");
  const feedbackUrduText = root.querySelector<HTMLElement>("[data-feedback-urdu-text]");
  const quizForm = root.querySelector<HTMLFormElement>("[data-quiz-setup]");
  const setupPanel = root.querySelector<HTMLElement>("[data-quiz-setup-panel]");
  const workspace = root.querySelector<HTMLElement>("[data-quiz-workspace]");
  const changeQuizButton = root.querySelector<HTMLButtonElement>("[data-change-quiz]");
  const examSelect = root.querySelector<HTMLSelectElement>("[data-quiz-exam]");
  const difficultySelect = root.querySelector<HTMLSelectElement>("[data-quiz-difficulty]");
  const quizStatus = root.querySelector<HTMLElement>("[data-quiz-status]");
  const sessionLength = root.querySelector<HTMLElement>("[data-session-length]");
  const startButton = root.querySelector<HTMLButtonElement>("[data-start-quiz]");
  const resumeButton = root.querySelector<HTMLButtonElement>("[data-resume-session]");
  const trackLabels = Array.from(root.querySelectorAll<HTMLElement>("[data-practice-track-label]"));
  const questionBankCount = root.querySelector<HTMLElement>("[data-question-bank-count]");
  const questionTotal = root.querySelector<HTMLElement>("[data-question-total]");
  const bankTotal = root.querySelector<HTMLElement>("[data-bank-total]");
  const bankTotalDefault = bankTotal?.textContent?.trim() || "10,000";
  const subjectFilter = root.querySelector<HTMLSelectElement>("[data-subject-filter]");
  const progressTrack = root.querySelector<HTMLElement>("[data-session-progress-track]");
  const progressFill = root.querySelector<HTMLElement>("[data-session-progress-fill]");
  const progressLabel = root.querySelector<HTMLElement>("[data-session-progress-label]");
  const previousButton = root.querySelector<HTMLButtonElement>("[data-previous-question]");
  const nextButton = root.querySelector<HTMLButtonElement>("[data-next-question]");
  const finishButton = root.querySelector<HTMLButtonElement>("[data-finish-session]");
  const completeHeading = root.querySelector<HTMLElement>("[data-complete-heading]");
  const completeLede = root.querySelector<HTMLElement>("[data-complete-lede]");
  const completeStats = root.querySelector<HTMLElement>("[data-complete-stats]");
  const reviewList = root.querySelector<HTMLElement>("[data-review-list]");
  const resetButtons = root.querySelectorAll<HTMLButtonElement>("[data-reset-session]");
  const saveSessionButton = root.querySelector<HTMLButtonElement>("[data-save-session]");
  const saveSessionStatus = root.querySelector<HTMLElement>("[data-save-session-status]");
  const backupBox = root.querySelector<HTMLElement>("[data-complete-backup]");
  const copyBackupButton = root.querySelector<HTMLButtonElement>("[data-copy-backup-code]");
  const backupForm = root.querySelector<HTMLFormElement>("[data-backup-email-form]");
  const backupStatus = root.querySelector<HTMLElement>("[data-backup-status]");
  const modeSelect = root.querySelector<HTMLSelectElement>("[data-quiz-mode]");
  const typeSelect = root.querySelector<HTMLSelectElement>("[data-quiz-type]");
  const mockTimerChip = root.querySelector<HTMLElement>("[data-mock-timer]");
  const completeEyebrow = root.querySelector<HTMLElement>("[data-complete-eyebrow]");
  const reportToggle = root.querySelector<HTMLButtonElement>("[data-report-toggle]");
  const reportPanel = root.querySelector<HTMLElement>("[data-report-panel]");
  const reportForm = root.querySelector<HTMLElement>("[data-report-form]");
  const reportDone = root.querySelector<HTMLElement>("[data-report-done]");
  const reportReasonButtons = Array.from(root.querySelectorAll<HTMLButtonElement>("[data-report-reason]"));
  const reportNote = root.querySelector<HTMLTextAreaElement>("[data-report-note]");
  const reportCancel = root.querySelector<HTMLButtonElement>("[data-report-cancel]");
  const reportSend = root.querySelector<HTMLButtonElement>("[data-report-send]");
  const reportStatus = root.querySelector<HTMLElement>("[data-report-status]");
  const readinessBox = root.querySelector<HTMLElement>("[data-readiness]");
  const readinessGrid = root.querySelector<HTMLElement>("[data-readiness-grid]");
  const readinessTitle = root.querySelector<HTMLElement>("[data-readiness-title]");
  const readinessNote = root.querySelector<HTMLElement>("[data-readiness-note]");
  const shareWhatsApp = root.querySelector<HTMLAnchorElement>("[data-share-whatsapp]");
  const progressSummary = root.querySelector<HTMLElement>("[data-progress-summary]");
  const accountNote = root.querySelector<HTMLElement>("[data-account-note]");
  const clearProgressButton = root.querySelector<HTMLButtonElement>("[data-clear-progress]");
  const practiceExportButton = root.querySelector<HTMLButtonElement>("[data-practice-export]");
  const practiceImportButton = root.querySelector<HTMLButtonElement>("[data-practice-import]");
  const practiceBackupStatus = root.querySelector<HTMLElement>("[data-practice-backup-status]");
  const questionActions = root.querySelector<HTMLElement>(".study-question__actions");
  const studyProgress = root.querySelector<HTMLElement>(".study-progress");
  const sessionHeading = root.querySelector<HTMLElement>("#study-session-heading");
  const studyLoop = root.querySelector<HTMLElement>("[data-study-loop]");
  const examDateInput = root.querySelector<HTMLInputElement>("[data-exam-date]");
  const examDateClear = root.querySelector<HTMLButtonElement>("[data-clear-exam-date]");
  const examCountdownText = root.querySelector<HTMLElement>("[data-exam-countdown]");
  const weakTopicsList = root.querySelector<HTMLElement>("[data-weak-topics]");
  const weakTopicsButton = root.querySelector<HTMLButtonElement>("[data-loop-weak]");
  const reviewNote = root.querySelector<HTMLElement>("[data-review-note]");
  const reviewButton = root.querySelector<HTMLButtonElement>("[data-loop-review]");

  const requiredElements = [
    questionScreen, completeScreen, number, topic, prompt, instruction, studySession,
    boardLoading, boardLoadingLabel, optionList, feedback, feedbackTitle, feedbackAnswer,
    feedbackPoints, quizForm, setupPanel, workspace, changeQuizButton, examSelect, difficultySelect, quizStatus, startButton,
    subjectFilter, progressTrack, progressFill, progressLabel,
    previousButton, nextButton, finishButton,
    completeHeading, completeLede, completeStats, reviewList, modeSelect, typeSelect,
  ];

  if (requiredElements.every(Boolean)) {
    type DifficultyBand = "EASY" | "STANDARD" | "CHALLENGING";
    type QuizMode = "ALL" | "MISTAKES" | "REVIEW" | "WEAK";
    type SessionType = "PRACTICE" | "MOCK" | "READINESS" | "FULL_MOCK";
    function toQuizMode(value: string | null | undefined): QuizMode {
      return value === "MISTAKES" || value === "REVIEW" || value === "WEAK" ? value : "ALL";
    }
    function toSessionType(value: string | null | undefined): SessionType {
      return value === "MOCK" || value === "READINESS" || value === "FULL_MOCK" ? value : "PRACTICE";
    }
    const EXAM_CODES = ["LCAT", "NET", "CSS", "MDCAT"] as const;
    const QUIZ_LENGTH = 10;
    const READINESS_LENGTH = 20;
    const params = new URLSearchParams(window.location.search);
    let activeExam = EXAM_CODES.includes(params.get("exam") as typeof EXAM_CODES[number])
      ? (params.get("exam") as string)
      : "";
    let activeSubject = (params.get("subject") ?? "ALL").trim().toUpperCase() || "ALL";
    let quizMode: QuizMode = toQuizMode(params.get("pool"));
    let sessionType: SessionType = toSessionType(params.get("type"));
    if (params.get("subject") || params.get("pool") || params.get("type")) {
      const more = root.querySelector<HTMLDetailsElement>("details.study-more");
      if (more) more.open = true;
    }
    let mockSubmitted = false;
    let mockTimerId: number | null = null;
    let mockDeadline = 0;
    let mockSecondsLeft = 0;
    const mockSelections = new Map<string, string>();
    const reportedIds = new Set<string>();
    let reportForQuestion: string | null = null;
    let reportOpen = false;
    let reportReason: string | null = null;
    let reportSending = false;
    let progress: LocalProgress = loadProgress();
    let questionShownAt: number | null = null;
    let sessionStartedAt = 0;
    let sessionRecorded = false;
    let isSubmitting = false;
    let isPreparingQuiz = false;
    let questionIndex = 0;
    let quizStarted = false;
    let quizFinished = false;
    // Accounts are closed until the server says otherwise. The save button is
    // hidden until then, so a student cannot land on a page that cannot help.
    let accountsOpen = false;
    let pendingOptionKey: string | null = null;
    let questions: StudyQuestionPrompt[] = [];
    const answers = new Map<string, StudyAnswer>();
    const FEED_CACHE = new Map<string, StudyQuestionPrompt[]>();
    let feedSequence = 0;
    const ACTIVE_SESSION_KEY = "arthic:active-session:v1";
    interface SavedSession {
      exam: string;
      subject: string;
      difficulty: "ALL" | DifficultyBand;
      mode: QuizMode;
      type: SessionType;
      questionIds: string[];
      questionIndex: number;
      answers: Array<[string, StudyAnswer]>;
      selections: Array<[string, string]>;
      deadline: number;
      startedAt: number;
    }
    const isTimedType = (type: SessionType): boolean => type === "MOCK" || type === "FULL_MOCK";

    function readSavedSession(): SavedSession | null {
      try {
        const raw = window.localStorage.getItem(ACTIVE_SESSION_KEY);
        if (!raw) return null;
        const data = JSON.parse(raw) as Record<string, unknown> | null;
        if (!data || typeof data !== "object" || Array.isArray(data)) return null;
        const exam = data.exam;
        if (typeof exam !== "string" || !(EXAM_CODES as readonly string[]).includes(exam)) return null;
        const ids = data.questionIds;
        if (!Array.isArray(ids) || ids.length === 0 || !ids.every((id) => typeof id === "string")) return null;
        const index = data.questionIndex;
        if (typeof index !== "number" || !Number.isInteger(index) || index < 0 || index >= ids.length) return null;
        const rawAnswers = data.answers;
        const rawSelections = data.selections;
        if (!Array.isArray(rawAnswers) || !Array.isArray(rawSelections)) return null;
        const parsedAnswers: Array<[string, StudyAnswer]> = [];
        for (const entry of rawAnswers) {
          if (!Array.isArray(entry) || entry.length !== 2 || typeof entry[0] !== "string") return null;
          const value = entry[1] as Record<string, unknown> | null;
          if (!value || typeof value !== "object") return null;
          if (typeof value.selected !== "string" || typeof value.correct !== "string" ||
            typeof value.isCorrect !== "boolean" || typeof value.explanation !== "string" ||
            typeof value.takeaway !== "string") return null;
          const answer: StudyAnswer = {
            selected: value.selected, correct: value.correct, isCorrect: value.isCorrect,
            explanation: value.explanation, takeaway: value.takeaway,
          };
          const notes = parseOptionNotes(value.optionNotes);
          if (notes) answer.optionNotes = notes;
          const hint = parseUrduHint(value.urduHint);
          if (hint) answer.urduHint = hint;
          parsedAnswers.push([entry[0], answer]);
        }
        const parsedSelections: Array<[string, string]> = [];
        for (const entry of rawSelections) {
          if (!Array.isArray(entry) || entry.length !== 2 || typeof entry[0] !== "string" || typeof entry[1] !== "string") return null;
          parsedSelections.push([entry[0], entry[1]]);
        }
        const type = data.type;
        if (type !== "PRACTICE" && type !== "MOCK" && type !== "READINESS" && type !== "FULL_MOCK") return null;
        const mode = data.mode === "MISTAKES" || data.mode === "REVIEW" || data.mode === "WEAK" ? data.mode : "ALL";
        const difficulty = data.difficulty === "EASY" || data.difficulty === "STANDARD" || data.difficulty === "CHALLENGING" ? data.difficulty : "ALL";
        return {
          exam,
          subject: typeof data.subject === "string" && data.subject ? data.subject : "ALL",
          difficulty,
          mode,
          type,
          questionIds: ids as string[],
          questionIndex: index,
          answers: parsedAnswers,
          selections: parsedSelections,
          deadline: typeof data.deadline === "number" && Number.isFinite(data.deadline) ? data.deadline : 0,
          startedAt: typeof data.startedAt === "number" && Number.isFinite(data.startedAt) ? data.startedAt : 0,
        };
      } catch {
        return null;
      }
    }

    function saveActiveSession(): void {
      if (!quizStarted || quizFinished || mockSubmitted || !questions.length || !activeExam) return;
      const timed = isTimedType(sessionType);
      if (timed && mockDeadline <= Date.now()) return;
      const state: SavedSession = {
        exam: activeExam,
        subject: activeSubject,
        difficulty: (difficultySelect!.value || "ALL") as SavedSession["difficulty"],
        mode: quizMode,
        type: sessionType,
        questionIds: questions.map((question) => question.id),
        questionIndex,
        answers: Array.from(answers.entries()),
        selections: Array.from(mockSelections.entries()),
        deadline: timed ? mockDeadline : 0,
        startedAt: sessionStartedAt,
      };
      try {
        window.localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(state));
      } catch {
        // The session still runs when storage is blocked.
      }
    }

    function clearSavedSession(): void {
      try {
        window.localStorage.removeItem(ACTIVE_SESSION_KEY);
      } catch {
        // Nothing to clear when storage is blocked.
      }
    }

    function refreshResumeButton(): void {
      if (!resumeButton) return;
      const saved = quizStarted ? null : readSavedSession();
      if (!saved || (isTimedType(saved.type) && saved.deadline <= Date.now())) {
        if (saved) clearSavedSession();
        resumeButton.hidden = true;
        resumeButton.textContent = "";
        return;
      }
      const done = saved.type === "PRACTICE" || saved.type === "READINESS" ? saved.answers.length : saved.selections.length;
      const kind = saved.type === "FULL_MOCK" ? "full mock" : saved.type === "MOCK" ? "timed mock" : saved.type === "READINESS" ? "readiness check" : "quiz";
      resumeButton.textContent = "Resume " + (EXAM_LABELS[saved.exam] ?? saved.exam) + " " + kind + " · " + done + " of " + saved.questionIds.length + " answered";
      resumeButton.hidden = false;
    }

    function ensureActiveFeed(): Promise<void> {
      const code = activeExam;
      if (!code) {
        QUESTION_FEED = [];
        questionFeedLoading = false;
        questionFeedUnavailable = false;
        offlineMode = false;
        return Promise.resolve();
      }
      const cached = FEED_CACHE.get(code);
      if (cached) {
        QUESTION_FEED = cached;
        questionFeedLoading = false;
        questionFeedUnavailable = false;
        offlineMode = false;
        return Promise.resolve();
      }
      const sequence = ++feedSequence;
      QUESTION_FEED = [];
      questionFeedLoading = true;
      questionFeedUnavailable = false;
      offlineMode = false;
      QUESTION_FEED_READY = loadQuestionFeed(code)
        .then((result) => {
          if (sequence !== feedSequence || activeExam !== code) return;
          FEED_CACHE.set(code, result.questions);
          QUESTION_FEED = result.questions;
          if (result.totalQuestions > 0) BANK_TOTAL = result.totalQuestions;
        })
        .catch(() => {
          if (sequence !== feedSequence || activeExam !== code) return;
          track("client_error", { kind: "feed" });
          // A network fault must not leave the board empty: fall back to the
          // bundled sample set, which is checked in the browser.
          if (OFFLINE_SAMPLES.length) {
            QUESTION_FEED = OFFLINE_SAMPLES;
            offlineMode = true;
          } else {
            questionFeedUnavailable = true;
          }
        })
        .finally(() => {
          if (sequence === feedSequence && activeExam === code) questionFeedLoading = false;
        });
      return QUESTION_FEED_READY;
    }

    function currentPattern(): ExamPattern | null {
      return (EXAM_CODES as readonly string[]).includes(activeExam)
        ? EXAM_PATTERNS[activeExam as StudyExamCode]
        : null;
    }

    // A plain visit starts on the last used exam, or LCAT, and loads question 1 at once.
    const LAST_EXAM_KEY = "arthic:last-exam:v1";
    function saveLastExam(code: string): void {
      try {
        window.localStorage.setItem(LAST_EXAM_KEY, code);
      } catch {
        // The quiz still runs when storage is blocked.
      }
    }
    if (!activeExam) {
      try {
        const saved = window.localStorage.getItem(LAST_EXAM_KEY) ?? "";
        if ((EXAM_CODES as readonly string[]).includes(saved)) activeExam = saved;
      } catch {
        // Ignore blocked storage.
      }
    }
    if (!activeExam) activeExam = "LCAT";
    // Update native selects and their custom dropdown labels before listeners bind.
    if (activeExam) {
      examSelect!.value = activeExam;
      examSelect!.dispatchEvent(new Event("change", { bubbles: true }));
    }
    typeSelect!.value = sessionType;
    typeSelect!.dispatchEvent(new Event("change", { bubbles: true }));
    modeSelect!.value = quizMode;
    modeSelect!.dispatchEvent(new Event("change", { bubbles: true }));

    function setQuizStatus(message: string, state: "info" | "error" | "loading" = "info"): void {
      quizStatus!.textContent = message;
      quizStatus!.dataset.state = state;
    }

    function fillSubjectFilter(): void {
      const available = [...new Set(QUESTION_FEED
        .filter((question) => !activeExam || question.examCode === activeExam)
        .map(displaySubjectCode))].sort();
      subjectFilter!.replaceChildren();
      const all = document.createElement("option");
      all.value = "ALL";
      all.textContent = "Any subject";
      subjectFilter!.append(all);
      available.forEach((code) => {
        const option = document.createElement("option");
        option.value = code;
        option.textContent = subjectLabel(code);
        subjectFilter!.append(option);
      });
      if (activeSubject !== "ALL" && available.length > 0 && !available.includes(activeSubject)) activeSubject = "ALL";
      subjectFilter!.value = activeSubject;
    }

    function recordSavedAttempt(question: StudyQuestionPrompt, isCorrect: boolean, timeMs?: number): void {
      recordAttempt({
        examCode: question.examCode,
        subjectCode: displaySubjectCode(question),
        topic: question.topic,
        isCorrect,
        timeMs,
      });
    }

    function elapsedQuestionMs(): number | undefined {
      if (questionShownAt === null) return undefined;
      const elapsed = Date.now() - questionShownAt;
      return elapsed > 0 ? elapsed : undefined;
    }

    function updateProgressSummary(): void {
      const hasSaved = Object.keys(progress.seen).length > 0 || Object.keys(progress.wrong).length > 0;
      if (progressSummary) {
        if (!activeExam) {
          progressSummary.textContent = readStudentToken()
            ? "Your progress syncs with your account."
            : "Your seen questions and mistakes stay on this device. No account needed.";
        } else {
          const counts = progressCounts(progress, activeExam);
          const examName = EXAM_LABELS[activeExam] ?? activeExam;
          progressSummary.textContent = counts.seen === 0
            ? "No saved progress for " + examName + " yet. Answer a question to start."
            : counts.seen + " seen · " + counts.wrong + " to review in " + examName + ".";
        }
      }
      const dueNote = root?.querySelector<HTMLElement>("[data-review-due]");
      if (dueNote) {
        const now = Date.now();
        const dueCount = activeExam
          ? dueReviewIds(progress, activeExam, now).length
          : EXAM_CODES.reduce((total, code) => total + dueReviewIds(progress, code, now).length, 0);
        dueNote.textContent = dueCount > 0
          ? dueCount + (dueCount === 1 ? " question is" : " questions are") + " due for review."
          : "";
        dueNote.hidden = dueCount === 0;
      }
      if (clearProgressButton) clearProgressButton.hidden = !hasSaved;
      renderStudyLoop();
    }

    function renderStudyLoop(): void {
      if (!studyLoop) return;
      if (!activeExam) {
        studyLoop.hidden = true;
        return;
      }
      studyLoop.hidden = false;
      const now = Date.now();
      const savedDate = progress.examDates[activeExam] ?? "";
      if (examDateInput && examDateInput.value !== savedDate) examDateInput.value = savedDate;
      if (examDateClear) examDateClear.hidden = !savedDate;
      if (examCountdownText) {
        const countdown = examCountdown(savedDate, now);
        if (countdown.state === "none") {
          examCountdownText.textContent = "No exam date saved yet. Add your date to see the countdown.";
        } else if (countdown.state === "today") {
          examCountdownText.textContent = "Exam is today (" + countdown.dateLabel + "). Good luck!";
        } else if (countdown.state === "future") {
          examCountdownText.textContent = countdown.label + " (" + countdown.dateLabel + ")";
        } else {
          examCountdownText.textContent = "Exam date " + countdown.dateLabel + " has passed. Add a new date if you have one.";
        }
      }

      const topics = weakTopicsForExam();
      if (weakTopicsList) {
        weakTopicsList.replaceChildren();
        if (questionFeedLoading) {
          const loading = document.createElement("p");
          loading.className = "study-loop__note";
          loading.textContent = "Loading your weak topics…";
          weakTopicsList.append(loading);
        } else if (!topics.length) {
          const empty = document.createElement("p");
          empty.className = "study-loop__note";
          empty.textContent = "No weak topics yet. Wrong answers will show the topics to practise here.";
          weakTopicsList.append(empty);
        } else {
          const list = document.createElement("ul");
          list.className = "study-loop__topic-list";
          topics.slice(0, 3).forEach((topic) => {
            const item = document.createElement("li");
            const name = document.createElement("span");
            name.className = "study-loop__topic-name";
            name.textContent = topic.topic;
            const count = document.createElement("span");
            count.className = "study-loop__topic-count";
            count.textContent = topic.count + " wrong";
            item.append(name, count);
            list.append(item);
          });
          weakTopicsList.append(list);
          if (topics.length > 3) {
            const more = document.createElement("p");
            more.className = "study-loop__note";
            more.textContent = "+" + (topics.length - 3) + " more weak topic" + (topics.length - 3 === 1 ? "" : "s") + " will be included.";
            weakTopicsList.append(more);
          }
        }
      }
      if (weakTopicsButton) {
        weakTopicsButton.disabled = questionFeedLoading || questionFeedUnavailable || topics.length === 0 || isPreparingQuiz || isSubmitting;
      }

      const feedIds = new Set(QUESTION_FEED.filter((question) => question.examCode === activeExam).map((question) => question.id));
      const dueCount = dueReviewIds(progress, activeExam, now).filter((questionId) => feedIds.has(questionId)).length;
      const scheduled = Object.values(progress.review).some((entry) => entry.examCode === activeExam);
      const nextAt = nextReviewDueAt(progress, activeExam, now);
      if (reviewNote) {
        if (questionFeedLoading) {
          reviewNote.textContent = "Loading your review schedule…";
        } else if (dueCount > 0) {
          reviewNote.textContent = dueCount + (dueCount === 1 ? " review is" : " reviews are") + " due now.";
        } else if (scheduled || nextAt !== null) {
          reviewNote.textContent = "No reviews due now." +
            (nextAt !== null ? " Next review " + relativeReviewTime(nextAt, now) + "." : "") +
            " Wrong answers return after 10 minutes, then 1, 3, 7, 14 and 30 days.";
        } else {
          reviewNote.textContent = "Wrong answers return for review after 10 minutes, then 1, 3, 7, 14 and 30 days.";
        }
      }
      if (reviewButton) {
        reviewButton.disabled = questionFeedLoading || questionFeedUnavailable || dueCount === 0 || isPreparingQuiz || isSubmitting;
        reviewButton.textContent = dueCount > 0 ? "Review due questions (" + dueCount + ")" : "Review due questions";
      }
    }

    function formatClock(totalSeconds: number): string {
      const safe = Math.max(0, Math.round(totalSeconds));
      const minutes = Math.floor(safe / 60);
      const seconds = safe % 60;
      return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
    }

    function stopMockTimer(): void {
      if (mockTimerId !== null) {
        window.clearInterval(mockTimerId);
        mockTimerId = null;
      }
    }

    function renderMockTimer(): void {
      if (!mockTimerChip) return;
      const visible = (sessionType === "MOCK" || sessionType === "FULL_MOCK") && quizStarted && !mockSubmitted;
      mockTimerChip.hidden = !visible;
      if (visible) {
        mockTimerChip.textContent = formatClock(mockSecondsLeft) + " left";
        const lowAt = sessionType === "FULL_MOCK" ? 300 : 60;
        mockTimerChip.dataset.low = mockSecondsLeft <= lowAt ? "true" : "false";
      }
    }

    function startMockTimer(resumeDeadline?: number): void {
      stopMockTimer();
      const pattern = sessionType === "FULL_MOCK" ? currentPattern() : null;
      const now = Date.now();
      const freshSeconds = pattern ? pattern.durationMinutes * 60 : Math.max(1, questions.length) * 60;
      mockDeadline = resumeDeadline ?? now + freshSeconds * 1000;
      mockSecondsLeft = Math.max(0, Math.ceil((mockDeadline - now) / 1000));
      renderMockTimer();
      mockTimerId = window.setInterval(() => {
        mockSecondsLeft = Math.max(0, Math.ceil((mockDeadline - Date.now()) / 1000));
        renderMockTimer();
        if (mockSecondsLeft <= 0) {
          stopMockTimer();
          void submitMock(true);
        }
      }, 250);
    }

    function isDeferred(): boolean {
      return sessionType === "MOCK" || sessionType === "READINESS" || sessionType === "FULL_MOCK";
    }

    function isReadiness(): boolean {
      return sessionType === "READINESS";
    }

    function isFullMock(): boolean {
      return sessionType === "FULL_MOCK";
    }

    function updateStartLabel(): void {
      startButton!.textContent = sessionType === "FULL_MOCK"
        ? "Start full-length mock"
        : sessionType === "MOCK"
          ? "Start timed mock"
          : sessionType === "READINESS"
            ? "Start readiness check"
            : "Start practice";
    }

    function updateFinishLabel(): void {
      finishButton!.textContent = sessionType === "FULL_MOCK"
        ? (mockSubmitted ? "Back to score" : "Submit full mock")
        : sessionType === "MOCK"
          ? (mockSubmitted ? "Back to score" : "Submit mock")
          : sessionType === "READINESS"
            ? (mockSubmitted ? "Back to results" : "Finish check")
            : "Finish quiz";
    }

    function showQuestionChrome(visible: boolean): void {
      if (questionActions) questionActions.hidden = !visible;
      if (studyProgress) studyProgress.hidden = !visible;
      if (sessionHeading) sessionHeading.textContent = visible ? "Questions" : "Review";
    }

    function renderReportUI(): void {
      if (!reportToggle) return;
      const question = quizStarted ? questions[questionIndex] : undefined;
      if (!question) {
        reportToggle.hidden = true;
        if (reportPanel) reportPanel.hidden = true;
        return;
      }
      const reported = reportedIds.has(question.id);
      reportToggle.hidden = false;
      reportToggle.textContent = reported ? "Reported" : "Report a problem";
      reportToggle.disabled = reported || reportSending;
      reportToggle.setAttribute("aria-expanded", String(reportOpen && !reported));
      if (reportPanel) reportPanel.hidden = !reportOpen;
      if (reportForm) reportForm.hidden = reported;
      if (reportDone) reportDone.hidden = !reported;
      if (reportSend) {
        reportSend.disabled = reportSending || !reportReason;
        reportSend.textContent = reportSending ? "Sending…" : "Send report";
      }
      if (reportCancel) reportCancel.disabled = reportSending;
      if (reportNote) reportNote.disabled = reportSending;
      reportReasonButtons.forEach((button) => {
        const active = button.dataset.reportReason === reportReason;
        button.classList.toggle("is-selected", active);
        button.setAttribute("aria-pressed", String(active));
        button.disabled = reportSending;
      });
    }

    function syncReportQuestion(question: StudyQuestionPrompt | undefined): void {
      const id = question?.id ?? null;
      if (id !== reportForQuestion) {
        reportForQuestion = id;
        reportOpen = false;
        reportReason = null;
        reportSending = false;
        if (reportNote) reportNote.value = "";
        if (reportStatus) {
          reportStatus.textContent = "";
          reportStatus.dataset.state = "";
        }
      }
      renderReportUI();
    }

    function setReportStatus(message: string, state: "info" | "error" = "info"): void {
      if (!reportStatus) return;
      reportStatus.textContent = message;
      reportStatus.dataset.state = state;
    }

    async function sendReport(): Promise<void> {
      const question = quizStarted ? questions[questionIndex] : undefined;
      if (!question || !reportReason || reportSending || reportedIds.has(question.id)) return;
      reportSending = true;
      setReportStatus("");
      renderReportUI();
      try {
        const response = await fetch("/api/study/check", {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            action: "report",
            questionId: question.id,
            reason: reportReason,
            note: (reportNote?.value ?? "").trim(),
            website: "",
          }),
        });
        const payload = await response.json().catch(() => ({})) as { ok?: unknown; error?: unknown };
        if (!response.ok || payload.ok !== true) {
          throw new Error(typeof payload.error === "string" && payload.error
            ? payload.error
            : "We could not send the report.");
        }
        reportSending = false;
        reportedIds.add(question.id);
        renderReportUI();
      } catch (error) {
        reportSending = false;
        renderReportUI();
        const message = error instanceof Error ? error.message : "";
        setReportStatus(
          message && !/failed to fetch|network|load failed/i.test(message)
            ? message
            : "We could not send the report. Check your connection and try again.",
          "error",
        );
      }
    }

    reportToggle?.addEventListener("click", () => {
      const question = quizStarted ? questions[questionIndex] : undefined;
      if (!question || reportSending || reportedIds.has(question.id)) return;
      reportOpen = !reportOpen;
      if (reportOpen) {
        reportReason = null;
        if (reportNote) reportNote.value = "";
        setReportStatus("");
      }
      renderReportUI();
      if (reportOpen && reportReasonButtons[0]) reportReasonButtons[0].focus();
    });
    reportReasonButtons.forEach((button) => button.addEventListener("click", () => {
      if (reportSending) return;
      reportReason = button.dataset.reportReason ?? null;
      renderReportUI();
    }));
    reportCancel?.addEventListener("click", () => {
      if (reportSending) return;
      reportOpen = false;
      reportReason = null;
      if (reportNote) reportNote.value = "";
      setReportStatus("");
      renderReportUI();
      reportToggle?.focus();
    });
    reportSend?.addEventListener("click", () => { void sendReport(); });

interface WeakTopic {
  key: string;
  topic: string;
  subject: string;
  count: number;
}

function topicKey(question: StudyQuestionPrompt): string {
  return question.subjectCode + "::" + question.topic;
}

function weakTopicsForExam(): WeakTopic[] {
  if (!activeExam) return [];
  const byId = new Map(QUESTION_FEED.map((question) => [question.id, question]));
  const topics = new Map<string, WeakTopic>();
  for (const [questionId, examCode] of Object.entries(progress.wrong)) {
    if (examCode !== activeExam) continue;
    const question = byId.get(questionId);
    if (!question) continue;
    const key = topicKey(question);
    const existing = topics.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      topics.set(key, {
        key,
        topic: question.topic,
        subject: subjectLabel(displaySubjectCode(question)),
        count: 1,
      });
    }
  }
  return [...topics.values()].sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic));
}

function emptyPoolMessage(): string {
  if (quizMode === "MISTAKES") return "No mistakes to review yet. Answer a set first, and wrong answers appear here.";
  if (quizMode === "REVIEW") return "No spaced reviews are due yet. Wrong answers return after 10 minutes, then 1, 3, 7, 14 and 30 days.";
  if (quizMode === "WEAK") return "No weak topics yet. Answer a set first, and weak topics appear here.";
  return "No questions match these settings. Try a different subject or difficulty.";
}

function relativeReviewTime(dueAt: number, now = Date.now()): string {
  const diff = Math.max(0, dueAt - now);
  const minutes = Math.ceil(diff / 60000);
  if (minutes < 60) return "in " + minutes + (minutes === 1 ? " minute" : " minutes");
  const hours = Math.ceil(minutes / 60);
  if (hours < 24) return "in " + hours + (hours === 1 ? " hour" : " hours");
  const days = Math.ceil(hours / 24);
  return "in " + days + (days === 1 ? " day" : " days");
}

function questionsForSetup(): StudyQuestionPrompt[] {
  if (sessionType === "FULL_MOCK") {
    return QUESTION_FEED.filter((question) => question.examCode === activeExam);
  }
  if (offlineMode) {
    // Offline practice uses the saved 10-question set for the chosen track.
    const examPool = QUESTION_FEED.filter((question) => question.examCode === activeExam);
    if (quizMode === "MISTAKES") return examPool.filter((question) => progress.wrong[question.id] === activeExam);
    if (quizMode === "REVIEW") {
      const now = Date.now();
      return examPool.filter((question) => {
        const entry = progress.review[question.id];
        return entry?.examCode === activeExam && entry.dueAt <= now;
      });
    }
    if (quizMode === "WEAK") {
      const weakKeys = new Set(weakTopicsForExam().map((topic) => topic.key));
      return examPool.filter((question) => weakKeys.has(topicKey(question)));
    }
    return examPool;
  }
  const weakKeys = quizMode === "WEAK" ? new Set(weakTopicsForExam().map((topic) => topic.key)) : null;
  const now = Date.now();
  const candidates = QUESTION_FEED.filter((question) => {
    const examMatches = question.examCode === activeExam;
    const subjectMatches = activeSubject === "ALL" || displaySubjectCode(question) === activeSubject;
    if (!examMatches || !subjectMatches) return false;
    if (quizMode === "MISTAKES") return progress.wrong[question.id] === activeExam;
    if (quizMode === "WEAK") return weakKeys?.has(topicKey(question)) ?? false;
    if (quizMode === "REVIEW") {
      const entry = progress.review[question.id];
      return entry?.examCode === activeExam && entry.dueAt <= now;
    }
    return true;
  });

  const selectedDifficulty = difficultySelect!.value as "ALL" | DifficultyBand;
  if (selectedDifficulty === "ALL") return candidates;
  return candidates.filter((question) => (question.difficulty ?? "STANDARD") === selectedDifficulty);
}

function updateAvailableCount(): void {
      const pattern = currentPattern();
      const coverage = pattern ? checkPatternCoverage(pattern.examCode, QUESTION_FEED) : null;
      const fullMock = sessionType === "FULL_MOCK";
      const count = questionsForSetup().length;
      const fullMockReady = Boolean(pattern && coverage?.ok && !offlineMode);
      if (fullMock) {
        questionBankCount!.textContent = questionFeedLoading
          ? "Loading the question bank"
          : questionFeedUnavailable
            ? "Question bank unavailable"
            : !activeExam || !pattern
              ? "Choose an exam to begin"
              : offlineMode
                ? "Full mock needs the full question bank"
                : coverage?.ok
                  ? pattern.paperName + " · " + pattern.totalQuestions + " questions · " + pattern.durationMinutes + " minutes"
                  : "Full mock coverage is incomplete";
        questionTotal!.textContent = pattern ? pattern.totalQuestions + " questions" : "Full mock";
      } else {
        questionBankCount!.textContent = questionFeedLoading
          ? "Loading the question bank"
          : questionFeedUnavailable
            ? "Question bank unavailable"
            : offlineMode
              ? activeExam ? "Offline sample: " + count + " questions available" : "Choose an exam to begin"
              : activeExam ? count + (count === 1 ? " matching question available" : " matching questions available") : "Choose an exam to begin";
        questionTotal!.textContent = (sessionType === "READINESS" ? READINESS_LENGTH : QUIZ_LENGTH) + " questions";
      }
      if (!quizStarted) {
        if (questionFeedLoading) {
          setQuizStatus("Loading practice questions…", "loading");
        } else if (questionFeedUnavailable) {
          setQuizStatus("Practice questions are unavailable right now. Try again shortly.", "error");
        } else if (fullMock) {
          if (!activeExam || !pattern || !coverage) {
            setQuizStatus("Choose an exam to start a full-length mock.", "info");
          } else if (offlineMode) {
            setQuizStatus("A full-length mock needs the complete question bank. Reconnect and reload to start one.", "error");
          } else if (!coverage.ok) {
            setQuizStatus("This exam's bank cannot fill its full mock yet. " + coverage.missing.join("; "), "error");
          } else {
            setQuizStatus(
              pattern.paperName + ": " + pattern.totalQuestions + " questions in " + pattern.durationMinutes + " minutes. " +
              patternSummary(pattern) + ". Subject, difficulty and pool filters do not apply. " + pattern.note,
              "info",
            );
          }
        } else if (sessionType === "MOCK") {
          const setSize = Math.min(QUIZ_LENGTH, count);
          setQuizStatus(activeExam
            ? count === 0
              ? emptyPoolMessage()
              : "Timed mock: " + setSize + (setSize === 1 ? " question in 1 minute." : " questions in " + setSize + " minutes.") + " Score and review appear at the end."
            : "Choose an exam to start a timed mock.", "info");
        } else if (sessionType === "READINESS") {
          const setSize = Math.min(READINESS_LENGTH, count);
          setQuizStatus(activeExam
            ? count === 0
              ? emptyPoolMessage()
              : "Readiness check: " + setSize + " mixed questions across subjects. An estimated score band per subject appears at the end."
            : "Choose an exam to start a readiness check.", "info");
        } else if (quizMode === "MISTAKES") {
          setQuizStatus(activeExam
            ? count === 0
              ? "No mistakes to review yet. Answer a set first, and wrong answers appear here."
              : count + (count === 1 ? " mistake" : " mistakes") + " ready to review. A practice session contains up to 10 questions."
            : "Choose an exam to practise only your mistakes.", "info");
        } else if (quizMode === "REVIEW") {
          setQuizStatus(activeExam
            ? count === 0
              ? emptyPoolMessage()
              : count + (count === 1 ? " review" : " reviews") + " due now. A practice session contains up to 10 questions."
            : "Choose an exam to review wrong answers at spaced times.", "info");
        } else if (quizMode === "WEAK") {
          setQuizStatus(activeExam
            ? count === 0
              ? emptyPoolMessage()
              : count + (count === 1 ? " weak-topic question" : " weak-topic questions") + " ready to practise. A practice session contains up to 10 questions."
            : "Choose an exam to practise your weak topics.", "info");
        } else if (offlineMode) {
          setQuizStatus(activeExam
            ? "The question bank could not be reached. You can try " + count + " offline sample questions now."
            : "Choose an exam to try the offline sample questions.", "info");
        } else {
          setQuizStatus(activeExam
            ? (count === 1 ? "1 question matches these settings." : count + " questions match these settings.") + " A practice session contains up to 10 questions."
            : "Choose an exam to see matching questions.");
        }
      }
      if (bankTotal) bankTotal.textContent = questionFeedLoading ? "…" : questionFeedUnavailable ? "—" : offlineMode ? bankTotalDefault : (BANK_TOTAL || Number(bankTotalDefault.replace(/[^0-9]/g, "")) || QUESTION_FEED.length).toLocaleString("en-US");
      startButton!.disabled = questionFeedLoading || questionFeedUnavailable ||
        !activeExam || (fullMock ? !fullMockReady : count === 0) || isPreparingQuiz || isSubmitting;
    }

    function getCounts() {
      if (isDeferred() && quizStarted && !mockSubmitted) {
        const picked = questions.filter((question) => mockSelections.has(question.id)).length;
        return { answered: picked, correct: 0, incorrect: 0, total: questions.length };
      }
      const completed = questions.map((question) => answers.get(question.id))
        .filter((answer): answer is StudyAnswer => Boolean(answer));
      const correct = completed.filter((answer) => answer.isCorrect).length;
      return { answered: completed.length, correct, incorrect: completed.length - correct, total: questions.length };
    }

    function weakSubjectsForResult(): ResultWeakSubject[] {
      const stats = new Map<string, { label: string; correct: number; total: number }>();
      if (sessionType === "FULL_MOCK") {
        const pattern = currentPattern();
        pattern?.sections.forEach((section) => {
          const sectionQuestions = questions.filter((question) => section.subjectCodes.includes(question.subjectCode));
          if (!sectionQuestions.length) return;
          const correct = sectionQuestions.filter((question) => answers.get(question.id)?.isCorrect).length;
          stats.set(section.label, { label: section.label, correct, total: sectionQuestions.length });
        });
      } else {
        questions.forEach((question) => {
          const code = displaySubjectCode(question);
          if (!stats.has(code)) stats.set(code, { label: subjectLabel(code), correct: 0, total: 0 });
          const entry = stats.get(code)!;
          entry.total += 1;
          if (answers.get(question.id)?.isCorrect) entry.correct += 1;
        });
      }
      return Array.from(stats.values())
        .map((entry) => ({
          label: entry.label,
          accuracy: entry.total ? Math.round((entry.correct / entry.total) * 100) : 0,
          detail: entry.correct + " of " + entry.total + " correct",
        }))
        .sort((a, b) => a.accuracy - b.accuracy || a.label.localeCompare(b.label));
    }

    function resultCardInputForCurrent(): ResultCardInput {
      const counts = getCounts();
      const isFull = sessionType === "FULL_MOCK";
      const isMock = sessionType === "MOCK";
      const isCheck = isReadiness();
      const examName = EXAM_LABELS[activeExam] ?? activeExam;
      const kindLabel = isFull ? "Full mock result" : isMock ? "Timed mock result" : isCheck ? "Readiness check" : "Practice quiz result";
      const percent = counts.total > 0 ? Math.round((counts.correct / counts.total) * 100) : 0;
      const weak = weakSubjectsForResult().filter((subject) => subject.accuracy < 100).slice(0, 3);
      const linkUrl = "https://www.arthic.tech/practice.html?exam=" + encodeURIComponent(activeExam) + "&type=READINESS";
      const label = isFull ? "full mock" : isMock ? "timed mock" : isCheck ? "readiness check" : "practice quiz";
      const band = scoreBand(percent);
      const shareText = "I scored " + counts.correct + "/" + counts.total + " (" + percent + "%, " + band + ") on Arthic " + examName + " " + label +
        (weak.length ? ". Weakest: " + weak.map((subject) => subject.label + " " + subject.accuracy + "%").join(", ") : "") +
        ". Try the readiness check: " + linkUrl;
      return {
        examName,
        kindLabel,
        correct: counts.correct,
        total: counts.total,
        weakSubjects: weak,
        linkUrl,
        linkLabel: "Try the readiness check",
        shareText,
        title: "Arthic " + examName + " " + kindLabel,
      };
    }

    function updateProgress(): void {
      const counts = getCounts();
      const displayTotal = counts.total || (isFullMock() ? (currentPattern()?.totalQuestions ?? QUIZ_LENGTH) : isReadiness() ? READINESS_LENGTH : QUIZ_LENGTH);
      const percent = counts.total ? Math.round((counts.answered / counts.total) * 100) : 0;
      progressFill!.style.width = percent + "%";
      progressTrack!.setAttribute("aria-valuenow", String(counts.answered));
      progressTrack!.setAttribute("aria-valuemax", String(displayTotal));
      progressLabel!.textContent = counts.total
        ? counts.answered + " of " + counts.total + " answered"
        : "Progress appears when your quiz starts";
      questionTotal!.textContent = displayTotal === 1 ? "1 question" : displayTotal + " questions";
    }

    function renderReviewExtras(notes: StudyOptionNote[] | undefined, urduHint: StudyUrduHint | undefined): void {
      if (feedbackNotes && feedbackNotesList) {
        const hasNotes = Boolean(notes && notes.length);
        feedbackNotes.hidden = !hasNotes;
        feedbackNotes.open = false;
        feedbackNotesList.replaceChildren();
        if (hasNotes) {
          notes!.forEach((entry) => {
            const item = document.createElement("li");
            const key = document.createElement("strong");
            key.textContent = entry.key;
            item.append(key, " — " + entry.note);
            feedbackNotesList.append(item);
          });
        }
      }
      if (feedbackUrdu && feedbackUrduWord && feedbackUrduText) {
        const hasHint = Boolean(urduHint && urduHint.word && urduHint.urdu);
        feedbackUrdu.hidden = !hasHint;
        feedbackUrduWord.textContent = hasHint ? urduHint!.word : "";
        feedbackUrduText.textContent = hasHint ? urduHint!.urdu : "";
      }
    }

    function explanationText(explanation: string | undefined): string {
      return (explanation ?? "").split(/\n+/).map((part) => part.trim()).filter(Boolean).join(" ");
    }

    function renderExplanation(answer: StudyAnswer): void {
      feedback!.dataset.result = answer.isCorrect ? "correct" : "incorrect";
      feedbackTitle!.textContent = answer.isCorrect ? "Correct" : "Incorrect";
      feedbackAnswer!.textContent = "Answer: " + answer.correct;
      feedbackPoints!.textContent = explanationText(answer.explanation);
      renderReviewExtras(answer.optionNotes, answer.urduHint);
      feedback!.hidden = false;
    }

    function renderOptions(question: StudyQuestionPrompt, savedAnswer?: StudyAnswer, mockActive = false, revealKey?: string): void {
      optionList!.replaceChildren();
      const picked = mockSelections.get(question.id);
      question.options.forEach((option) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "study-option";
        const key = document.createElement("span");
        key.className = "study-option__key";
        key.setAttribute("aria-hidden", "true");
        key.textContent = option.key;
        const text = document.createElement("span");
        text.className = "study-option__text";
        text.textContent = option.text;
        button.append(key, text);
        const isPicked = mockActive ? picked === option.key : Boolean(savedAnswer && option.key === savedAnswer.selected);
        button.setAttribute("role", "radio");
        button.setAttribute("aria-checked", String(isPicked));
        if (savedAnswer) {
          button.disabled = true;
          if (option.key === savedAnswer.correct) {
            button.classList.add("is-correct");
            button.setAttribute("aria-label", "Correct answer: " + option.text);
            const mark = document.createElement("span");
            mark.className = "study-option__mark";
            mark.setAttribute("aria-hidden", "true");
            mark.textContent = "✓ Correct";
            button.append(mark);
          } else if (option.key === savedAnswer.selected && !savedAnswer.isCorrect) {
            button.classList.add("is-incorrect");
            const mark = document.createElement("span");
            mark.className = "study-option__mark";
            mark.setAttribute("aria-hidden", "true");
            mark.textContent = "✗ Your answer";
            button.append(mark);
          }
        } else if (mockActive) {
          button.disabled = isSubmitting;
          if (isPicked) {
            button.classList.add("is-selected");
            const mark = document.createElement("span");
            mark.className = "study-option__mark";
            mark.textContent = "Selected";
            button.append(mark);
          }
          button.addEventListener("click", () => selectMockOption(question, option.key));
        } else if (revealKey) {
          button.disabled = true;
          if (option.key === revealKey) {
            button.classList.add("is-correct");
            button.setAttribute("aria-label", "Correct answer: " + option.text);
            const mark = document.createElement("span");
            mark.className = "study-option__mark";
            mark.setAttribute("aria-hidden", "true");
            mark.textContent = "✓ Correct";
            button.append(mark);
          }
        } else {
          button.disabled = isSubmitting;
          if (isSubmitting && option.key === pendingOptionKey) button.classList.add("is-pending");
          button.addEventListener("click", () => { void submitAnswer(question, option.key); });
        }
        optionList!.append(button);
      });
    }

    function renderReveal(question: StudyQuestionPrompt, correctKey: string): void {
      const key = keyFor(question);
      feedback!.dataset.result = "incorrect";
      feedbackTitle!.textContent = "Not answered";
      feedbackAnswer!.textContent = "Answer: " + correctKey;
      feedbackPoints!.textContent = explanationText(key?.explanation);
      renderReviewExtras(key?.optionNotes, key?.urduHint);
      feedback!.hidden = false;
    }

    function renderQuestion(moveFocus = false): void {
      const question = questions[questionIndex];
      if (!question) return;
      const savedAnswer = answers.get(question.id);
      const mockActive = isDeferred() && quizStarted && !mockSubmitted;
      const revealKey = !savedAnswer && isDeferred() && mockSubmitted ? keyFor(question)?.answer : undefined;
      if (!savedAnswer && !isDeferred()) questionShownAt = Date.now();
      else questionShownAt = null;
      number!.textContent = "Question " + (questionIndex + 1) + " of " + questions.length;
      topic!.textContent = question.topic;
      prompt!.textContent = question.prompt;
      instruction!.textContent = savedAnswer
        ? "Answer checked. The correct choice is highlighted in green; an incorrect selection is marked red."
        : mockActive
          ? sessionType === "FULL_MOCK"
            ? "Choose one answer. You can change it before you submit the full mock."
            : sessionType === "MOCK"
              ? "Choose one answer. You can change it before you submit the mock."
              : "Choose one answer. You can change it before you finish the check."
          : revealKey
            ? sessionType === "FULL_MOCK"
              ? "Not answered in this full mock. The correct choice is highlighted in green."
              : sessionType === "MOCK"
                ? "Not answered in this mock. The correct choice is highlighted in green."
                : "Not answered in this check. The correct choice is highlighted in green."
            : question.instruction;
      feedback!.hidden = !savedAnswer && !revealKey;
      feedbackPoints!.replaceChildren();
      if (savedAnswer) renderExplanation(savedAnswer);
      else if (revealKey) renderReveal(question, revealKey);
      renderOptions(question, savedAnswer, mockActive, revealKey);
      previousButton!.disabled = questionIndex === 0 || isSubmitting;
      nextButton!.disabled = questionIndex >= questions.length - 1 || isSubmitting;
      finishButton!.disabled = isSubmitting || questions.length === 0;
      updateProgress();
      syncReportQuestion(question);
      if (moveFocus) prompt!.focus();
    }

    /**
     * The key that came with the question. It makes a tap instant: no spinner,
     * no round trip. Only a question without a key falls back to the checker.
     */
    function keyFor(question: StudyQuestionPrompt): StudyKey | undefined {
      const offline = OFFLINE_BY_ID.get(question.id);
      if (offline) {
        return {
          answer: offline.answer,
          explanation: offline.explanation,
          takeaway: offline.takeaway,
        };
      }

      if (
        typeof question.answer === "string" &&
        question.answer &&
        question.options.some((option) => option.key === question.answer)
      ) {
        return {
          answer: question.answer,
          explanation: question.explanation ?? "",
          takeaway: question.takeaway ?? "",
        };
      }

      const prefetched = PREFETCHED.get(question.id);
      if (prefetched) return prefetched;

      return undefined;
    }

    function selectMockOption(question: StudyQuestionPrompt, optionKey: string): void {
      if (isSubmitting || mockSubmitted) return;
      mockSelections.set(question.id, optionKey);
      renderOptions(question, undefined, true);
      updateProgress();
      saveActiveSession();
    }

    async function checkOnServer(question: StudyQuestionPrompt, optionKey: string): Promise<StudyAnswer | null> {
      try {
        const response = await fetch("/api/study/check", {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ questionId: question.id, selectedOption: optionKey }),
        });
        if (!response.ok) return null;
        const result = await response.json() as {
          questionId?: unknown; selectedOption?: unknown; correctOption?: unknown;
          isCorrect?: unknown; explanation?: unknown; takeaway?: unknown;
          optionNotes?: unknown; urduHint?: unknown;
        };
        if (
          result.questionId !== question.id || result.selectedOption !== optionKey ||
          typeof result.correctOption !== "string" || typeof result.isCorrect !== "boolean" ||
          typeof result.explanation !== "string" || typeof result.takeaway !== "string" ||
          !question.options.some((option) => option.key === result.correctOption)
        ) return null;
        return {
          selected: optionKey, correct: result.correctOption, isCorrect: result.isCorrect,
          explanation: result.explanation, takeaway: result.takeaway,
          optionNotes: parseOptionNotes(result.optionNotes), urduHint: parseUrduHint(result.urduHint),
        };
      } catch {
        return null;
      }
    }

    async function submitMock(auto = false): Promise<void> {
      if (!isDeferred() || mockSubmitted || isSubmitting || !questions.length) return;
      const unanswered = questions.length - mockSelections.size;
      if (!auto && unanswered > 0) {
        const label = isFullMock() ? "full mock" : "mock";
        const ask = unanswered === 1
          ? "1 question has no answer. Submit the " + label + " now?"
          : unanswered + " questions have no answer. Submit the " + label + " now?";
        if (!window.confirm(ask)) return;
      }
      stopMockTimer();
      isSubmitting = true;
      finishButton!.disabled = true;
      await prefetchKeys(questions);
      for (const question of questions) {
        const optionKey = mockSelections.get(question.id);
        if (!optionKey) continue;
        const known = keyFor(question);
        const marked: StudyAnswer | null = known
          ? {
              selected: optionKey,
              correct: known.answer,
              isCorrect: known.answer === optionKey,
              explanation: known.explanation,
              takeaway: known.takeaway,
              optionNotes: known.optionNotes,
              urduHint: known.urduHint,
            }
          : await checkOnServer(question, optionKey);
        if (!marked) continue;
        answers.set(question.id, marked);
        progress = recordAnswer(progress, question.id, question.examCode, marked.isCorrect);
        recordSavedAttempt(question, marked.isCorrect);
      }
      updateProgressSummary();
      isSubmitting = false;
      mockSubmitted = true;
      finishButton!.disabled = false;
      updateFinishLabel();
      renderMockTimer();
      showComplete();
    }

    async function submitAnswer(question: StudyQuestionPrompt, optionKey: string): Promise<void> {
      if (isDeferred() || isSubmitting || answers.has(question.id)) return;

      const known = keyFor(question);
      if (known) {
        const isCorrect = known.answer === optionKey;
        answers.set(question.id, {
          selected: optionKey,
          correct: known.answer,
          isCorrect,
          explanation: known.explanation,
          takeaway: known.takeaway,
          optionNotes: known.optionNotes,
          urduHint: known.urduHint,
        });
        recordSavedAttempt(question, isCorrect, elapsedQuestionMs());
        progress = recordAnswer(progress, question.id, question.examCode, isCorrect);
        updateProgressSummary();
        track("practice_answer", { exam: activeExam, correct: isCorrect });
        pendingOptionKey = null;
        renderQuestion();
        saveActiveSession();
        return;
      }

      isSubmitting = true;
      pendingOptionKey = optionKey;
      feedback!.dataset.result = "pending";
      feedbackTitle!.textContent = "Checking…";
      feedbackAnswer!.textContent = "";
      feedbackPoints!.textContent = "";
      if (feedbackNotes) feedbackNotes.hidden = true;
      if (feedbackUrdu) feedbackUrdu.hidden = true;
      feedback!.hidden = false;
      renderOptions(question);
      previousButton!.disabled = true;
      nextButton!.disabled = true;
      finishButton!.disabled = true;
      try {
        let response: Response | null = null;
        let lastError: unknown = null;
        for (let attempt = 0; attempt < 3; attempt += 1) {
          try {
            response = await fetch("/api/study/check", {
              method: "POST",
              headers: { Accept: "application/json", "Content-Type": "application/json" },
              credentials: "same-origin",
              body: JSON.stringify({ questionId: question.id, selectedOption: optionKey }),
            });
            // Client errors will not fix themselves. Server and network errors retry.
            if (response.ok || response.status < 500) break;
            lastError = new Error("Answer check failed with " + response.status);
          } catch (error) {
            lastError = error;
          }
          if (attempt < 2) {
            feedbackTitle!.textContent = "Connection lost — retrying…";
            feedbackPoints!.textContent = "Keep this page open. We will try again.";
            await new Promise((resolve) => window.setTimeout(resolve, 800 * 2 ** attempt));
          }
        }
        if (!response) throw lastError ?? new Error("Answer check failed");
        if (!response.ok) throw new Error("Answer check failed with " + response.status);
        const result = await response.json() as {
          questionId?: unknown; selectedOption?: unknown; correctOption?: unknown;
          isCorrect?: unknown; explanation?: unknown; takeaway?: unknown;
          optionNotes?: unknown; urduHint?: unknown;
        };
        if (
          result.questionId !== question.id || result.selectedOption !== optionKey ||
          typeof result.correctOption !== "string" || typeof result.isCorrect !== "boolean" ||
          typeof result.explanation !== "string" || typeof result.takeaway !== "string" ||
          !question.options.some((option) => option.key === result.correctOption)
        ) throw new Error("The answer checker returned an invalid response");

        answers.set(question.id, {
          selected: optionKey, correct: result.correctOption, isCorrect: result.isCorrect,
          explanation: result.explanation, takeaway: result.takeaway,
          optionNotes: parseOptionNotes(result.optionNotes), urduHint: parseUrduHint(result.urduHint),
        });
        recordSavedAttempt(question, result.isCorrect, elapsedQuestionMs());
        progress = recordAnswer(progress, question.id, question.examCode, result.isCorrect);
        updateProgressSummary();
        track("practice_answer", { exam: activeExam, correct: result.isCorrect });
        isSubmitting = false;
        pendingOptionKey = null;
        renderQuestion();
        saveActiveSession();
      } catch {
        isSubmitting = false;
        pendingOptionKey = null;
        feedback!.dataset.result = "error";
        feedbackTitle!.textContent = "Not checked";
        feedbackAnswer!.textContent = "";
        feedbackPoints!.textContent = "Could not check this answer. Choose an option again.";
        if (feedbackNotes) feedbackNotes.hidden = true;
        if (feedbackUrdu) feedbackUrdu.hidden = true;
        feedback!.hidden = false;
        renderOptions(questions[questionIndex]);
        previousButton!.disabled = questionIndex === 0;
        nextButton!.disabled = questionIndex >= questions.length - 1;
        finishButton!.disabled = questions.length === 0;
      }
    }

    function goToQuestion(index: number): void {
      if (isSubmitting || index < 0 || index >= questions.length) return;
      questionIndex = index;
      questionScreen!.hidden = false;
      completeScreen!.hidden = true;
      showQuestionChrome(true);
      renderQuestion(true);
      saveActiveSession();
    }

    function sessionSubject(): string {
      if (activeSubject && activeSubject !== "ALL") return activeSubject;
      const codes = [...new Set(questions.map(displaySubjectCode))];
      return codes.length === 1 ? codes[0] : "MIXED";
    }

    function setSaveNote(message: string, state: "info" | "ok" | "error" = "info"): void {
      if (!saveSessionStatus) return;
      saveSessionStatus.textContent = message;
      saveSessionStatus.dataset.state = state;
    }

    function renderAccountNote(): void {
      if (!accountNote) return;
      if (!accountsOpen) {
        accountNote.hidden = true;
        accountNote.textContent = "";
        return;
      }
      accountNote.hidden = false;
      if (readStudentToken()) {
        accountNote.textContent = "Signed in. Your progress, exam dates and due reviews sync across devices.";
        return;
      }
      const link = document.createElement("a");
      link.href = "/signin.html";
      link.textContent = "Sign in";
      accountNote.replaceChildren(link, " to sync your progress, exam dates and due reviews across devices.");
    }

    /** The button asks for a sign-in when there is none, and saves when there is. */
    function updateSaveAction(): void {
      if (!saveSessionButton) return;
      if (!accountsOpen) {
        saveSessionButton.hidden = true;
        setSaveNote("");
        return;
      }
      saveSessionButton.hidden = false;
      saveSessionButton.textContent = readStudentToken() ? "Save this session" : "Sign in to save this session";
      saveSessionButton.disabled = false;
    }

    async function loadAccountStatus(): Promise<void> {
      try {
        const response = await fetch("/api/student/status", {
          headers: { Accept: "application/json" },
          credentials: "same-origin",
        });
        if (!response.ok) return;
        const payload = await response.json() as { accountsOpen?: unknown };
        accountsOpen = payload.accountsOpen === true;
      } catch {
        // No answer means closed: nothing is offered that cannot work.
        accountsOpen = false;
      }
      updateSaveAction();
      renderAccountNote();
    }

    async function saveSession(): Promise<void> {
      if (!saveSessionButton || !accountsOpen) return;
      const counts = getCounts();
      if (!counts.answered) {
        setSaveNote("Answer one question before you save this session.", "error");
        return;
      }
      if (!readStudentToken()) {
        window.location.assign("/signin.html");
        return;
      }

      const picked = questions
        .map((question) => ({ question, answer: answers.get(question.id) }))
        .filter((entry): entry is { question: StudyQuestionPrompt; answer: StudyAnswer } =>
          Boolean(entry.answer));

      saveSessionButton.disabled = true;
      setSaveNote("Saving this session…");
      const result = await saveCompletedSession({
        examCode: activeExam,
        subjectCode: sessionSubject(),
        // Only what was picked goes up. The server works out the score.
        answers: picked.map((entry) => ({
          questionId: entry.question.id,
          selectedOption: entry.answer.selected,
        })),
      });

      if (result.ok) {
        saveSessionButton.textContent = "Session saved";
        setSaveNote("Saved to your practice history.", "ok");
        track("practice_save", { exam: activeExam, answered: picked.length });
        return;
      }

      if (result.code === "signed-out") {
        updateSaveAction();
        setSaveNote(result.error, "error");
        return;
      }

      saveSessionButton.disabled = false;
      setSaveNote(result.error, "error");
    }

    saveSessionButton?.addEventListener("click", () => { void saveSession(); });

    function setBackupNote(message: string, state = ""): void {
      if (!backupStatus) return;
      backupStatus.textContent = message;
      backupStatus.dataset.state = state;
    }

    copyBackupButton?.addEventListener("click", () => {
      void (async () => {
        const code = readStoredProgressBackupCode();
        if (!code) {
          setBackupNote("No saved progress in this browser to copy yet.", "error");
          return;
        }
        try {
          if (navigator.clipboard?.writeText) {
            await navigator.clipboard.writeText(code);
            setBackupNote("Backup code copied. Paste it under Use a saved code on the progress page.", "ok");
            return;
          }
        } catch {
          // Fall back to the prompt box below.
        }
        window.prompt("Copy this backup code:", code);
        setBackupNote("Copy the code in the box, then keep it safe.", "ok");
      })();
    });

    backupForm?.addEventListener("submit", (event) => {
      event.preventDefault();
      const form = event.currentTarget as HTMLFormElement;
      const emailInput = form.querySelector<HTMLInputElement>("input[name='email']");
      const honeypotInput = form.querySelector<HTMLInputElement>("input[name='website']");
      const submitButton = form.querySelector<HTMLButtonElement>("button[type='submit']");
      if (!emailInput) return;
      emailInput.value = emailInput.value.trim();
      if (!emailInput.checkValidity()) {
        emailInput.reportValidity();
        setBackupNote("Enter a valid email address.", "error");
        return;
      }
      const code = readStoredProgressBackupCode();
      if (!code) {
        setBackupNote("No saved progress in this browser to back up yet. Answer a question first.", "error");
        return;
      }

      if (submitButton) submitButton.disabled = true;
      setBackupNote("Sending your backup…");
      fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          action: "backup",
          email: emailInput.value,
          code,
          website: honeypotInput?.value ?? "",
        }),
      })
        .then(async (response) => {
          const data = await response.json().catch(() => ({})) as { error?: unknown };
          if (!response.ok) {
            setBackupNote(
              typeof data.error === "string" && data.error ? data.error : "The backup email could not be sent. Try again shortly.",
              "error",
            );
            return;
          }
          setBackupNote("Restore link and code sent to " + emailInput.value + ".", "ok");
          form.reset();
        })
        .catch(() => {
          setBackupNote("Could not reach the server. Check your connection and try again.", "error");
        })
        .finally(() => {
          if (submitButton) submitButton.disabled = false;
        });
    });

    function showComplete(): void {
      if (isSubmitting || !questions.length) return;
      quizFinished = true;
      clearSavedSession();
      refreshResumeButton();
      questionScreen!.hidden = true;
      completeScreen!.hidden = false;
      showQuestionChrome(false);
      setSaveNote("");
      updateSaveAction();
      const counts = getCounts();
      if (backupBox) backupBox.hidden = counts.answered === 0;
      setBackupNote("");
      const isMock = sessionType === "MOCK";
      const isCheck = isReadiness();
      const isFull = sessionType === "FULL_MOCK";
      const pattern = isFull ? currentPattern() : null;
      if ((isMock || isFull) && !sessionRecorded) {
        sessionRecorded = true;
        recordMockSession({
          examCode: activeExam,
          type: isFull ? "FULL_MOCK" : "MOCK",
          correct: counts.correct,
          total: counts.total,
          answered: counts.answered,
          durationMs: sessionStartedAt > 0 ? Math.max(0, Date.now() - sessionStartedAt) : 0,
        });
      }
      resetButtons.forEach((button) => {
        button.textContent = isFull ? "Try another full mock" : isCheck ? "Try another check" : isMock ? "Try another mock" : "Try another 10 questions";
      });
      track("practice_finish", {
        answered: counts.answered,
        total: counts.total,
        mode: isFull ? "full_mock" : isMock ? "mock" : isCheck ? "readiness" : "practice",
      });
      const percent = counts.answered ? Math.round((counts.correct / counts.answered) * 100) : 0;
      if (completeEyebrow) completeEyebrow.textContent = isFull ? "Full mock review" : isMock ? "Mock review" : isCheck ? "Readiness review" : "Quiz review";
      let stats: [string, string][];
      if (isMock || isCheck || isFull) {
        const scorePercent = counts.total ? Math.round((counts.correct / counts.total) * 100) : 0;
        completeHeading!.textContent = isFull ? "Full mock complete." : isMock ? "Mock complete." : "Readiness check complete.";
        completeLede!.textContent = "You scored " + counts.correct + " out of " + counts.total +
          " (" + scorePercent + "%)." +
          (isCheck ? " Here is an estimated score band for each subject." : "") +
          (isFull && pattern ? " This paper followed the " + pattern.paperName + " pattern (" + pattern.totalQuestions + " questions in " + pattern.durationMinutes + " minutes)." : "") +
          " Arthic scores +1 for a correct answer and 0 for a wrong answer; a blank scores 0." +
          " Select any question to review its answer and explanation.";
        stats = [
          ["Score", counts.correct + " / " + counts.total],
          ["Correct", String(counts.correct)],
          ["Incorrect", String(counts.incorrect)],
          ["Unanswered", String(counts.total - counts.answered)],
        ];
      } else {
        completeHeading!.textContent = counts.answered === counts.total ? "Quiz complete." : "Your quiz review.";
        completeLede!.textContent = counts.answered + " of " + counts.total +
          " questions answered. Select any question to review its explanation or continue an unfinished question.";
        stats = [
          ["Answered", counts.answered + " / " + counts.total],
          ["Correct", String(counts.correct)],
          ["Needs review", String(counts.incorrect)],
          ["Accuracy", counts.answered ? percent + "%" : "—"],
        ];
      }
      completeStats!.replaceChildren();
      stats.forEach(([label, value]) => {
        const card = document.createElement("div");
        card.className = "study-complete__stat";
        const name = document.createElement("span");
        name.textContent = label;
        const amount = document.createElement("strong");
        amount.textContent = value;
        card.append(name, amount);
        completeStats!.append(card);
      });
      if (readinessBox) readinessBox.hidden = !(isCheck || isFull);
      if (readinessTitle) readinessTitle.textContent = isFull ? "Score by section" : "Rough readiness by subject";
      if (readinessNote) {
        readinessNote.textContent = isFull
          ? "Correct answers by section for this full mock. It is a practice score, not a predicted exam result."
          : "This is a rough guide from one short check. It is not a predicted exam score.";
      }
      if (readinessGrid) {
        readinessGrid.replaceChildren();
        if (isFull && pattern) {
          pattern.sections.forEach((section) => {
            const sectionQuestions = questions.filter((question) => section.subjectCodes.includes(question.subjectCode));
            const total = sectionQuestions.length;
            const correct = sectionQuestions.filter((question) => answers.get(question.id)?.isCorrect).length;
            const pct = total ? Math.round((correct / total) * 100) : 0;
            const card = document.createElement("div");
            card.className = "study-readiness__card";
            card.dataset.level = pct >= 80 ? "strong" : pct >= 50 ? "mid" : "low";
            const name = document.createElement("span");
            name.className = "study-readiness__subject";
            name.textContent = section.label;
            const badge = document.createElement("strong");
            badge.className = "study-readiness__level";
            badge.textContent = correct + " / " + total;
            const detail = document.createElement("span");
            detail.className = "study-readiness__detail";
            detail.textContent = pct + "% correct in this section";
            card.append(name, badge, detail);
            readinessGrid.append(card);
          });
        } else if (isCheck) {
          const bySubject = new Map<string, { total: number; correct: number }>();
          questions.forEach((question) => {
            const code = displaySubjectCode(question);
            if (!bySubject.has(code)) bySubject.set(code, { total: 0, correct: 0 });
            const entry = bySubject.get(code)!;
            entry.total += 1;
            if (answers.get(question.id)?.isCorrect) entry.correct += 1;
          });
          Array.from(bySubject.entries())
            .sort((a, b) => subjectLabel(a[0]).localeCompare(subjectLabel(b[0])))
            .forEach(([code, entry]) => {
              const pct = entry.total ? Math.round((entry.correct / entry.total) * 100) : 0;
              const level = pct >= 80 ? "Strong" : pct >= 50 ? "Getting there" : "Needs work";
              const card = document.createElement("div");
              card.className = "study-readiness__card";
              card.dataset.level = pct >= 80 ? "strong" : pct >= 50 ? "mid" : "low";
              const name = document.createElement("span");
              name.className = "study-readiness__subject";
              name.textContent = subjectLabel(code);
              const badge = document.createElement("strong");
              badge.className = "study-readiness__level";
              badge.textContent = level;
              const detail = document.createElement("span");
              detail.className = "study-readiness__detail";
              detail.textContent = entry.correct + " of " + entry.total + " correct (" + pct + "%)";
              card.append(name, badge, detail);
              readinessGrid.append(card);
            });
        }
      }
      if (shareWhatsApp) {
        shareWhatsApp.href = "https://wa.me/?text=" + encodeURIComponent(resultCardInputForCurrent().shareText);
        shareWhatsApp.hidden = false;
      }
      reviewList!.replaceChildren();
      questions.forEach((question, index) => {
        const answer = answers.get(question.id);
        const row = document.createElement("button");
        row.type = "button";
        row.className = "study-review-row";
        const status = document.createElement("span");
        status.className = "study-review-row__result" +
          (answer ? (answer.isCorrect ? "" : " is-incorrect") : " is-unanswered");
        status.textContent = answer ? (answer.isCorrect ? "Correct" : "Review") : "Not answered";
        const qIndex = document.createElement("span");
        qIndex.className = "study-review-row__index";
        qIndex.textContent = String(index + 1).padStart(2, "0");
        const body = document.createElement("p");
        body.className = "study-review-row__text";
        body.textContent = answer
          ? question.topic + ": " + (answer.isCorrect ? "correct answer recorded" : "review the explanation")
          : question.topic + ": not answered yet";
        row.setAttribute("aria-label", "Open question " + (index + 1) + ", " + status.textContent);
        row.append(qIndex, body, status);
        row.addEventListener("click", () => goToQuestion(index));
        reviewList!.append(row);
      });
      updateProgress();
      completeHeading!.focus();
    }

    function clearIdleQuestion(): void {
      quizStarted = false;
      questionShownAt = null;
      stopMockTimer();
      mockSubmitted = false;
      mockSelections.clear();
      renderMockTimer();
      questions = [];
      questionIndex = 0;
      number!.textContent = "Ready when you are";
      if (sessionType === "FULL_MOCK") {
        topic!.textContent = currentPattern() ? currentPattern()!.totalQuestions + " questions · timed" : "Full-length mock";
        prompt!.textContent = "Choose an exam to start a full-length mock.";
        instruction!.textContent = "Select an exam, then start a full-length mock that follows its subject pattern.";
      } else {
        topic!.textContent = "10 questions · one at a time";
        prompt!.textContent = "Choose an exam to begin a practice session.";
        instruction!.textContent = "Select an exam, optionally narrow by subject and difficulty, then start your 10-question quiz.";
      }
      optionList!.replaceChildren();
      feedback!.hidden = true;
      previousButton!.disabled = true;
      nextButton!.disabled = true;
      finishButton!.disabled = true;
      updateProgress();
      syncReportQuestion(undefined);
    }

    function shuffle<T>(items: T[]): T[] {
      const result = [...items];
      for (let index = result.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(Math.random() * (index + 1));
        [result[index], result[swap]] = [result[swap], result[index]];
      }
      return result;
    }

    function showSessionUi(): void {
      if (sessionLength) {
        sessionLength.textContent = questions.length + (questions.length === 1 ? " question" : " questions");
      }
      setupPanel!.hidden = true;
      studySession!.hidden = false;
      workspace!.dataset.stage = "practice";
      completeScreen!.hidden = true;
      questionScreen!.hidden = false;
      showQuestionChrome(true);
      trackLabels.forEach((label) => { label.textContent = EXAM_LABELS[activeExam] ?? activeExam; });
    }

    async function resumeSavedSession(): Promise<void> {
      if (isPreparingQuiz || isSubmitting || quizStarted) return;
      const saved = readSavedSession();
      if (!saved) {
        refreshResumeButton();
        return;
      }
      const timed = isTimedType(saved.type);
      if (timed && saved.deadline <= Date.now()) {
        clearSavedSession();
        refreshResumeButton();
        setQuizStatus("The saved timed session has ended. Start a fresh session.", "info");
        return;
      }
      isPreparingQuiz = true;
      try {
        examSelect!.value = saved.exam;
        examSelect!.dispatchEvent(new Event("change", { bubbles: true }));
        await QUESTION_FEED_READY;
        activeSubject = saved.subject;
        fillSubjectFilter();
        difficultySelect!.value = saved.difficulty;
        difficultySelect!.dispatchEvent(new Event("change", { bubbles: true }));
        modeSelect!.value = saved.mode;
        modeSelect!.dispatchEvent(new Event("change", { bubbles: true }));
        typeSelect!.value = saved.type;
        typeSelect!.dispatchEvent(new Event("change", { bubbles: true }));
        const byId = new Map(QUESTION_FEED
          .filter((question) => question.examCode === activeExam)
          .map((question) => [question.id, question]));
        const restored = saved.questionIds
          .map((id) => byId.get(id))
          .filter((question): question is StudyQuestionPrompt => Boolean(question));
        if (restored.length !== saved.questionIds.length || !restored.length) {
          clearSavedSession();
          refreshResumeButton();
          setQuizStatus("That saved session is no longer available. Start a fresh session.", "error");
          return;
        }
        questions = restored;
        const restoredIds = new Set(questions.map((question) => question.id));
        answers.clear();
        saved.answers.forEach(([id, answer]) => { if (restoredIds.has(id)) answers.set(id, answer); });
        mockSelections.clear();
        saved.selections.forEach(([id, key]) => { if (restoredIds.has(id)) mockSelections.set(id, key); });
        mockSubmitted = false;
        quizFinished = false;
        questionIndex = saved.questionIndex;
        sessionStartedAt = saved.startedAt || Date.now();
        sessionRecorded = false;
        questionShownAt = null;
        quizStarted = true;
        showSessionUi();
        void prefetchKeys(questions);
        updateStartLabel();
        updateFinishLabel();
        renderQuestion();
        if (timed) startMockTimer(saved.deadline);
        else renderMockTimer();
        saveActiveSession();
        refreshResumeButton();
        setQuizStatus("Resumed your saved " + (EXAM_LABELS[activeExam] ?? activeExam) + " session.");
      } finally {
        isPreparingQuiz = false;
        boardLoading!.hidden = true;
        studySession!.removeAttribute("aria-busy");
        // Keep an error message from a failed resume visible on the setup panel.
        if (quizStarted) updateAvailableCount();
      }
    }

    async function startQuiz(): Promise<void> {
      if (isPreparingQuiz || isSubmitting || !quizForm!.reportValidity()) return;
      activeExam = examSelect!.value;
      if (EXAM_CODES.includes(activeExam as typeof EXAM_CODES[number])) saveLastExam(activeExam);
      if (!EXAM_CODES.includes(activeExam as typeof EXAM_CODES[number])) {
        examSelect!.focus();
        return;
      }
      isPreparingQuiz = true;
      startButton!.disabled = true;
      await ensureActiveFeed();
      activeSubject = subjectFilter!.value || "ALL";
      quizMode = toQuizMode(modeSelect!.value);
      sessionType = toSessionType(typeSelect!.value);
      const candidates = questionsForSetup();
      if (!candidates.length) {
        isPreparingQuiz = false;
        updateAvailableCount();
        setQuizStatus(offlineMode ? "The question bank could not be reached. Offline sample questions do not match these settings." : "No questions match those settings. Try a different subject or difficulty.", "error");
        return;
      }

      boardLoadingLabel!.textContent = "Preparing " + (EXAM_LABELS[activeExam] ?? activeExam) + " quiz";
      boardLoading!.hidden = false;
      studySession!.setAttribute("aria-busy", "true");
      setQuizStatus("Picking your questions…");
      try {
        await QUESTION_FEED_READY;
        // Refresh the candidate pool after the live feed has completed.
        const readyCandidates = questionsForSetup();
        const pool = readyCandidates.length ? readyCandidates : candidates;
        let selected: StudyQuestionPrompt[];
        if (sessionType === "FULL_MOCK") {
          const examCode = activeExam as StudyExamCode;
          const coverage = checkPatternCoverage(examCode, pool);
          if (offlineMode || !coverage.ok) {
            setQuizStatus(
              offlineMode
                ? "A full-length mock needs the complete question bank. Reconnect and reload to start one."
                : "This exam's bank cannot fill its full mock yet. " + coverage.missing.join("; "),
              "error",
            );
            return;
          }
          selected = selectFullMockQuestions(examCode, pool);
          if (selected.length !== EXAM_PATTERNS[examCode].totalQuestions) {
            setQuizStatus("This exam's bank cannot fill its full mock yet.", "error");
            return;
          }
        } else if (sessionType === "READINESS") {
          // Round-robin across subjects so a short check covers the whole track.
          const groups = new Map<string, StudyQuestionPrompt[]>();
          shuffle(pool).forEach((question) => {
            const code = displaySubjectCode(question);
            if (!groups.has(code)) groups.set(code, []);
            groups.get(code)!.push(question);
          });
          const lists = shuffle(Array.from(groups.values()));
          const picked: StudyQuestionPrompt[] = [];
          const limit = Math.min(READINESS_LENGTH, pool.length);
          for (let round = 0; picked.length < limit; round += 1) {
            let added = false;
            for (const list of lists) {
              const next = list[round];
              if (!next) continue;
              picked.push(next);
              added = true;
              if (picked.length >= limit) break;
            }
            if (!added) break;
          }
          selected = shuffle(picked);
        } else {
          let ordered = shuffle(pool);
          if (quizMode === "ALL") {
            // New questions first, then questions already seen in this browser.
            const unseen = ordered.filter((question) => !progress.seen[question.id]);
            const seen = ordered.filter((question) => Boolean(progress.seen[question.id]));
            ordered = [...unseen, ...seen];
          } else if (quizMode === "REVIEW") {
            // Oldest due review first, so nothing waits forever.
            ordered = [...pool].sort((a, b) =>
              (progress.review[a.id]?.dueAt ?? 0) - (progress.review[b.id]?.dueAt ?? 0));
          } else if (quizMode === "WEAK") {
            // Weakest topics first, then unseen questions in those topics.
            const topics = weakTopicsForExam();
            const priority = new Map(topics.map((topic, index) => [topic.key, index]));
            const shuffledOrder = new Map(ordered.map((question, index) => [question.id, index]));
            ordered.sort((a, b) => {
              const aPriority = priority.get(topicKey(a)) ?? topics.length;
              const bPriority = priority.get(topicKey(b)) ?? topics.length;
              if (aPriority !== bPriority) return aPriority - bPriority;
              const aSeen = progress.seen[a.id] ? 1 : 0;
              const bSeen = progress.seen[b.id] ? 1 : 0;
              if (aSeen !== bSeen) return aSeen - bSeen;
              return (shuffledOrder.get(a.id) ?? 0) - (shuffledOrder.get(b.id) ?? 0);
            });
          }
          selected = ordered.slice(0, QUIZ_LENGTH);
        }
        questions = selected;
        // Ask for the whole set's keys now, so the first tap is instant.
        void prefetchKeys(questions);
        mockSelections.clear();
        mockSubmitted = false;
        stopMockTimer();
        answers.clear();
        questionIndex = 0;
        sessionStartedAt = Date.now();
        sessionRecorded = false;
        questionShownAt = null;
        quizStarted = true;
        quizFinished = false;
        showSessionUi();
        renderQuestion();
        updateFinishLabel();
        if (isTimedType(sessionType)) startMockTimer();
        else renderMockTimer();
        saveActiveSession();
        refreshResumeButton();
        const chosenDifficulty = difficultySelect!.selectedOptions[0]?.textContent ?? "Mixed difficulty";
        track("practice_start", { exam: activeExam, questions: questions.length });
        setQuizStatus("Quiz ready · " + questions.length + " questions · " + chosenDifficulty + ".");
      } finally {
        boardLoading!.hidden = true;
        studySession!.removeAttribute("aria-busy");
        isPreparingQuiz = false;
        updateAvailableCount();
      }
    }

    function refreshBankCounts(): void {
      if (bankTotal) bankTotal.textContent = questionFeedUnavailable ? "—" : offlineMode ? bankTotalDefault : (BANK_TOTAL || Number(bankTotalDefault.replace(/[^0-9]/g, "")) || QUESTION_FEED.length).toLocaleString("en-US");
      updateAvailableCount();
    }

    examSelect!.addEventListener("change", () => {
      activeExam = examSelect!.value;
      if (EXAM_CODES.includes(activeExam as typeof EXAM_CODES[number])) saveLastExam(activeExam);
      activeSubject = "ALL";
      subjectFilter!.value = "ALL";
      QUESTION_FEED_READY = ensureActiveFeed();
      fillSubjectFilter();
      if (quizStarted) clearIdleQuestion();
      updateAvailableCount();
      updateProgressSummary();
      void QUESTION_FEED_READY.then(() => {
        fillSubjectFilter();
        refreshBankCounts();
        renderStudyLoop();
      });
      // Start a default mixed 10-question set as soon as an exam is picked.
      const moreDetails = root.querySelector<HTMLDetailsElement>("details.study-more");
      if (activeExam && !moreDetails?.open && workspace!.dataset.stage === "setup" && !quizStarted) {
        void startQuiz();
      }
    });
    modeSelect!.addEventListener("change", () => {
      quizMode = toQuizMode(modeSelect!.value);
      if (quizStarted) clearIdleQuestion();
      updateAvailableCount();
      updateProgressSummary();
    });
    typeSelect!.addEventListener("change", () => {
      sessionType = toSessionType(typeSelect!.value);
      clearIdleQuestion();
      updateStartLabel();
      updateAvailableCount();
    });
    clearProgressButton?.addEventListener("click", () => {
      const message = readStudentToken()
        ? "Clear saved progress, local history, review schedule and exam dates for all exams? This also clears the copy saved to your account."
        : "Clear saved progress, local history, review schedule and exam dates for all exams in this browser?";
      if (!window.confirm(message)) return;
      progress = clearProgress();
      clearHistory();
      clearSavedSession();
      refreshResumeButton();
      updateProgressSummary();
      if (!quizStarted) updateAvailableCount();
    });
    const sayPracticeBackup = (message: string): void => {
      if (practiceBackupStatus) practiceBackupStatus.textContent = message;
    };
    practiceExportButton?.addEventListener("click", async () => {
      const code = readStoredProgressBackupCode();
      if (!code) {
        sayPracticeBackup("No saved progress in this browser to copy yet.");
        return;
      }
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(code);
          sayPracticeBackup("Progress code copied. Keep it safe.");
          return;
        }
      } catch {
        // Fall back to the visible prompt.
      }
      window.prompt("Copy this progress code:", code);
      sayPracticeBackup("Copy the code in the box, then keep it safe.");
    });
    practiceImportButton?.addEventListener("click", () => {
      const code = window.prompt("Paste your progress code:");
      if (!code) return;
      const backup = decodeProgressBackup(code);
      if (!backup) {
        sayPracticeBackup("That code is not valid. Check that you copied all of it.");
        return;
      }
      if (hasSavedProgressLocally() && !window.confirm("This browser already has saved progress. Replace it with the backup?")) {
        sayPracticeBackup("Backup not restored.");
        return;
      }
      saveProgressBackup(backup);
      progress = loadProgress();
      updateProgressSummary();
      refreshResumeButton();
      sayPracticeBackup("Progress restored in this browser.");
    });
    window.addEventListener("storage", (event) => {
      if (event.key !== PROGRESS_STORAGE_KEY) return;
      progress = loadProgress();
      updateProgressSummary();
      if (!quizStarted) updateAvailableCount();
    });
    examDateInput?.addEventListener("change", () => {
      if (!activeExam) return;
      progress = examDateInput.value
        ? setExamDate(progress, activeExam, examDateInput.value)
        : clearExamDate(progress, activeExam);
      updateProgressSummary();
    });
    examDateClear?.addEventListener("click", () => {
      if (!activeExam) return;
      progress = clearExamDate(progress, activeExam);
      updateProgressSummary();
      examDateInput?.focus();
    });
    async function startLoopPool(mode: "REVIEW" | "WEAK"): Promise<void> {
      if (isPreparingQuiz || isSubmitting || !activeExam) return;
      subjectFilter!.value = "ALL";
      activeSubject = "ALL";
      subjectFilter!.dispatchEvent(new Event("change", { bubbles: true }));
      difficultySelect!.value = "ALL";
      difficultySelect!.dispatchEvent(new Event("change", { bubbles: true }));
      typeSelect!.value = "PRACTICE";
      sessionType = "PRACTICE";
      typeSelect!.dispatchEvent(new Event("change", { bubbles: true }));
      modeSelect!.value = mode;
      modeSelect!.dispatchEvent(new Event("change", { bubbles: true }));
      await startQuiz();
    }
    weakTopicsButton?.addEventListener("click", () => { void startLoopPool("WEAK"); });
    reviewButton?.addEventListener("click", () => { void startLoopPool("REVIEW"); });
    subjectFilter!.addEventListener("change", () => {
      activeSubject = subjectFilter!.value || "ALL";
      if (quizStarted) clearIdleQuestion();
      updateAvailableCount();
    });
    difficultySelect!.addEventListener("change", () => {
      if (quizStarted) clearIdleQuestion();
      updateAvailableCount();
    });
    quizForm!.addEventListener("submit", (event) => {
      event.preventDefault();
      void startQuiz();
    });
    resumeButton?.addEventListener("click", () => { void resumeSavedSession(); });

    changeQuizButton!.addEventListener("click", () => {
      if (isSubmitting || isPreparingQuiz) return;
      quizStarted = false;
      stopMockTimer();
      mockSubmitted = false;
      mockSelections.clear();
      renderMockTimer();
      setupPanel!.hidden = false;
      studySession!.hidden = true;
      workspace!.dataset.stage = "setup";
      completeScreen!.hidden = true;
      questionScreen!.hidden = false;
      setQuizStatus("Update your choices, then start a fresh session.");
      refreshResumeButton();
      updateAvailableCount();
      setupPanel!.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    previousButton!.addEventListener("click", () => goToQuestion(questionIndex - 1));
    nextButton!.addEventListener("click", () => goToQuestion(questionIndex + 1));
    finishButton!.addEventListener("click", () => {
      if (isDeferred() && !mockSubmitted) void submitMock();
      else showComplete();
    });
    resetButtons.forEach((button) => button.addEventListener("click", () => {
      if (isSubmitting) return;
      questions.forEach((question) => answers.delete(question.id));
      mockSelections.clear();
      mockSubmitted = false;
      stopMockTimer();
      questionIndex = 0;
      sessionStartedAt = Date.now();
      sessionRecorded = false;
      questionShownAt = null;
      quizFinished = false;
      completeScreen!.hidden = true;
      questionScreen!.hidden = false;
      showQuestionChrome(true);
      setSaveNote("");
      updateSaveAction();
      if ((sessionType === "MOCK" || sessionType === "FULL_MOCK") && quizStarted) startMockTimer();
      else renderMockTimer();
      updateFinishLabel();
      renderQuestion(true);
      saveActiveSession();
    }));

    // Desktop keys: A to D or 1 to 4 pick an option, Enter or N moves on.
    window.addEventListener("keydown", (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.defaultPrevented) return;
      if (setupPanel && !setupPanel.hidden) return;
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (target && target.closest("input, textarea, select, [contenteditable='true']")) return;
      const numberKeys: Record<string, string> = { "1": "A", "2": "B", "3": "C", "4": "D" };
      const letter = numberKeys[event.key] ?? event.key.toUpperCase();
      if (letter === "A" || letter === "B" || letter === "C" || letter === "D") {
        const option = Array.from(root.querySelectorAll<HTMLButtonElement>(".study-option")).find((button) =>
          !button.disabled && button.querySelector(".study-option__key")?.textContent?.trim().toUpperCase() === letter);
        if (option) {
          event.preventDefault();
          option.click();
        }
        return;
      }
      const wantsNext = event.key === "Enter" && !(target && target.matches("button, a"))
        || event.key === "n" || event.key === "N" || event.key === "ArrowRight";
      if (wantsNext) {
        if (nextButton && nextButton.offsetParent !== null && !nextButton.disabled) {
          event.preventDefault();
          nextButton.click();
        } else if (event.key === "Enter" && finishButton && finishButton.offsetParent !== null && !finishButton.disabled) {
          event.preventDefault();
          finishButton.click();
        }
      }
    });

    root.querySelector<HTMLButtonElement>("[data-share-result]")?.addEventListener("click", () => {
      const status = root.querySelector<HTMLElement>("[data-share-status]");
      const input = resultCardInputForCurrent();
      void shareOrSaveResultCard(input, (message) => {
        if (status) status.textContent = message;
      });
    });

    setupPanel!.hidden = false;
    studySession!.hidden = true;
    workspace!.dataset.stage = "setup";
    QUESTION_FEED_READY = ensureActiveFeed();
    fillSubjectFilter();
    clearIdleQuestion();
    refreshResumeButton();
    sessionType = toSessionType(typeSelect!.value);
    updateStartLabel();
    updateFinishLabel();
    updateProgressSummary();
    if (activeExam) updateAvailableCount();
    else setQuizStatus("Choose an exam to see matching questions.");
    updateProgress();
    refreshBankCounts();
    void loadAccountStatus();
    void QUESTION_FEED_READY.then(() => {
      refreshBankCounts();
      fillSubjectFilter();
      renderStudyLoop();
      // A shared practice link starts the set right away unless a session waits.
      if (activeExam && !readSavedSession()) void startQuiz();
    });
  }
}

import "./styles/simple.css";
