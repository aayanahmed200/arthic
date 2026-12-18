import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "./offline-network.mjs";
import { createServer } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const server = await createServer({
  root,
  configFile: path.join(root, "vite.config.ts"),
  server: { middlewareMode: true },
  appType: "custom",
});

try {
  const { buildDailyPlan, weakTopicsForTrack } = await server.ssrLoadModule("/src/lib/study-plan.ts");
  const { emptyProgress, recordAnswer } = await server.ssrLoadModule("/src/lib/local-progress.ts");

  const now = new Date(2026, 11, 18, 12, 0, 0).getTime();
  const questions = new Map([
    ["lcat-math-1", { id: "lcat-math-1", examCode: "LCAT", subjectCode: "MATH", topic: "Percentages" }],
    ["lcat-math-2", { id: "lcat-math-2", examCode: "LCAT", subjectCode: "MATH", topic: "Percentages" }],
    ["lcat-verb-1", { id: "lcat-verb-1", examCode: "LCAT", subjectCode: "VERBAL", topic: "Vocabulary in context" }],
    ["net-phy-1", { id: "net-phy-1", examCode: "NET", subjectCode: "PHY", topic: "Motion" }],
  ]);

  // Empty progress and no date: find weak topics, then add the exam date.
  const fresh = buildDailyPlan("LCAT", emptyProgress(), questions, now);
  assert.equal(fresh.tasks.length, 2);
  assert.equal(fresh.tasks[0].title, "Find your weak topics");
  assert.equal(fresh.tasks[0].actions[0].href, "/study-preview.html?exam=LCAT");
  assert.equal(fresh.tasks[1].title, "Set your exam date");
  assert.match(fresh.foot, /No answers saved for LCAT/);
  assert.equal(fresh.dueCount, 0);

  // A stale wrong answer from another track must not change this track's plan.
  let progress = emptyProgress();
  progress = recordAnswer(progress, "net-phy-1", "NET", false, now - 5 * 60 * 1000);
  progress = recordAnswer(progress, "lcat-math-1", "LCAT", false, now - 60 * 60 * 1000);
  progress = recordAnswer(progress, "lcat-math-2", "LCAT", false, now - 5 * 60 * 1000);
  progress = recordAnswer(progress, "lcat-verb-1", "LCAT", false, now - 5 * 60 * 1000);
  progress.examDates = { LCAT: "2026-12-23" }; // five days left

  const weak = weakTopicsForTrack(progress, "LCAT", questions);
  assert.equal(weak.length, 2);
  assert.equal(weak[0].topic, "Percentages");
  assert.equal(weak[0].count, 2);
  assert.equal(weak[1].topic, "Vocabulary in context");

  // All three inputs appear: one due review, a weak topic task and a mock for the date.
  let withDue = {
    ...progress,
    review: {
      ...progress.review,
      "lcat-math-1": { examCode: "LCAT", dueAt: now - 1000, step: 0, lastResult: "wrong", answeredAt: now - 10000 },
    },
  };
  const full = buildDailyPlan("LCAT", withDue, questions, now);
  assert.equal(full.title, "5 days left. Today's tasks for LCAT.");
  assert.equal(full.dueCount, 1);
  assert.equal(full.tasks.length, 3);
  assert.equal(full.tasks[0].title, "Review 1 due question");
  assert.equal(full.tasks[0].actions[0].href, "/study-preview.html?exam=LCAT&pool=REVIEW");
  assert.equal(full.tasks[1].title, "Practise weak topics");
  assert.match(full.tasks[1].detail, /Percentages, Vocabulary in context/);
  assert.equal(full.tasks[1].actions[0].href, "/study-preview.html?exam=LCAT&pool=WEAK");
  assert.equal(full.tasks[2].title, "Timed mock");
  assert.equal(full.tasks[2].actions.length, 2);
  assert.equal(full.tasks[2].actions[0].href, "/study-preview.html?exam=LCAT&type=MOCK");
  assert.equal(full.tasks[2].actions[1].href, "/study-preview.html?exam=LCAT&type=FULL_MOCK");
  assert.match(full.foot, /Top weak topic: Percentages \(2 wrong\)/);

  // Without question names, wrong answers still send the student to weak practice.
  const noNames = buildDailyPlan("LCAT", withDue, new Map(), now);
  assert.equal(noNames.tasks[1].title, "Practise weak topics");
  assert.match(noNames.tasks[1].detail, /3 wrong answers saved/);
  assert.equal(noNames.tasks[1].actions[0].href, "/study-preview.html?exam=LCAT&pool=WEAK");

  // Exam date near, today, past and far away change the final task.
  const setDate = (date) => buildDailyPlan("LCAT", { ...withDue, examDates: { LCAT: date } }, questions, now);
  assert.equal(setDate("2026-12-19").tasks.at(-1).title, "Light timed mock");
  assert.equal(setDate("2026-12-18").tasks.at(-1).title, "Keep today light");
  assert.match(setDate("2026-12-18").title, /exam day/);
  assert.equal(setDate("2026-12-30").tasks.at(-1).title, "Timed mock");
  assert.equal(setDate("2026-12-30").tasks.at(-1).actions.length, 1);
  assert.equal(setDate("2027-01-20").tasks.at(-1).title, "Readiness check");
  assert.equal(setDate("2027-01-20").tasks.at(-1).actions[0].href, "/study-preview.html?exam=LCAT&type=READINESS");
  const past = setDate("2026-12-01");
  assert.equal(past.tasks.at(-1).title, "Update your exam date");
  assert.match(past.title, /Update your exam date/);

  // A wrong answer with no due review and no weak topic names falls back to mistakes.
  const net = buildDailyPlan("NET", progress, questions, now);
  assert.equal(net.examName, "NUST NET");
  assert.equal(net.tasks[0].title, "Review 1 wrong answer");
  assert.equal(net.tasks[0].actions[0].href, "/study-preview.html?exam=NET&pool=MISTAKES");
  assert.equal(net.tasks[1].title, "Practise weak topics");
  assert.match(net.tasks[1].detail, /Start with Motion/);
  assert.equal(net.tasks[2].title, "Set your exam date");

  // A correctly answered due review still appears as a due task.
  const correctDue = {
    ...emptyProgress(),
    seen: { "lcat-verb-1": "LCAT" },
    review: {
      "lcat-verb-1": { examCode: "LCAT", dueAt: now - 1000, step: 1, lastResult: "correct", answeredAt: now - 10000 },
    },
  };
  const onlyDue = buildDailyPlan("LCAT", correctDue, questions, now);
  assert.equal(onlyDue.tasks[0].title, "Review 1 due question");
  assert.equal(onlyDue.tasks[1].title, "Find your weak topics");
  assert.equal(onlyDue.tasks[2].title, "Set your exam date");

  console.log("Daily study plan tests passed:");
  console.log("- each track builds today's tasks from its own saved progress");
  console.log("- due reviews, wrong answers and weak topic names pick the right practice links");
  console.log("- the saved exam date changes the final task across the countdown ranges");
  console.log("- empty progress and missing topic names still give a useful plan");
} finally {
  await server.close();
}
