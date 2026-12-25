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

export interface SprintDay {
  dayNumber: number;
  /** Short weekday and date, such as "Mon 28 Dec". */
  dateLabel: string;
  /** True for today's card. */
  isToday: boolean;
  /** True for the saved exam day. */
  isExamDay: boolean;
  /** Calendar days until the exam from this day, or null when no date is saved. */
  daysLeft: number | null;
  title: string;
  detail: string;
  actions: PlanAction[];
}

export interface SprintPlan {
  code: string;
  examName: string;
  headline: string;
  note: string;
  days: SprintDay[];
}

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function shortDateLabel(date: Date): string {
  return WEEKDAYS[date.getDay()] + " " + date.getDate() + " " + MONTHS[date.getMonth()];
}

/**
 * Build an exam-date sprint: one card per study day from today until the exam
 * (up to 14 days), or a rolling 7-day window when the exam is further away.
 * Each day mixes scheduled reviews, the next weak topic and an exam-step task.
 */
export function buildSprintPlan(
  examCode: string,
  progress: LocalProgress,
  questions: ReadonlyMap<string, PlanQuestionMeta>,
  now = Date.now(),
): SprintPlan {
  const examName = examNameFor(examCode);
  const countdown = examCountdown(progress.examDates[examCode], now);
  const weakTopics = weakTopicsForTrack(progress, examCode, questions);
  const counts = progressCounts(progress, examCode);
  const base = "/study-preview.html?exam=" + encodeURIComponent(examCode);
  const href = (query: string) => base + (query ? "&" + query : "");
  const revisionUrl = "/revision-" + examCode.toLowerCase() + ".html";
  const current = new Date(now);
  const year = current.getFullYear();
  const month = current.getMonth();
  const date = current.getDate();

  let dayCount = 7;
  if (countdown.state === "today") dayCount = 1;
  else if (countdown.state === "future" && countdown.days !== null) {
    dayCount = countdown.days + 1 <= 14 ? countdown.days + 1 : 7;
  }

  const days: SprintDay[] = [];
  for (let offset = 0; offset < dayCount; offset += 1) {
    const dayDate = new Date(year, month, date + offset, 12, 0, 0, 0);
    const dayStart = new Date(year, month, date + offset, 0, 0, 0, 0).getTime();
    const dayEnd = new Date(year, month, date + offset + 1, 0, 0, 0, 0).getTime() - 1;
    const dueForDay = Object.values(progress.review).filter((entry) =>
      entry.examCode === examCode && entry.dueAt <= dayEnd && (offset === 0 || entry.dueAt > dayStart - 1),
    ).length;
    const daysLeft = countdown.days === null ? null : countdown.days - offset;
    const isExamDay = (countdown.state === "today" || countdown.state === "future") && daysLeft === 0;
    const tasks: PlanTask[] = [];

    if (isExamDay) {
      tasks.push({
        title: "Keep the day light",
        detail: "The " + examName + " exam is today (" + countdown.dateLabel + "). Read your revision notes, skip long mocks and rest before you start.",
        actions: [
          { href: revisionUrl, label: "Open revision notes" },
          ...(counts.wrong > 0 ? [{ href: href("pool=MISTAKES"), label: "Review my mistakes" }] : []),
        ],
      });
    } else {
      if (dueForDay > 0) {
        tasks.push({
          title: "Review " + dueForDay + (dueForDay === 1 ? " due question" : " due questions"),
          detail: dueForDay === 1
            ? "One question from your review schedule is due on this day."
            : dueForDay + " questions from your review schedule are due on this day.",
          actions: [{ href: href("pool=REVIEW"), label: "Review due questions" }],
        });
      }

      const focusTopic = weakTopics.length > 0 ? weakTopics[offset % weakTopics.length] : null;
      if (focusTopic) {
        tasks.push({
          title: "Weak topic: " + focusTopic.topic,
          detail: focusTopic.count === 1
            ? "Weak topic: " + focusTopic.topic + " has 1 saved wrong answer. Practise a 10-question weak-topic set."
            : "Weak topic: " + focusTopic.topic + " has " + focusTopic.count + " saved wrong answers. Practise a 10-question weak-topic set.",
          actions: [{ href: href("pool=WEAK"), label: "Practise weak topics" }],
        });
      } else if (counts.wrong > 0) {
        tasks.push({
          title: "Practise weak topics",
          detail: "You have " + counts.wrong + (counts.wrong === 1 ? " wrong answer" : " wrong answers") + " saved. Start a weak-topic set and clear them.",
          actions: [{ href: href("pool=WEAK"), label: "Practise weak topics" }],
        });
      } else {
        tasks.push({
          title: "Find your weak topics",
          detail: "Answer a 10-question mixed set. Wrong answers set the weak topics for later days.",
          actions: [{ href: base, label: "Start a mixed set" }],
        });
      }

      if (daysLeft !== null && daysLeft > 0) {
        if (daysLeft <= 2) {
          tasks.push({
            title: "Light timed mock",
            detail: daysLeft + (daysLeft === 1 ? " day" : " days") + " left. Take one 10-question timed mock and read every explanation.",
            actions: [{ href: href("type=MOCK"), label: "Start timed mock" }],
          });
        } else if (daysLeft <= 7) {
          if (offset % 2 === 0) {
            tasks.push({
              title: "Timed mock",
              detail: daysLeft + " days left. Take a 10-question timed mock and check your pace.",
              actions: [{ href: href("type=MOCK"), label: "Start timed mock" }],
            });
          } else {
            tasks.push({
              title: "Full mock or timed mock",
              detail: daysLeft + " days left. Try a full mock if you have time, or a short timed mock.",
              actions: [
                { href: href("type=FULL_MOCK"), label: "Start full mock" },
                { href: href("type=MOCK"), label: "Start timed mock" },
              ],
            });
          }
        } else if (daysLeft <= 14) {
          if (offset % 2 === 0) {
            tasks.push({
              title: "Timed mock",
              detail: daysLeft + " days left. Take a 10-question timed mock to check your pace before the final week.",
              actions: [{ href: href("type=MOCK"), label: "Start timed mock" }],
            });
          } else {
            tasks.push({
              title: "Read revision notes",
              detail: "Skim the notes for this track, then keep your streak with one short practice set.",
              actions: [
                { href: revisionUrl, label: "Open revision notes" },
                { href: base, label: "Start a mixed set" },
              ],
            });
          }
        } else if (offset === 0) {
          tasks.push({
            title: "Readiness check",
            detail: daysLeft + " days left. Take a 20-question readiness check and see which subject needs more time.",
            actions: [{ href: href("type=READINESS"), label: "Start readiness check" }],
          });
        } else if (offset % 3 === 0) {
          tasks.push({
            title: "Mixed set",
            detail: "Keep a steady pace with a 10-question mixed set and read every explanation.",
            actions: [{ href: base, label: "Start a mixed set" }],
          });
        }
      } else if ((countdown.state === "none" || countdown.state === "past") && offset % 2 === 1) {
        tasks.push({
          title: "Mixed set",
          detail: "Answer a 10-question mixed set and read every explanation.",
          actions: [{ href: base, label: "Start a mixed set" }],
        });
      }
    }

    let title: string;
    if (isExamDay) title = "Exam day: keep it light";
    else if (daysLeft !== null && daysLeft > 0 && daysLeft <= 2) title = "Final review and light mock";
    else if (daysLeft !== null && daysLeft > 0 && daysLeft <= 7) title = "Mock practice and weak topics";
    else if (weakTopics.length > 0) title = "Practise " + weakTopics[offset % weakTopics.length].topic;
    else title = "Build your weak topics";

    const actions: PlanAction[] = [];
    const seenHref = new Set<string>();
    tasks.forEach((task) => {
      task.actions.forEach((action) => {
        if (seenHref.has(action.href)) return;
        seenHref.add(action.href);
        actions.push(action);
      });
    });

    days.push({
      dayNumber: offset + 1,
      dateLabel: shortDateLabel(dayDate),
      isToday: offset === 0,
      isExamDay,
      daysLeft,
      title,
      detail: tasks.map((task) => task.detail).join(" "),
      actions,
    });
  }

  let headline: string;
  let note: string;
  if (countdown.state === "future" && countdown.days !== null) {
    headline = countdown.label + " until " + examName + " (" + countdown.dateLabel + ").";
    note = dayCount === countdown.days + 1
      ? "Every day of your sprint uses your saved weak topics and review schedule."
      : "Showing the next 7 days of your " + countdown.days + "-day run-up. Each day uses your weak topics and due reviews.";
  } else if (countdown.state === "today") {
    headline = examName + " is today (" + countdown.dateLabel + "). Keep it light.";
    note = "Read your revision notes and rest before the exam.";
  } else if (countdown.state === "past") {
    headline = "Your saved " + examName + " date has passed (" + countdown.dateLabel + ").";
    note = "Add a new date to rebuild the sprint. Until then, this week uses your weak topics and due reviews.";
  } else {
    headline = "Set your " + examName + " exam date to start the sprint.";
    note = "Until then, this week uses your weak topics and due reviews.";
  }

  return { code: examCode, examName, headline, note, days };
}
