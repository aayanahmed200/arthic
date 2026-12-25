/**
 * Unit tests for pure browser libraries.
 *
 * Runs under Vite's SSR loader so the TypeScript modules load exactly as the
 * site imports them. No database, no network and no browser are needed.
 */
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
  const { scoreBand } = await server.ssrLoadModule("/src/lib/result-card.ts");
  const progressLib = await server.ssrLoadModule("/src/lib/local-progress.ts");
  const backupLib = await server.ssrLoadModule("/src/lib/progress-backup.ts");
  const { buildSprintPlan, buildDailyPlan } = await server.ssrLoadModule("/src/lib/study-plan.ts");
  const { OFFLINE_SAMPLES } = await server.ssrLoadModule("/src/data/offline-samples.ts");

  // Score bands have fixed cut-offs and never return a wrong band for bad input.
  assert.equal(scoreBand(80), "Strong");
  assert.equal(scoreBand(79), "Getting there");
  assert.equal(scoreBand(50), "Getting there");
  assert.equal(scoreBand(49), "Needs work");
  assert.equal(scoreBand(0), "Needs work");
  assert.equal(scoreBand(Number.NaN), "Getting started");
  assert.equal(scoreBand(Number.POSITIVE_INFINITY), "Getting started");

  // Exam countdown uses calendar days, not raw hours.
  const now = new Date(2026, 11, 18, 23, 30, 0).getTime();
  const { examCountdown, formatExamDate } = progressLib;
  assert.equal(formatExamDate("2026-12-23"), "23 Dec 2026");
  assert.equal(formatExamDate("not-a-date"), "");
  assert.deepEqual(
    { state: examCountdown(undefined, now).state, days: examCountdown(undefined, now).days },
    { state: "none", days: null },
  );
  assert.equal(examCountdown("2026-12-18", now).state, "today");
  assert.equal(examCountdown("2026-12-18", now).days, 0);
  assert.equal(examCountdown("2026-12-19", now).days, 1);
  assert.equal(examCountdown("2026-12-19", now).label, "1 day left");
  assert.equal(examCountdown("2026-12-23", now).days, 5);
  assert.equal(examCountdown("2026-12-17", now).state, "past");
  assert.equal(examCountdown("2026-02-30", now).state, "none");

  // Progress helpers: wrong answers schedule review, correct answers clear the
  // wrong list and advance the spaced-review step.
  const base = progressLib.emptyProgress();
  const wrong = progressLib.recordAnswer(base, "lcat-math-1", "LCAT", false, now);
  assert.equal(progressLib.progressCounts(wrong, "LCAT").wrong, 1);
  assert.equal(progressLib.progressCounts(wrong, "NET").wrong, 0);
  assert.equal(wrong.review["lcat-math-1"].step, 0);
  assert.equal(wrong.review["lcat-math-1"].dueAt > now, true);
  assert.deepEqual(progressLib.dueReviewIds(wrong, "LCAT", now), []);
  assert.deepEqual(progressLib.dueReviewIds(wrong, "LCAT", now + progressLib.REVIEW_STEPS_MS[0]), ["lcat-math-1"]);
  assert.equal(progressLib.nextReviewDueAt(wrong, "LCAT", now), wrong.review["lcat-math-1"].dueAt);
  assert.equal(progressLib.nextReviewDueAt(wrong, "NET", now), null);

  const fixed = progressLib.recordAnswer(wrong, "lcat-math-1", "LCAT", true, now + 1);
  assert.equal(progressLib.progressCounts(fixed, "LCAT").wrong, 0);
  assert.equal(fixed.review["lcat-math-1"].step, 1);
  assert.equal(fixed.review["lcat-math-1"].lastResult, "correct");
  assert.equal(progressLib.progressCounts(fixed, "LCAT").seen, 1);

  // Bad stored data is rejected, not half-loaded.
  assert.equal(progressLib.normalizeProgress(null), null);
  assert.equal(progressLib.normalizeProgress({ seen: { a: 4 } }), null);
  const accepted = progressLib.normalizeProgress({
    seen: { a: "LCAT" }, wrong: { a: "LCAT" }, examDates: { LCAT: "2026-12-23" },
    review: { a: { examCode: "LCAT", dueAt: now, step: 0, lastResult: "wrong" } },
    updatedAt: now,
  });
  assert.equal(accepted.seen.a, "LCAT");
  assert.equal(accepted.examDates.LCAT, "2026-12-23");

  // Progress backup: a code round-trips progress and weak-topic history.
  const progressRaw = JSON.stringify({ ...accepted, updatedAt: now });
  const historyRaw = JSON.stringify({
    topics: { "LCAT::MATH::Percentages": { examCode: "LCAT", subjectCode: "MATH", topic: "Percentages", answered: 2, correct: 1, timeMs: 0, timedAnswers: 0 } },
    mocks: [],
    updatedAt: now,
  });
  const backupCode = backupLib.encodeProgressBackup(progressRaw, historyRaw);
  assert.match(backupCode, /^ARTHIC1\.[A-Za-z0-9_-]+$/);
  const decodedBackup = backupLib.decodeProgressBackup(backupCode);
  assert.equal(decodedBackup.progress.seen.a, "LCAT");
  assert.equal(decodedBackup.progress.examDates.LCAT, "2026-12-23");
  assert.equal(decodedBackup.history.topics["LCAT::MATH::Percentages"].answered, 2);
  assert.equal(backupLib.decodeProgressBackup("not-a-code"), null);
  assert.equal(backupLib.decodeProgressBackup("ARTHIC1.bm90LWpzb24="), null);
  assert.equal(backupLib.decodeProgressBackup("ARTHIC1." + btoa(JSON.stringify({ progress: "{}", history: null }))), null);

  // Sprint plan: day count follows the saved exam date and caps at 14 days.
  const questions = new Map([
    ["lcat-math-1", { id: "lcat-math-1", examCode: "LCAT", subjectCode: "MATH", topic: "Percentages" }],
  ]);
  const noDate = buildSprintPlan("LCAT", progressLib.emptyProgress(), questions, now);
  assert.equal(noDate.days.length, 7);
  assert.equal(noDate.days[0].isToday, true);
  assert.equal(noDate.days.every((day) => day.actions.length > 0), true);

  const examToday = buildSprintPlan("LCAT", { ...progressLib.emptyProgress(), examDates: { LCAT: "2026-12-18" } }, questions, now);
  assert.equal(examToday.days.length, 1);
  assert.equal(examToday.days[0].isExamDay, true);
  assert.match(examToday.headline, /is today/);

  const fiveDays = buildSprintPlan("LCAT", { ...progressLib.emptyProgress(), examDates: { LCAT: "2026-12-23" } }, questions, now);
  assert.equal(fiveDays.days.length, 6);
  assert.equal(fiveDays.days[0].daysLeft, 5);
  assert.equal(fiveDays.days.at(-1).isExamDay, true);
  assert.equal(fiveDays.days.at(-1).daysLeft, 0);
  assert.match(fiveDays.headline, /^5 days left until LCAT/);

  const farAway = buildSprintPlan("LCAT", { ...progressLib.emptyProgress(), examDates: { LCAT: "2027-03-01" } }, questions, now);
  assert.equal(farAway.days.length, 7);
  assert.match(farAway.note, /next 7 days/);

  const weakSprint = buildSprintPlan("LCAT", { ...progressLib.emptyProgress(), wrong: { "lcat-math-1": "LCAT" }, examDates: { LCAT: "2026-12-23" } }, questions, now);
  assert.match(weakSprint.days[0].detail, /Weak topic: Percentages/);
  assert.equal(weakSprint.days[0].actions.some((action) => action.href.includes("pool=WEAK")), true);

  const brokenNoDate = buildDailyPlan("LCAT", { ...wrong, examDates: {} }, questions, now);
  assert.equal(brokenNoDate.tasks.some((task) => task.title === "Set your exam date"), true);

  // Offline pack: exactly ten complete questions per track, unique IDs, and
  // every answer key matches an option.
  const trackCounts = {};
  const ids = new Set();
  for (const question of OFFLINE_SAMPLES) {
    trackCounts[question.examCode] = (trackCounts[question.examCode] ?? 0) + 1;
    assert.equal(ids.has(question.id), false, `duplicate offline id ${question.id}`);
    ids.add(question.id);
    assert.equal(question.options.length >= 2, true, `${question.id} needs options`);
    assert.equal(question.options.some((option) => option.key === question.answer), true, `${question.id} answer key`);
    assert.equal(Boolean(question.explanation && question.explanation.trim()), true, `${question.id} explanation`);
    assert.equal(Boolean(question.takeaway && question.takeaway.trim()), true, `${question.id} takeaway`);
  }
  assert.deepEqual(trackCounts, { LCAT: 10, NET: 10, CSS: 10, MDCAT: 10 });

  console.log("Unit tests passed (score bands, countdown, progress, backup, sprint plan, offline pack).");
} finally {
  await server.close();
}
