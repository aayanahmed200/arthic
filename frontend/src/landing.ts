import { initNav } from "./lib/nav";
import { initCustomSelects } from "./lib/custom-select";
import { initTelemetry, track as trackEvent } from "./lib/telemetry";
import { initPageTransitions } from "./lib/page-transition";
import { forwardSigninFromHome } from "./lib/student-session";
import { initKeyDates } from "./lib/key-dates";
import { initFooterMotion } from "./lib/footer-motion";
import { loadProgress, recordAnswer } from "./lib/local-progress";

if (!forwardSigninFromHome()) {
initNav();
initPageTransitions();
initCustomSelects();
initTelemetry();
initKeyDates();
initFooterMotion();

const challengeButtons = document.querySelectorAll<HTMLButtonElement>("[data-answer]");
const challengeFeedback = document.querySelector<HTMLElement>("[data-challenge-feedback]");
challengeButtons.forEach((button) => {
  button.addEventListener("click", () => {
    challengeButtons.forEach((choice) => choice.setAttribute("aria-pressed", "false"));
    button.setAttribute("aria-pressed", "true");
    if (!challengeFeedback) return;
    challengeFeedback.textContent = button.dataset.answer === "b"
      ? "Correct. Mitochondria contain the inner-membrane machinery used in aerobic respiration."
      : "Not quite. Review the roles of ribosomes, mitochondria and the Golgi apparatus, then try again.";
  });
});

/* Homepage worked-example tabs: standard method and exam shortcut. */
const solutionTabs = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-solution-tab]"));
const solutionPanels = Array.from(document.querySelectorAll<HTMLElement>("[data-solution-panel]"));
solutionTabs.forEach((tab, index) => {
  tab.addEventListener("click", () => {
    const target = tab.dataset.solutionTab;
    solutionTabs.forEach((item) => {
      const active = item === tab;
      item.setAttribute("aria-selected", String(active));
      item.tabIndex = active ? 0 : -1;
    });
    solutionPanels.forEach((panel) => {
      panel.hidden = panel.dataset.solutionPanel !== target;
    });
  });
  tab.addEventListener("keydown", (event) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const offset = event.key === "ArrowRight" ? 1 : solutionTabs.length - 1;
    const nextTab = solutionTabs[(index + offset) % solutionTabs.length];
    nextTab?.focus();
    nextTab?.click();
  });
});

document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (event) => {
    const id = link.getAttribute("href")?.slice(1);
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    target.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    history.replaceState(null, "", "#" + id);
  });
});

/* Homepage practice preview: automatically check each selected answer. */
type HomeQuestion = {
  id: string;
  examCode: "LCAT" | "NET" | "CSS" | "MDCAT";
  topic: string;
  prompt: string;
  instruction: string;
  options: Array<{ key: string; text: string }>;
  difficulty?: string;
};

const homeCard = document.querySelector<HTMLElement>("[data-home-preview]");

if (homeCard) {
  const track = homeCard.querySelector<HTMLSelectElement>("[data-home-track]");
  const prompt = homeCard.querySelector<HTMLElement>("[data-home-prompt]");
  const topic = homeCard.querySelector<HTMLElement>("[data-home-topic]");
  const counter = homeCard.querySelector<HTMLElement>("[data-home-counter]");
  const instruction = homeCard.querySelector<HTMLElement>("[data-home-instruction]");
  const choices = homeCard.querySelector<HTMLElement>("[data-home-options]");
  const next = homeCard.querySelector<HTMLButtonElement>("[data-home-next]");
  const feedback = homeCard.querySelector<HTMLElement>("[data-home-feedback]");
  const feedbackTitle = homeCard.querySelector<HTMLElement>("[data-home-feedback-title]");
  const feedbackPoints = homeCard.querySelector<HTMLElement>("[data-home-feedback-points]");
  const feedbackAnswer = homeCard.querySelector<HTMLElement>("[data-home-feedback-answer]");
  const status = homeCard.querySelector<HTMLElement>("[data-home-status]");
  const progressBar = homeCard.querySelector<HTMLElement>("[data-home-progress]");
  const difficultyTag = homeCard.querySelector<HTMLElement>("[data-home-difficulty]");
  const share = homeCard.querySelector<HTMLButtonElement>("[data-home-share]");

  type HomeOptionNote = { key: string; note: string };
  // Keys arrive while the reader is still reading, so the tap is marked at once.
  const keyCache = new Map<string, { answer: string; explanation: string; takeaway: string; optionNotes?: HomeOptionNote[] }>();

  const prefetchKey = async (questionId: string): Promise<void> => {
    if (!questionId || keyCache.has(questionId)) return;
    try {
      const response = await fetch("/api/study/check", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ ids: [questionId] }),
      });
      if (!response.ok) return;
      const payload = await response.json() as { answers?: Array<Record<string, unknown>> };
      const entry = Array.isArray(payload.answers) ? payload.answers[0] : null;
      if (!entry || typeof entry.answer !== "string") return;
      const notes = Array.isArray(entry.optionNotes)
        ? (entry.optionNotes as Array<Record<string, unknown>>)
            .filter((item) => typeof item.key === "string" && typeof item.note === "string")
            .map((item) => ({ key: String(item.key), note: String(item.note) }))
        : undefined;
      keyCache.set(questionId, {
        answer: entry.answer,
        explanation: typeof entry.explanation === "string" ? entry.explanation : "",
        takeaway: typeof entry.takeaway === "string" ? entry.takeaway : "",
        ...(notes?.length ? { optionNotes: notes } : {}),
      });
    } catch {
      // No key preloaded: the answer is still checked on the server.
    }
  };

  let bank: HomeQuestion[] = [];
  let active: HomeQuestion[] = [];
  let index = 0;
  let selected: string | null = null;
  let answered = false;
  let pending = false;

  const say = (message: string): void => {
    if (status) status.textContent = message;
  };

  const resetFeedback = (): void => {
    if (!feedback || !feedbackTitle || !feedbackPoints || !feedbackAnswer) return;
    feedback.hidden = true;
    feedback.removeAttribute("data-result");
    feedbackTitle.textContent = "";
    feedbackAnswer.textContent = "";
    feedbackPoints.textContent = "";
  };

  const reveal = (result: {
    isCorrect: boolean;
    correctOption: string;
    explanation: string;
    takeaway: string;
    optionNotes?: HomeOptionNote[];
  }): void => {
    if (!feedback || !feedbackTitle || !feedbackAnswer || !feedbackPoints || !choices) return;

    feedbackTitle.textContent = result.isCorrect ? "Correct" : "Incorrect";
    feedbackAnswer.textContent = "Answer: " + result.correctOption;
    const lines = result.explanation
      .split(/\n+/)
      .map((line) => line.trim())
      .filter(Boolean);
    if (result.takeaway) lines.push("Exam tip: " + result.takeaway);
    const trapNote = selected && selected !== result.correctOption
      ? result.optionNotes?.find((note) => note.key === selected)?.note
      : undefined;
    if (trapNote) lines.push("Why " + selected + " is a trap: " + trapNote);
    feedbackPoints.textContent = lines.join(" ");
    feedback.dataset.result = result.isCorrect ? "correct" : "incorrect";
    feedback.hidden = false;

    choices.querySelectorAll<HTMLButtonElement>(".home-sample-option").forEach((button) => {
      button.disabled = true;
      const key = button.dataset.homeOption;
      if (key === result.correctOption) button.classList.add("is-correct");
      else if (key === selected && !result.isCorrect) button.classList.add("is-incorrect");
    });

    answered = true;
    pending = false;
    say("");
  };

  const saveHomeAnswer = (question: HomeQuestion, isCorrect: boolean): void => {
    try {
      recordAnswer(loadProgress(), question.id, question.examCode, isCorrect);
    } catch {
      // Local progress is a bonus on the home card; feedback still shows.
    }
  };

  const checkAnswer = async (question: HomeQuestion, optionKey: string): Promise<void> => {
    if (answered || pending) return;
    selected = optionKey;
    pending = true;

    const known = keyCache.get(question.id);
    if (known) {
      const isCorrect = known.answer === optionKey;
      trackEvent("practice_answer", { surface: "home", correct: isCorrect });
      saveHomeAnswer(question, isCorrect);
      reveal({
        isCorrect: known.answer === optionKey,
        correctOption: known.answer,
        explanation: known.explanation,
        takeaway: known.takeaway,
        optionNotes: known.optionNotes,
      });
      return;
    }

    if (choices) {
      choices.querySelectorAll<HTMLButtonElement>(".home-sample-option").forEach((button) => {
        button.disabled = true;
        button.classList.toggle("is-pending", button.dataset.homeOption === optionKey);
      });
    }

    say("Checking your answer…");

    try {
      const response = await fetch("/api/study/check", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ questionId: question.id, selectedOption: optionKey }),
      });
      const result = await response.json() as {
        isCorrect: boolean;
        correctOption: string;
        explanation: string;
        takeaway: string;
        optionNotes?: HomeOptionNote[];
        error?: string;
      };
      if (!response.ok) throw new Error(result.error || "Answer checking is unavailable.");
      trackEvent("practice_answer", { surface: "home", correct: result.isCorrect });
      saveHomeAnswer(question, result.isCorrect);
      reveal(result);
    } catch (error) {
      pending = false;
      selected = null;
      choices?.querySelectorAll<HTMLButtonElement>(".home-sample-option").forEach((button) => {
        button.disabled = false;
        button.classList.remove("is-pending");
        button.setAttribute("aria-pressed", "false");
      });
      say("Answer checking is unavailable right now. Try again shortly.");
    }
  };

  const render = (): void => {
    const question = active[index];
    if (!question || !prompt || !topic || !counter || !instruction || !choices || !next) return;

    selected = null;
    answered = false;
    pending = false;
    prompt.textContent = question.prompt;
    topic.textContent = question.examCode + " / " + question.topic;
    counter.textContent = "Sample " + (index + 1) + " of " + active.length;
    if (progressBar) progressBar.style.width = Math.round(((index + 1) / active.length) * 100) + "%";
    if (difficultyTag) {
      const labels: Record<string, string> = { EASY: "Easy", STANDARD: "Exam level", CHALLENGING: "Tricky" };
      const label = labels[(question.difficulty ?? "").toUpperCase()];
      difficultyTag.hidden = !label;
      difficultyTag.textContent = label ?? "";
    }
    instruction.textContent = question.instruction || "Choose one answer.";
    choices.replaceChildren();

    question.options.forEach((option) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "home-sample-option";
      button.dataset.homeOption = option.key;
      button.setAttribute("aria-pressed", "false");

      const key = document.createElement("span");
      key.textContent = option.key;
      const text = document.createElement("span");
      text.textContent = option.text;
      button.append(key, text);

      choices.append(button);
    });

    next.disabled = false;
    next.textContent = index >= active.length - 1 ? "Continue in practice" : "Next question";
    resetFeedback();
    const examName = question.examCode === "NET" ? "NUST NET" : question.examCode;
    say(index >= active.length - 1
      ? "Ready for a full 10-question " + examName + " set? Answer this one first."
      : "Choose an option to see instant feedback.");
    void prefetchKey(question.id);
  };

  const setTrack = (code: string): void => {
    active = bank.filter((question) => question.examCode === code).slice(0, 3);
    index = 0;
    if (next) next.textContent = "Next question";
    if (active.length) render();
    else say("No sample questions are available for this track yet.");
  };

  next?.addEventListener("click", () => {
    if (active.length && index + 1 < active.length) {
      index += 1;
      render();
      return;
    }
    const code = track?.value || "LCAT";
    window.location.href = "/practice.html?exam=" + encodeURIComponent(code);
  });

  // Delegated so the statically rendered sample stays responsive even when the
  // question feed is unavailable.
  choices?.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    const button = target?.closest<HTMLButtonElement>(".home-sample-option");
    if (!button || button.disabled || answered || pending) return;
    const optionKey = button.dataset.homeOption;
    if (!optionKey) return;

    choices.querySelectorAll<HTMLButtonElement>(".home-sample-option").forEach((choice) => {
      choice.setAttribute("aria-pressed", String(choice === button));
    });

    const question = active[index];
    if (!question) {
      say("Answer checking runs against the live question bank.");
      return;
    }
    void checkAnswer(question, optionKey);
  });
  share?.addEventListener("click", async () => {
    const question = active[index];
    if (!question) return;
    const text = question.prompt + " — practise this " + question.examCode + " question on Arthic: https://www.arthic.tech/practice.html?exam=" + encodeURIComponent(question.examCode);
    try {
      if (navigator.share) {
        await navigator.share({ title: "Arthic " + question.examCode + " question", text });
        say("Question shared.");
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        say("Question copied. Paste it in your study group.");
        return;
      }
    } catch {
      // The reader closed the share sheet.
    }
    say(text);
  });
  track?.addEventListener("change", () => setTrack(track.value));

  fetch("/api/study/questions?sample=3", {
    headers: { Accept: "application/json" },
    credentials: "same-origin",
  })
    .then((response) => {
      if (!response.ok) throw new Error("Question feed unavailable.");
      return response.json() as Promise<{ questions: HomeQuestion[] }>;
    })
    .then((data) => {
      bank = Array.isArray(data.questions) ? data.questions : [];
      if (!bank.length) throw new Error("No questions available.");
      setTrack(track?.value || "LCAT");
    })
    .catch(() => {
      trackEvent("client_error", { kind: "feed" });
      say("Sample questions are not available right now. Try again shortly.");
    });
}
}
