/**
 * Daily study plan built from saved exam dates, weak topics and due reviews.
 * Pure data in and data out, so the plan page and tests share one rule set.
 */
import {
  dueReviewIds,
  examCountdown,
  progressCounts,
  type LocalProgress,
} from "./local-progress";

export interface PlanQuestionMeta {
  id: string;
  examCode: string;
  subjectCode: string;
  topic: string;
}

export interface WeakTopic {
  key: string;
  topic: string;
  count: number;
}

export interface PlanAction {
  href: string;
  label: string;
}

export interface PlanTask {
  title: string;
  detail: string;
  actions: PlanAction[];
}

export interface DailyPlan {
  code: string;
  examName: string;
  title: string;
  note: string;
  foot: string;
  tasks: PlanTask[];
  weakTopics: WeakTopic[];
  dueCount: number;
  wrongCount: number;
  seenCount: number;
}

function examNameFor(examCode: string): string {
  return examCode === "NET" ? "NUST NET" : examCode;
}

/** Topics with the most saved wrong answers for one track, biggest first. */
export function weakTopicsForTrack(
  progress: LocalProgress,
  examCode: string,
  questions: ReadonlyMap<string, PlanQuestionMeta>,
): WeakTopic[] {
  const topics = new Map<string, WeakTopic>();
  for (const [questionId, code] of Object.entries(progress.wrong)) {
    if (code !== examCode) continue;
    const question = questions.get(questionId);
    if (!question) continue;
    const key = question.subjectCode + "::" + question.topic;
    const existing = topics.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      topics.set(key, { key, topic: question.topic, count: 1 });
    }
  }
  return [...topics.values()].sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic));
}

export function buildDailyPlan(
  examCode: string,
  progress: LocalProgress,
  questions: ReadonlyMap<string, PlanQuestionMeta>,
  now = Date.now(),
): DailyPlan {
  const examName = examNameFor(examCode);
  const countdown = examCountdown(progress.examDates[examCode], now);
  const dueCount = dueReviewIds(progress, examCode, now).length;
  const counts = progressCounts(progress, examCode);
  const weakTopics = weakTopicsForTrack(progress, examCode, questions);
  const base = "/study-preview.html?exam=" + encodeURIComponent(examCode);
  const href = (query: string) => base + (query ? "&" + query : "");
  const tasks: PlanTask[] = [];

  if (dueCount > 0) {
    tasks.push({
      title: "Review " + dueCount + (dueCount === 1 ? " due question" : " due questions"),
      detail: "These questions are due now from your review schedule. Answer them first, then read each explanation.",
      actions: [{ href: href("pool=REVIEW"), label: "Review due questions" }],
    });
  } else if (counts.wrong > 0) {
    tasks.push({
      title: "Review " + counts.wrong + (counts.wrong === 1 ? " wrong answer" : " wrong answers"),
      detail: "No reviews are due now. Go back to the questions you got wrong and clear them one at a time.",
      actions: [{ href: href("pool=MISTAKES"), label: "Review my mistakes" }],
    });
  }

  if (weakTopics.length > 0) {
    const names = weakTopics.slice(0, 3).map((topic) => topic.topic).join(", ");
    const extra = weakTopics.length > 3 ? " and " + (weakTopics.length - 3) + " more" : "";
    tasks.push({
      title: "Practise weak topics",
      detail: "Start with " + names + extra + ". These topics have your most wrong answers.",
      actions: [{ href: href("pool=WEAK"), label: "Practise weak topics" }],
    });
  } else if (counts.wrong > 0) {
    tasks.push({
      title: "Practise weak topics",
      detail: "You have " + counts.wrong + (counts.wrong === 1 ? " wrong answer" : " wrong answers") + " saved. Start a weak topic set and clear them.",
      actions: [{ href: href("pool=WEAK"), label: "Practise weak topics" }],
    });
  } else {
    tasks.push({
      title: "Find your weak topics",
      detail: "Answer a 10-question mixed set. Wrong answers will show the topics to practise next.",
      actions: [{ href: base, label: "Start a mixed set" }],
    });
  }

  if (countdown.state === "none") {
    tasks.push({
      title: "Set your exam date",
      detail: "Add your exam date in practice. The plan uses it to count down and set today's workload.",
      actions: [{ href: base, label: "Open " + examName + " practice" }],
    });
  } else if (countdown.state === "past") {
    tasks.push({
      title: "Update your exam date",
      detail: "Your saved date " + countdown.dateLabel + " has passed. Add a new date so the plan can adjust.",
      actions: [{ href: base, label: "Update exam date" }],
    });
  } else if (countdown.state === "today") {
    tasks.push({
      title: "Keep today light",
      detail: "The " + examName + " exam is today. Read your notes, skip long mocks and rest before you start.",
      actions: [{
        href: href(counts.wrong > 0 ? "pool=MISTAKES" : "pool=REVIEW"),
        label: counts.wrong > 0 ? "Review my mistakes" : "Review due questions",
      }],
    });
  } else if (countdown.days !== null && countdown.days <= 2) {
    tasks.push({
      title: "Light timed mock",
      detail: countdown.days + (countdown.days === 1 ? " day" : " days") + " left. Take one 10-question timed mock. Keep a calm pace and read every explanation.",
      actions: [{ href: href("type=MOCK"), label: "Start timed mock" }],
    });
  } else if (countdown.days !== null && countdown.days <= 7) {
    tasks.push({
      title: "Timed mock",
      detail: countdown.days + " days left. Take a 10-question timed mock. If you have more time, try a full mock.",
      actions: [
        { href: href("type=MOCK"), label: "Start timed mock" },
        { href: href("type=FULL_MOCK"), label: "Start full mock" },
      ],
    });
  } else if (countdown.days !== null && countdown.days <= 14) {
    tasks.push({
      title: "Timed mock",
      detail: countdown.days + " days left. Take a 10-question timed mock to check your pace before the final week.",
      actions: [{ href: href("type=MOCK"), label: "Start timed mock" }],
    });
  } else if (countdown.state === "future") {
    tasks.push({
      title: "Readiness check",
      detail: countdown.days + " days left. Take a 20-question readiness check across subjects and see which subject needs more time this week.",
      actions: [{ href: href("type=READINESS"), label: "Start readiness check" }],
    });
  }

  let title: string;
  if (countdown.state === "none") {
    title = "Today's tasks for " + examName;
  } else if (countdown.state === "today") {
    title = "It is exam day. Keep it light.";
  } else if (countdown.state === "past") {
    title = "Update your exam date to refresh today's tasks.";
  } else if (countdown.days === 1) {
    title = "1 day left. Today's tasks for " + examName + ".";
  } else {
    title = countdown.days + " days left. Today's tasks for " + examName + ".";
  }

  let foot = "No answers saved for " + examName + " yet. Start with the first task.";
  if (counts.seen > 0) {
    foot = "Saved for " + examName + ": " + counts.seen + " answered, " + counts.wrong + " wrong, " + dueCount + " due now.";
    if (weakTopics.length > 0) {
      foot += " Top weak topic: " + weakTopics[0].topic + " (" + weakTopics[0].count + " wrong).";
    }
  }

  return {
    code: examCode,
    examName,
    title,
    note: "Tasks use your saved exam date, weak topics and due reviews for " + examName + ".",
    foot,
    tasks,
    weakTopics,
    dueCount,
    wrongCount: counts.wrong,
    seenCount: counts.seen,
  };
}
