import type { StudyQuestionPrompt } from "./data/sample-questions";
import { initCommon } from "./lib/common-init";
import { readStudentToken, saveCompletedSession } from "./lib/student-session";
import { track } from "./lib/telemetry";
import { OFFLINE_SAMPLES } from "./data/offline-samples";

initCommon();

interface StudyAnswer {
  selected: string;
  correct: string;
  isCorrect: boolean;
  explanation: string;
  takeaway: string;
}

const SUBJECT_LABELS: Record<string, string> = {
  BIO: "Biology", CHEM: "Chemistry", PHY: "Physics", MATH: "Mathematics",
  CS: "Computer science", ENGLISH: "English", VERBAL: "Verbal reasoning",
  LOGIC: "Logical reasoning", GENERAL: "General studies", ANALYTICAL: "Analytical reasoning",
  PAKISTAN: "Pakistan studies", ECONOMICS: "Economics", INTERNATIONAL: "International relations",
  URDU: "Urdu", ISLAMIC: "Islamic studies", CIVICS: "Civics & ethics",
  GENERAL_ABILITIES: "General abilities", GENERAL_KNOWLEDGE: "General knowledge",
};
const EXAM_LABELS: Record<string, string> = { MDCAT: "MDCAT", LCAT: "LCAT", NET: "NUST NET", CSS: "CSS", ALL: "All tracks" };

let QUESTION_FEED: StudyQuestionPrompt[] = [];
let questionFeedLoading = true;
let questionFeedUnavailable = false;
// True when the board is serving the bundled questions because the API failed.
let offlineMode = false;
const OFFLINE_BY_ID = new Map(OFFLINE_SAMPLES.map((question) => [question.id, question]));
// Keys for the questions already on the board, loaded in one request, so a tap
// is marked at once instead of waiting on a round trip.
const PREFETCHED = new Map<string, { answer: string; explanation: string; takeaway: string }>();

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

/** A 1200x630 card in the site's palette, so a result can be shared as one image. */
function buildResultCard(input: { correct: number; total: number; exam: string }): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 1200;
  canvas.height = 630;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = "#08080a";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#ff5f2e";
  ctx.fillRect(96, 96, 56, 8);
  ctx.fillStyle = "#f7f4ee";
  ctx.font = '700 40px "DM Sans", system-ui, sans-serif';
  ctx.fillText("Arthic.", 96, 186);
  ctx.font = '700 168px "DM Sans", system-ui, sans-serif';
  ctx.fillText(input.correct + " / " + input.total, 88, 384);
  ctx.fillStyle = "#a9a49b";
  ctx.font = '500 38px "DM Sans", system-ui, sans-serif';
  ctx.fillText("correct on " + input.exam + " practice", 96, 452);
  ctx.fillStyle = "#ff5f2e";
  ctx.fillRect(96, 516, 120, 6);
  ctx.fillStyle = "#a9a49b";
  ctx.font = '500 28px "Inter", system-ui, sans-serif';
  ctx.fillText("arthic.tech", 96, 574);
  return canvas;
}

async function loadQuestionFeed(): Promise<void> {
  try {
    const response = await fetch("/api/study/questions", {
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
    QUESTION_FEED = incoming;
  } catch {
    track("client_error", { kind: "feed" });
    // A network fault must not leave the board empty: fall back to the
    // bundled sample set, which is checked in the browser.
    if (OFFLINE_SAMPLES.length) {
      QUESTION_FEED = OFFLINE_SAMPLES;
      offlineMode = true;
    } else {
      questionFeedUnavailable = true;
    }
  } finally {
    questionFeedLoading = false;
  }
}

const QUESTION_FEED_READY = loadQuestionFeed();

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
  const feedbackIcon = root.querySelector<HTMLElement>("[data-feedback-icon]");
  const feedbackPoints = root.querySelector<HTMLUListElement>("[data-feedback-points]");
  const takeaway = root.querySelector<HTMLElement>("[data-feedback-takeaway]");
  const quizForm = root.querySelector<HTMLFormElement>("[data-quiz-setup]");
  const setupPanel = root.querySelector<HTMLElement>("[data-quiz-setup-panel]");
  const workspace = root.querySelector<HTMLElement>("[data-quiz-workspace]");
  const changeQuizButton = root.querySelector<HTMLButtonElement>("[data-change-quiz]");
  const examSelect = root.querySelector<HTMLSelectElement>("[data-quiz-exam]");
  const difficultySelect = root.querySelector<HTMLSelectElement>("[data-quiz-difficulty]");
  const quizStatus = root.querySelector<HTMLElement>("[data-quiz-status]");
  const sessionLength = root.querySelector<HTMLElement>("[data-session-length]");
  const startButton = root.querySelector<HTMLButtonElement>("[data-start-quiz]");
  const trackLabels = Array.from(root.querySelectorAll<HTMLElement>("[data-practice-track-label]"));
  const questionBankCount = root.querySelector<HTMLElement>("[data-question-bank-count]");
  const questionTotal = root.querySelector<HTMLElement>("[data-question-total]");
  const bankTotal = root.querySelector<HTMLElement>("[data-bank-total]");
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

  const requiredElements = [
    questionScreen, completeScreen, number, topic, prompt, instruction, studySession,
    boardLoading, boardLoadingLabel, optionList, feedback, feedbackTitle, feedbackAnswer,
    feedbackPoints, takeaway, quizForm, setupPanel, workspace, changeQuizButton, examSelect, difficultySelect, quizStatus, startButton,
    subjectFilter, progressTrack, progressFill, progressLabel,
    previousButton, nextButton, finishButton,
    completeHeading, completeLede, completeStats, reviewList,
  ];

  if (requiredElements.every(Boolean)) {
    type DifficultyBand = "EASY" | "STANDARD" | "CHALLENGING";
    const EXAM_CODES = ["LCAT", "NET", "CSS", "MDCAT"] as const;
    const QUIZ_LENGTH = 10;
    const params = new URLSearchParams(window.location.search);
    let activeExam = EXAM_CODES.includes(params.get("exam") as typeof EXAM_CODES[number])
      ? (params.get("exam") as string)
      : "";
    let activeSubject = "ALL";
    let isSubmitting = false;
    let isPreparingQuiz = false;
    let questionIndex = 0;
    let quizStarted = false;
    // Accounts are closed until the server says otherwise. The save button is
    // hidden until then, so a student cannot land on a page that cannot help.
    let accountsOpen = false;
    let pendingOptionKey: string | null = null;
    let questions: StudyQuestionPrompt[] = [];
    const answers = new Map<string, StudyAnswer>();

    if (activeExam) examSelect!.value = activeExam;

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
      if (activeSubject !== "ALL" && !available.includes(activeSubject)) activeSubject = "ALL";
      subjectFilter!.value = activeSubject;
    }

    function difficultyLabel(level: StudyQuestionPrompt["difficulty"]): string {
  switch (level) {
    case "EASY": return "Easy";
    case "CHALLENGING": return "Challenging";
    default: return "Standard";
  }
}

function questionsForSetup(): StudyQuestionPrompt[] {
  const candidates = QUESTION_FEED.filter((question) => {
    const examMatches = question.examCode === activeExam;
    const subjectMatches = activeSubject === "ALL" || displaySubjectCode(question) === activeSubject;
    return examMatches && subjectMatches;
  });

  const selectedDifficulty = difficultySelect!.value as "ALL" | DifficultyBand;
  if (selectedDifficulty === "ALL") return candidates;
  return candidates.filter((question) => (question.difficulty ?? "STANDARD") === selectedDifficulty);
}

function updateAvailableCount(): void {
      const count = questionsForSetup().length;
      questionBankCount!.textContent = questionFeedLoading
        ? "Loading the question bank"
        : questionFeedUnavailable
          ? "Question bank unavailable"
          : offlineMode
            ? activeExam ? "Offline sample: " + count + " questions available" : "Choose a board to begin"
            : activeExam ? count + " matching questions available" : "Choose a board to begin";
      questionTotal!.textContent = QUIZ_LENGTH + " questions";
      if (!quizStarted) {
        if (questionFeedLoading) {
          setQuizStatus("Loading practice questions…", "loading");
        } else if (questionFeedUnavailable) {
          setQuizStatus("Practice questions are unavailable right now. Try again shortly.", "error");
        } else if (offlineMode) {
          setQuizStatus(activeExam
            ? "The question bank could not be reached. You can try " + count + " offline sample questions now."
            : "Choose an exam board to try the offline sample questions.", "info");
        } else {
          setQuizStatus(activeExam
            ? count + " questions match these settings. A practice session contains up to 10 questions."
            : "Choose an exam board to see matching questions.");
        }
      }
      if (bankTotal) bankTotal.textContent = questionFeedLoading ? "…" : questionFeedUnavailable || offlineMode ? "—" : QUESTION_FEED.length.toLocaleString("en-US");
      startButton!.disabled = questionFeedLoading || questionFeedUnavailable ||
        !activeExam || count === 0 || isPreparingQuiz || isSubmitting;
    }

    function getCounts() {
      const completed = questions.map((question) => answers.get(question.id))
        .filter((answer): answer is StudyAnswer => Boolean(answer));
      const correct = completed.filter((answer) => answer.isCorrect).length;
      return { answered: completed.length, correct, incorrect: completed.length - correct, total: questions.length };
    }

    function updateProgress(): void {
      const counts = getCounts();
      const displayTotal = counts.total || QUIZ_LENGTH;
      const percent = counts.total ? Math.round((counts.answered / counts.total) * 100) : 0;
      progressFill!.style.width = percent + "%";
      progressTrack!.setAttribute("aria-valuenow", String(counts.answered));
      progressTrack!.setAttribute("aria-valuemax", String(displayTotal));
      progressLabel!.textContent = counts.total
        ? counts.answered + " of " + counts.total + " answered"
        : "Progress appears when your quiz starts";
      questionTotal!.textContent = displayTotal + " questions";
    }

    function renderExplanation(answer: StudyAnswer): void {
      feedback!.dataset.result = answer.isCorrect ? "correct" : "incorrect";
      feedbackTitle!.textContent = answer.isCorrect ? "Correct answer" : "Not quite";
      feedbackAnswer!.textContent = answer.isCorrect
        ? "You chose " + answer.selected + " — that is correct."
        : "You chose " + answer.selected + ". The correct answer is " + answer.correct + ".";
      if (feedbackIcon) feedbackIcon.textContent = answer.isCorrect ? "✓" : "×";
      feedbackPoints!.replaceChildren();
      answer.explanation.split(/\n+/).map((part) => part.trim()).filter(Boolean).forEach((part) => {
        const item = document.createElement("li");
        item.textContent = part;
        feedbackPoints!.append(item);
      });
      takeaway!.textContent = answer.takeaway;
      feedback!.hidden = false;
    }

    // The mark colours are set here as well as in the stylesheet. Older sheets
    // keep an answered option grey, and a tap must show the result at once.
    const MARK_PAINT = {
      correct: { edge: "#146b45", fill: "#eef5f1", ink: "#0f4029" },
      incorrect: { edge: "#b3261e", fill: "#fdf0ef", ink: "#7a1a15" },
    } as const;

    function paintAnswer(button: HTMLButtonElement, state: "correct" | "incorrect"): void {
      const paint = MARK_PAINT[state];
      button.style.setProperty("transition", "none", "important");
      button.style.setProperty("border-color", paint.edge, "important");
      button.style.setProperty("background-color", paint.fill, "important");
      button.style.setProperty("color", paint.ink, "important");
      const key = button.querySelector<HTMLElement>(".study-option__key");
      if (key) {
        key.style.setProperty("background-color", paint.edge, "important");
        key.style.setProperty("border-color", paint.edge, "important");
        key.style.setProperty("color", "#ffffff", "important");
      }
      const mark = button.querySelector<HTMLElement>(".study-option__mark");
      if (mark) mark.style.setProperty("color", paint.edge, "important");
    }

    function renderOptions(question: StudyQuestionPrompt, savedAnswer?: StudyAnswer): void {
      optionList!.replaceChildren();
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
        button.setAttribute("aria-pressed", String(Boolean(savedAnswer && option.key === savedAnswer.selected)));
        if (savedAnswer) {
          button.disabled = true;
          const mark = document.createElement("span");
          mark.className = "study-option__mark";
          if (option.key === savedAnswer.correct) {
            button.classList.add("is-correct");
            mark.textContent = "Correct";
            mark.setAttribute("aria-label", "Correct answer");
            button.append(mark);
            paintAnswer(button, "correct");
          } else if (option.key === savedAnswer.selected && !savedAnswer.isCorrect) {
            button.classList.add("is-incorrect");
            mark.textContent = "Your answer";
            mark.setAttribute("aria-label", "Your incorrect answer");
            button.append(mark);
            paintAnswer(button, "incorrect");
          }
        } else {
          button.disabled = isSubmitting;
          if (isSubmitting && option.key === pendingOptionKey) button.classList.add("is-pending");
          button.addEventListener("click", () => { void submitAnswer(question, option.key); });
        }
        optionList!.append(button);
      });
    }

    function renderQuestion(moveFocus = false): void {
      const question = questions[questionIndex];
      if (!question) return;
      const savedAnswer = answers.get(question.id);
      number!.textContent = "QUESTION " + (questionIndex + 1) + " / " + questions.length;
      topic!.textContent = question.topic;
      prompt!.textContent = question.prompt;
      instruction!.textContent = savedAnswer
        ? "Answer checked. The correct choice is highlighted in green; an incorrect selection is marked red."
        : question.instruction;
      const subject = root!.querySelector<HTMLElement>("[data-current-subject]");
      if (subject) subject.textContent = subjectLabel(displaySubjectCode(question));
      const exam = root!.querySelector<HTMLElement>("[data-current-exam]");
      if (exam) exam.textContent = EXAM_LABELS[question.examCode] ?? question.examCode;
      const meta = root!.querySelector<HTMLElement>("[data-question-meta]");
      if (meta) {
        meta.textContent = [
          EXAM_LABELS[question.examCode] ?? question.examCode,
          subjectLabel(displaySubjectCode(question)),
          difficultyLabel(question.difficulty),
        ].join(" · ");
      }
      const source = root!.querySelector<HTMLElement>("[data-question-source]");
      if (source) {
        const paperDate = question.sourceKind === "past-paper" &&
          Number.isInteger(question.examYear) &&
          Number.isInteger(question.examMonth) &&
          (question.examMonth ?? 0) >= 1 &&
          (question.examMonth ?? 0) <= 12;
        const monthName = paperDate
          ? ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][(question.examMonth ?? 1) - 1]
          : "";
        source.textContent = paperDate
          ? [monthName, question.examYear, question.examSession, question.sourceNote].filter(Boolean).join(" · ")
          : question.sourceNote ?? "Original Arthic practice · not an official past-paper question";
      }
      feedback!.hidden = !savedAnswer;
      feedbackPoints!.replaceChildren();
      if (savedAnswer) renderExplanation(savedAnswer);
      renderOptions(question, savedAnswer);
      previousButton!.disabled = questionIndex === 0 || isSubmitting;
      nextButton!.disabled = questionIndex >= questions.length - 1 || isSubmitting;
      finishButton!.disabled = isSubmitting || questions.length === 0;
      updateProgress();
      if (moveFocus) prompt!.focus();
    }

    /**
     * The key that came with the question. It makes a tap instant: no spinner,
     * no round trip. Only a question without a key falls back to the checker.
     */
    function keyFor(question: StudyQuestionPrompt) {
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

    async function submitAnswer(question: StudyQuestionPrompt, optionKey: string): Promise<void> {
      if (isSubmitting || answers.has(question.id)) return;

      const known = keyFor(question);
      if (known) {
        const isCorrect = known.answer === optionKey;
        answers.set(question.id, {
          selected: optionKey,
          correct: known.answer,
          isCorrect,
          explanation: known.explanation,
          takeaway: known.takeaway,
        });
        track("practice_answer", { exam: activeExam, correct: isCorrect });
        pendingOptionKey = null;
        renderQuestion();
        return;
      }

      isSubmitting = true;
      pendingOptionKey = optionKey;
      feedback!.dataset.result = "pending";
      feedbackTitle!.textContent = "Checking your answer…";
      feedbackAnswer!.textContent = "Your selected option will be marked as soon as the check returns.";
      if (feedbackIcon) feedbackIcon.textContent = "…";
      feedbackPoints!.replaceChildren();
      takeaway!.textContent = "";
      feedback!.hidden = false;
      renderOptions(question);
      previousButton!.disabled = true;
      nextButton!.disabled = true;
      finishButton!.disabled = true;
      try {
        const response = await fetch("/api/study/check", {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ questionId: question.id, selectedOption: optionKey }),
        });
        if (!response.ok) throw new Error("Answer check failed with " + response.status);
        const result = await response.json() as {
          questionId?: unknown; selectedOption?: unknown; correctOption?: unknown;
          isCorrect?: unknown; explanation?: unknown; takeaway?: unknown;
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
        });
        track("practice_answer", { exam: activeExam, correct: result.isCorrect });
        isSubmitting = false;
        pendingOptionKey = null;
        renderQuestion();
      } catch {
        isSubmitting = false;
        pendingOptionKey = null;
        feedback!.dataset.result = "error";
        feedbackTitle!.textContent = "We couldn't check that answer.";
        feedbackAnswer!.textContent = "No result was recorded. Try selecting an option again.";
        if (feedbackIcon) feedbackIcon.textContent = "!";
        feedbackPoints!.replaceChildren();
        const item = document.createElement("li");
        item.textContent = "Your answer has not been recorded. Choose an option again to retry.";
        feedbackPoints!.append(item);
        takeaway!.textContent = "";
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
      renderQuestion(true);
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

    function showComplete(): void {
      if (isSubmitting || !questions.length) return;
      questionScreen!.hidden = true;
      completeScreen!.hidden = false;
      setSaveNote("");
      updateSaveAction();
      const counts = getCounts();
      track("practice_finish", { answered: counts.answered, total: counts.total });
      const percent = counts.answered ? Math.round((counts.correct / counts.answered) * 100) : 0;
      completeHeading!.textContent = counts.answered === counts.total ? "Quiz complete." : "Your quiz review.";
      completeLede!.textContent = counts.answered + " of " + counts.total +
        " questions answered. Select any question to review its explanation or continue an unfinished question.";
      completeStats!.replaceChildren();
      [
        ["Answered", counts.answered + " / " + counts.total],
        ["Correct", String(counts.correct)],
        ["Needs review", String(counts.incorrect)],
        ["Accuracy", counts.answered ? percent + "%" : "—"],
      ].forEach(([label, value]) => {
        const card = document.createElement("div");
        card.className = "study-complete__stat";
        const name = document.createElement("span");
        name.textContent = label;
        const amount = document.createElement("strong");
        amount.textContent = value;
        card.append(name, amount);
        completeStats!.append(card);
      });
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
      questions = [];
      questionIndex = 0;
      number!.textContent = "Ready when you are";
      topic!.textContent = "10 questions · one at a time";
      prompt!.textContent = "Choose an exam board to begin a practice session.";
      instruction!.textContent = "Select an exam, optionally narrow by subject and difficulty, then start your 10-question quiz.";
      const idleExam = root!.querySelector<HTMLElement>("[data-current-exam]");
      if (idleExam) idleExam.textContent = "Exam board";
      const idleSubject = root!.querySelector<HTMLElement>("[data-current-subject]");
      if (idleSubject) idleSubject.textContent = "Subject";
      const idleSource = root!.querySelector<HTMLElement>("[data-question-source]");
      if (idleSource) {
        idleSource.textContent = questionFeedLoading ? "Loading the practice bank…" :
          questionFeedUnavailable ? "Practice bank temporarily unavailable" :
            QUESTION_FEED.length + " original practice questions available";
      }
      optionList!.replaceChildren();
      feedback!.hidden = true;
      previousButton!.disabled = true;
      nextButton!.disabled = true;
      finishButton!.disabled = true;
      updateProgress();
    }

    function shuffle<T>(items: T[]): T[] {
      const result = [...items];
      for (let index = result.length - 1; index > 0; index -= 1) {
        const swap = Math.floor(Math.random() * (index + 1));
        [result[index], result[swap]] = [result[swap], result[index]];
      }
      return result;
    }

    async function startQuiz(): Promise<void> {
      if (isPreparingQuiz || isSubmitting || !quizForm!.reportValidity()) return;
      activeExam = examSelect!.value;
      if (!EXAM_CODES.includes(activeExam as typeof EXAM_CODES[number])) {
        examSelect!.focus();
        return;
      }
      activeSubject = subjectFilter!.value || "ALL";
      const candidates = questionsForSetup();
      if (!candidates.length) {
        setQuizStatus("No questions match those settings. Try a different subject or difficulty.", "error");
        return;
      }

      isPreparingQuiz = true;
      startButton!.disabled = true;
      boardLoadingLabel!.textContent = "Preparing " + (EXAM_LABELS[activeExam] ?? activeExam) + " quiz";
      boardLoading!.hidden = false;
      studySession!.setAttribute("aria-busy", "true");
      setQuizStatus("Picking your questions…");
      try {
        await QUESTION_FEED_READY;
        // Refresh the candidate pool after the live feed has completed.
        const readyCandidates = questionsForSetup();
        const selected = shuffle(readyCandidates.length ? readyCandidates : candidates)
          .slice(0, QUIZ_LENGTH);
        questions = selected;
        // Ask for the whole set's keys now, so the first tap is instant.
        void prefetchKeys(questions);
        if (sessionLength) {
          sessionLength.textContent = questions.length + (questions.length === 1 ? " QUESTION" : " QUESTIONS");
        }
        answers.clear();
        questionIndex = 0;
        quizStarted = true;
        setupPanel!.hidden = true;
        studySession!.hidden = false;
        workspace!.dataset.stage = "practice";
        completeScreen!.hidden = true;
        questionScreen!.hidden = false;
        trackLabels.forEach((label) => { label.textContent = EXAM_LABELS[activeExam] ?? activeExam; });
        renderQuestion();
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
      if (bankTotal) bankTotal.textContent = questionFeedUnavailable || offlineMode ? "—" : QUESTION_FEED.length.toLocaleString("en-US");
      updateAvailableCount();
      if (!quizStarted) {
        const bankLine = root!.querySelector<HTMLElement>("[data-question-source]");
        if (bankLine) {
          bankLine.textContent = questionFeedLoading ? "Loading the practice bank…" :
            questionFeedUnavailable ? "Practice bank temporarily unavailable" :
              QUESTION_FEED.length + " original practice questions available";
        }
      }
    }

    examSelect!.addEventListener("change", () => {
      activeExam = examSelect!.value;
      activeSubject = "ALL";
      subjectFilter!.value = "ALL";
      fillSubjectFilter();
      if (quizStarted) clearIdleQuestion();
      updateAvailableCount();
    });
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

    changeQuizButton!.addEventListener("click", () => {
      if (isSubmitting || isPreparingQuiz) return;
      quizStarted = false;
      setupPanel!.hidden = false;
      studySession!.hidden = true;
      workspace!.dataset.stage = "setup";
      completeScreen!.hidden = true;
      questionScreen!.hidden = false;
      setQuizStatus("Update your choices, then start a fresh 10-question quiz.");
      updateAvailableCount();
      setupPanel!.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    previousButton!.addEventListener("click", () => goToQuestion(questionIndex - 1));
    nextButton!.addEventListener("click", () => goToQuestion(questionIndex + 1));
    finishButton!.addEventListener("click", showComplete);
    resetButtons.forEach((button) => button.addEventListener("click", () => {
      if (isSubmitting) return;
      questions.forEach((question) => answers.delete(question.id));
      questionIndex = 0;
      completeScreen!.hidden = true;
      questionScreen!.hidden = false;
      setSaveNote("");
      updateSaveAction();
      renderQuestion(true);
    }));

    root.querySelector<HTMLButtonElement>("[data-share-result]")?.addEventListener("click", () => {
      const counts = getCounts();
      const status = root.querySelector<HTMLElement>("[data-share-status]");
      const card = buildResultCard({
        correct: counts.correct,
        total: counts.total,
        exam: EXAM_LABELS[activeExam] ?? activeExam,
      });
      card.toBlob((blob) => {
        if (!blob) {
          if (status) status.textContent = "The result card could not be built. Try again.";
          return;
        }
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = "arthic-" + activeExam.toLowerCase() + "-" + counts.correct + "-of-" + counts.total + ".png";
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 4000);
        if (status) status.textContent = "Result card saved to your downloads.";
      }, "image/png");
    });

    setupPanel!.hidden = false;
    studySession!.hidden = true;
    workspace!.dataset.stage = "setup";
    fillSubjectFilter();
    clearIdleQuestion();
    if (activeExam) updateAvailableCount();
    else setQuizStatus("Choose an exam board to see matching questions.");
    updateProgress();
    refreshBankCounts();
    void loadAccountStatus();
    void QUESTION_FEED_READY.then(() => {
      refreshBankCounts();
      fillSubjectFilter();
    });
  }
}

import "./styles/simple.css";
