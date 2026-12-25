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

const store = new Map();
const fakeStorage = {
  getItem: (key) => (store.has(key) ? store.get(key) : null),
  setItem: (key, value) => { store.set(key, String(value)); },
  removeItem: (key) => { store.delete(key); },
};
const previousWindow = globalThis.window;
globalThis.window = { localStorage: fakeStorage };

try {
  const {
    HISTORY_STORAGE_KEY,
    normalizeHistory,
    recordAttempt,
    recordMockSession,
    clearHistory,
    loadHistory,
  } = await server.ssrLoadModule("/src/lib/local-history.ts");
  const { buildProgressReport, formatDuration, formatPace, formatReportDate } = await server.ssrLoadModule("/src/lib/progress-report.ts");
  const { scoreBand } = await server.ssrLoadModule("/src/lib/result-card.ts");
  assert.equal(scoreBand(80), "Strong");
  assert.equal(scoreBand(50), "Getting there");
  assert.equal(scoreBand(49), "Needs work");
  assert.equal(scoreBand(NaN), "Getting started");

  assert.equal(HISTORY_STORAGE_KEY, "arthic:practice-history:v1");
  assert.equal(normalizeHistory("bad"), null);
  assert.deepEqual(loadHistory(), { topics: {}, mocks: [], updatedAt: 0 });

  // Recording answers keeps accuracy by subject and topic, and measured time.
  recordAttempt({ examCode: "LCAT", subjectCode: "MATH", topic: "Percentages", isCorrect: false, timeMs: 12000 });
  recordAttempt({ examCode: "LCAT", subjectCode: "MATH", topic: "Percentages", isCorrect: true, timeMs: 8000 });
  recordAttempt({ examCode: "LCAT", subjectCode: "VERBAL", topic: "Vocabulary in context", isCorrect: true, timeMs: 20000 });
  recordAttempt({ examCode: "LCAT", subjectCode: "VERBAL", topic: "Vocabulary in context", isCorrect: true, timeMs: 20000 });
  recordAttempt({ examCode: "LCAT", subjectCode: "VERBAL", topic: "Vocabulary in context", isCorrect: true, timeMs: 20000 });
  recordAttempt({ examCode: "NET", subjectCode: "PHY", topic: "Motion", isCorrect: false, timeMs: 15000 });
  // An answer without a measured time still counts for accuracy.
  recordAttempt({ examCode: "LCAT", subjectCode: "MATH", topic: "Algebra", isCorrect: true });

  const saved = loadHistory();
  assert.equal(Object.keys(saved.topics).length, 4);
  assert.equal(saved.topics["LCAT::MATH::Percentages"].answered, 2);
  assert.equal(saved.topics["LCAT::MATH::Percentages"].correct, 1);
  assert.equal(saved.topics["LCAT::MATH::Percentages"].timeMs, 20000);
  assert.equal(saved.topics["LCAT::MATH::Percentages"].timedAnswers, 2);
  assert.equal(saved.topics["LCAT::MATH::Algebra"].timedAnswers, 0);

  // Mocks are stored newest first and capped at 50.
  recordMockSession({
    examCode: "LCAT", type: "MOCK", correct: 7, total: 10, answered: 10, durationMs: 120000,
    finishedAt: new Date(2026, 11, 10, 10, 0, 0).getTime(),
  });
  recordMockSession({
    examCode: "LCAT", type: "FULL_MOCK", correct: 45, total: 90, answered: 88, durationMs: 5400000,
    finishedAt: new Date(2026, 11, 17, 10, 0, 0).getTime(),
  });
  recordMockSession({
    examCode: "NET", type: "MOCK", correct: 5, total: 10, answered: 10, durationMs: 60000,
    finishedAt: new Date(2026, 11, 18, 10, 0, 0).getTime(),
  });
  for (let index = 0; index < 52; index += 1) {
    recordMockSession({
      examCode: "CSS", type: "MOCK", correct: 1, total: 10, answered: 10, durationMs: 1000,
      finishedAt: 1000 + index,
    });
  }
  const capped = loadHistory();
  assert.equal(capped.mocks.length, 50);
  assert.equal(capped.mocks[0].examCode, "NET");
  assert.equal(capped.mocks.filter((mock) => mock.examCode === "LCAT").length, 2);

  const report = buildProgressReport(capped, "LCAT");
  assert.equal(report.examName, "LCAT");
  assert.equal(report.answered, 6);
  assert.equal(report.correct, 5);
  assert.equal(report.accuracy, 83);
  assert.equal(report.subjects.length, 2);
  assert.deepEqual(report.subjects.map((subject) => subject.subjectLabel), ["Mathematics", "Verbal reasoning"]);

  // Subject aggregates come from the topic rows for this track only.
  const math = report.subjects.find((subject) => subject.subjectCode === "MATH");
  const verbal = report.subjects.find((subject) => subject.subjectCode === "VERBAL");
  assert.equal(math.answered, 3);
  assert.equal(math.correct, 2);
  assert.equal(math.accuracy, 67);
  assert.equal(math.avgTimeMs, 10000);
  assert.equal(verbal.answered, 3);
  assert.equal(verbal.correct, 3);
  assert.equal(verbal.accuracy, 100);
  assert.equal(verbal.avgTimeMs, 20000);

  // Topics list weakest first and includes the subject name.
  assert.equal(report.topics.length, 3);
  assert.equal(report.topics[0].topic, "Percentages");
  assert.equal(report.topics[0].accuracy, 50);
  assert.equal(report.topics[0].subjectLabel, "Mathematics");
  assert.equal(report.topics[0].avgTimeMs, 10000);
  assert.equal(report.totalTopics, 3);

  // Mocks filtered by track, newest first, with pace per question.
  assert.equal(report.mocks.length, 2);
  assert.equal(report.mocks[0].typeLabel, "Full mock");
  assert.equal(report.mocks[0].correct, 45);
  assert.equal(report.mocks[0].total, 90);
  assert.equal(report.mocks[0].accuracy, 50);
  assert.equal(Math.round(report.mocks[0].avgMs), 60000);
  assert.equal(report.mocks[0].dateLabel, formatReportDate(new Date(2026, 11, 17, 10, 0, 0).getTime()));
  assert.equal(report.mocks[1].typeLabel, "Timed mock");
  assert.equal(report.mocks[1].accuracy, 70);
  assert.equal(Math.round(report.mocks[1].avgMs), 12000);

  // Overall pace: practice time plus mock time, over timed answers plus mock questions.
  const expectedAvg = (20000 + 60000 + 120000 + 5400000) / (5 + 10 + 90);
  assert.ok(Math.abs(report.avgTimeMs - expectedAvg) < 0.01);
  assert.equal(formatPace(10000), "10s");
  assert.equal(formatPace(105000), "1m 45s");
  assert.equal(formatDuration(135000), "2m 15s");
  assert.equal(formatDuration(0), "0s");

  // A track with no data gives an empty report, not a crash.
  const empty = buildProgressReport(loadHistory(), "MDCAT");
  assert.equal(empty.answered, 0);
  assert.equal(empty.accuracy, null);
  assert.equal(empty.avgTimeMs, null);
  assert.equal(empty.subjects.length, 0);
  assert.equal(empty.topics.length, 0);
  assert.equal(empty.mocks.length, 0);

  // Bad saved data is cleaned and ignored.
  const cleaned = normalizeHistory({
    topics: {
      good: { examCode: "LCAT", subjectCode: "MATH", topic: "Ratios", answered: 3, correct: 9, timeMs: -2, timedAnswers: 5 },
      badExam: { examCode: "ECAT", subjectCode: "MATH", topic: "Ratios", answered: 1, correct: 0 },
      zero: { examCode: "LCAT", subjectCode: "MATH", topic: "Zero", answered: 0, correct: 0 },
    },
    mocks: [
      { examCode: "LCAT", type: "MOCK", correct: 5, total: 10, answered: 8, durationMs: 1000, finishedAt: 5000 },
      { examCode: "LCAT", type: "OTHER", total: 10 },
      { examCode: "LCAT", type: "MOCK", total: 10 },
    ],
    updatedAt: 5000,
  });
  assert.equal(Object.keys(cleaned.topics).length, 1);
  assert.equal(cleaned.topics["LCAT::MATH::Ratios"].correct, 3);
  assert.equal(cleaned.topics["LCAT::MATH::Ratios"].timeMs, 0);
  assert.equal(cleaned.topics["LCAT::MATH::Ratios"].timedAnswers, 3);
  assert.equal(cleaned.mocks.length, 1);
  assert.equal(cleaned.mocks[0].correct, 5);

  // Clearing removes the saved key and empties the report.
  clearHistory();
  assert.equal(store.has(HISTORY_STORAGE_KEY), false);
  assert.deepEqual(loadHistory(), { topics: {}, mocks: [], updatedAt: loadHistory().updatedAt });

  console.log("Progress report tests passed:");
  console.log("- answered questions are grouped into accuracy by subject and topic");
  console.log("- mock scores keep their score, date and pace per question");
  console.log("- average time per question uses timed practice answers and mock sessions");
  console.log("- bad saved history is cleaned and clearing removes the local key");
} finally {
  if (previousWindow === undefined) delete globalThis.window;
  else globalThis.window = previousWindow;
  await server.close();
}
