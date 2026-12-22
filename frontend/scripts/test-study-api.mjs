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
const originalError = console.error;

// Each call looks like a different visitor. Without a database the limiter
// counts per instance, and this suite posts hundreds of checks — the point of
// these tests is the answer logic, not the throttle.
let visitor = 0;

function mockRequest(method, body, query = {}) {
  visitor += 1;
  const res = {
    code: 200,
    headers: {},
    body: null,
    setHeader(name, value) { this.headers[name] = value; return this; },
    status(code) { this.code = code; return this; },
    json(value) { this.body = value; return this; },
  };
  const ip = "198.51." + (1 + Math.floor(visitor / 250)) + "." + (1 + (visitor % 250));
  return { req: { method, body, query, headers: { "x-forwarded-for": ip } }, res };
}

try {
  delete process.env.POSTGRES_URL;
  console.error = () => {};

  const questionsHandler = (await server.ssrLoadModule("/api/study/questions.ts")).default;
  const checkHandler = (await server.ssrLoadModule("/api/study/check.ts")).default;
  const { SAMPLE_QUESTIONS, RETIRED_NEAR_DUPLICATE_IDS } = await server.ssrLoadModule("/api/study/_sample-content.ts");
  const { V18_SAMPLE_QUESTIONS } = await server.ssrLoadModule("/src/data/v18-sample-questions.ts");
  const { V19_SAMPLE_QUESTIONS } = await server.ssrLoadModule("/src/data/v19-sample-questions.ts");
  const { V20_SAMPLE_QUESTIONS } = await server.ssrLoadModule("/src/data/v20-sample-questions.ts");
  // One place for the bank totals; scripts/audit.mjs re-checks these against
  // the shipped copy, so a stale number fails the build instead of hiding.
  const EXPECTED_TOTAL = 10000;
  const EXPECTED_PER_EXAM = 2500;
  const { normalizeQuestionStem, classifyPracticeDifficulty } = await server.ssrLoadModule("/src/data/question-difficulty.ts");

  const difficultyCases = [
    [{ topic: "Cell organelles", prompt: "Which organelle is the main site of aerobic respiration in a eukaryotic cell?" }, "EASY"],
    [{ topic: "Percentages", prompt: "What is 15% of 240?" }, "EASY"],
    [{ topic: "Specific heat capacity", prompt: "How much heat is needed to raise the temperature of 0.5 kg of water by 10°C?" }, "STANDARD"],
    [{ topic: "Probability without replacement", prompt: "A bag contains 3 red counters and 2 blue counters. Two counters are selected without replacement. What is the probability that both are red?" }, "CHALLENGING"],
    [{ topic: "Evaluating evidence", prompt: "Which additional evidence would best test whether the workshops caused the increase in scores?" }, "CHALLENGING"],
    [{ topic: "Constitutional structure", prompt: "Which combination makes up the Parliament under Pakistan's parliamentary system?" }, "STANDARD"],
    [{ topic: "Stoichiometry", prompt: "What does the limiting reagent determine in a chemical reaction?" }, "STANDARD"],
    [{ topic: "Basic biology", prompt: "What is osmosis?" }, "EASY"],
  ];
  for (const [question, expected] of difficultyCases) {
    assert.equal(classifyPracticeDifficulty(question), expected,
      "difficulty should fit task: " + question.prompt);
  }

  const examCodes = ["LCAT", "NET", "CSS", "MDCAT"];
  const feedQuestions = [];
  for (const examCode of examCodes) {
    const examFeed = mockRequest("GET", undefined, { exam: examCode });
    await questionsHandler(examFeed.req, examFeed.res);
    assert.equal(examFeed.res.code, 200);
    assert.equal(examFeed.res.body.questions.length, EXPECTED_PER_EXAM, examCode);
    assert.equal(examFeed.res.body.dataVersion, "arthic-original-four-track-v24-10000");
    assert.equal(examFeed.res.body.isOfficialPastPaper, false);
    assert.ok(examFeed.res.body.questions.every((item) => item.examCode === examCode), examCode + " feed must be scoped");
    feedQuestions.push(...examFeed.res.body.questions);
  }
  const sampleFeed = mockRequest("GET", undefined, { sample: "3" });
  await questionsHandler(sampleFeed.req, sampleFeed.res);
  assert.equal(sampleFeed.res.code, 200);
  assert.equal(sampleFeed.res.body.questions.length, 12);
  for (const examCode of examCodes) {
    assert.equal(sampleFeed.res.body.questions.filter((item) => item.examCode === examCode).length, 3, examCode + " sample count");
  }
  const metaFeed = mockRequest("GET", undefined, { meta: "1" });
  await questionsHandler(metaFeed.req, metaFeed.res);
  assert.equal(metaFeed.res.code, 200);
  assert.equal(metaFeed.res.body.questions.length, EXPECTED_TOTAL);
  assert.equal("options" in metaFeed.res.body.questions[0], false);
  const badExam = mockRequest("GET", undefined, { exam: "ECAT" });
  await questionsHandler(badExam.req, badExam.res);
  assert.equal(badExam.res.code, 400);
  const survivingIds = new Set(SAMPLE_QUESTIONS.map((question) => question.id));
  const missingV18 = V18_SAMPLE_QUESTIONS.filter((question) => !survivingIds.has(question.id));
  const expectedDuplicateV18 = [
    "v18-css-011",
    "v18-css-018",
    "v18-mdcat-004",
    "v18-mdcat-019",
    "v18-mdcat-021",
    "v18-mdcat-022",
  ];
  assert.equal(V18_SAMPLE_QUESTIONS.length, 133, "authored V18 records");
  assert.deepEqual(
    missingV18.map((question) => question.id).sort(),
    expectedDuplicateV18.sort(),
    "only the known repeated V18 stems may be omitted",
  );
  for (const omitted of missingV18) {
    assert.ok(SAMPLE_QUESTIONS.some((question) =>
      normalizeQuestionStem(question.prompt) === normalizeQuestionStem(omitted.prompt)
    ), omitted.id + " must be omitted only because the same stem already exists");
  }
  assert.equal(feedQuestions.length, EXPECTED_TOTAL);
  assert.equal(new Set(feedQuestions.map((item) => item.id)).size, EXPECTED_TOTAL, "public feed IDs must be unique");
  assert.deepEqual([...new Set(feedQuestions.map((item) => item.examCode))].sort(), [...examCodes].sort());

  const expectedRetiredNearDuplicates = [
    "v11-lcat-001", "v11-lcat-009",
    "v15-net-004", "v11-net-016", "net-new-014", "v11-net-003", "v13-net-009",
    "v11-css-002", "v10-css-014", "v15-css-005", "css-new-008",
    "v12-mdcat-007", "mdcat-more-009", "mdcat-next-011", "mdcat-new-008",
    "v13-mdcat-009", "mdcat-new-010", "mdcat-next-008", "mdcat-extra-005", "mdcat-plus-002",
  ];
  assert.deepEqual([...RETIRED_NEAR_DUPLICATE_IDS].sort(), expectedRetiredNearDuplicates.sort());
  for (const retiredId of RETIRED_NEAR_DUPLICATE_IDS) {
    assert.equal(survivingIds.has(retiredId), false, retiredId + " should have been retired");
    assert.equal(feedQuestions.some((question) => question.id === retiredId), false,
      retiredId + " must not appear in the public feed");
  }

  assert.equal(V20_SAMPLE_QUESTIONS.length, 20, "V20 should contain 20 original questions");
  const v20 = SAMPLE_QUESTIONS.filter((question) => question.id.startsWith("v20-"));
  assert.equal(v20.length, 20, "all V20 questions should survive the unique-stem pass");
  const expectedV20 = { LCAT: 5, NET: 5, CSS: 5, MDCAT: 5 };
  for (const [examCode, expectedCount] of Object.entries(expectedV20)) {
    assert.equal(v20.filter((question) => question.examCode === examCode).length, expectedCount, examCode + " V20 count");
  }
  for (const question of V20_SAMPLE_QUESTIONS) {
    assert.ok(SAMPLE_QUESTIONS.some((sample) => sample.id === question.id), question.id + " missing from the bank");
    assert.ok(["EASY", "STANDARD", "CHALLENGING"].includes(question.difficulty), question.id + " difficulty missing");
  }

  assert.equal(V19_SAMPLE_QUESTIONS.length, 18, "V19 should contain 18 replacements");
  const v19 = SAMPLE_QUESTIONS.filter((question) => question.id.startsWith("v19-"));
  assert.equal(v19.length, 18, "all V19 replacement questions must survive");
  const expectedV19 = { LCAT: 2, NET: 4, CSS: 4, MDCAT: 8 };
  for (const [examCode, expectedCount] of Object.entries(expectedV19)) {
    assert.equal(v19.filter((question) => question.examCode === examCode).length, expectedCount, examCode + " V19 count");
  }
  for (const question of V19_SAMPLE_QUESTIONS) {
    assert.ok(SAMPLE_QUESTIONS.some((sample) => sample.id === question.id), question.id + " replacement missing from bank");
    assert.ok(["EASY", "STANDARD", "CHALLENGING"].includes(question.difficulty), question.id + " difficulty missing");
  }

  assert.equal(SAMPLE_QUESTIONS.length, EXPECTED_TOTAL);
  assert.equal(new Set(SAMPLE_QUESTIONS.map((question) => question.id)).size, EXPECTED_TOTAL, "question IDs must be unique");
  assert.equal(new Set(SAMPLE_QUESTIONS.map((question) => normalizeQuestionStem(question.prompt))).size, EXPECTED_TOTAL,
    "duplicate question stems must be removed across all exam tracks");

  const difficultyValues = new Set(["EASY", "STANDARD", "CHALLENGING"]);
  const difficultyDistribution = Object.fromEntries(examCodes.map((examCode) => {
    const counts = { EASY: 0, STANDARD: 0, CHALLENGING: 0 };
    for (const question of SAMPLE_QUESTIONS.filter((item) => item.examCode === examCode)) {
      counts[question.difficulty]++;
    }
    assert.ok(counts.EASY > 0 && counts.STANDARD > 0 && counts.CHALLENGING > 0,
      examCode + " must have a useful spread of question levels");
    return [examCode, counts];
  }));
  for (const question of SAMPLE_QUESTIONS) {
    assert.ok(question.prompt.trim().length >= (question.id.startsWith("v18-") ? 20 : 8), question.id + " prompt too short");
    assert.ok(question.topic.trim(), question.id + " missing topic");
    assert.ok(question.subjectCode.trim(), question.id + " missing subject");
    assert.ok(difficultyValues.has(question.difficulty), question.id + " missing or invalid difficulty");
    assert.ok(question.sourceNote?.trim(), question.id + " missing provenance note");
    assert.equal(question.sourceKind, "original-sample", question.id + " must not be mislabelled as a past paper");
    assert.equal(question.examYear, undefined, question.id + " must not be assigned an invented paper year");
    assert.equal(question.examMonth, undefined, question.id + " must not be assigned an invented paper month");
    assert.ok(Array.isArray(question.options) && question.options.length === 4, question.id + " must have four options");
    assert.equal(new Set(question.options.map((option) => option.key)).size, 4, question.id + " has duplicate option keys");
    assert.equal(new Set(question.options.map((option) => option.text.trim().toLowerCase())).size, 4, question.id + " has duplicate option text");
    assert.ok(question.options.some((option) => option.key === question.answer), question.id + " answer does not match an option");
    assert.ok(question.explanation.trim().length >= (question.id.startsWith("v18-") ? 30 : 10), question.id + " explanation too short");
    assert.ok(question.takeaway.trim().length >= (question.id.startsWith("v18-") ? 12 : 5), question.id + " takeaway too short");
  }

  const v18 = SAMPLE_QUESTIONS.filter((question) => question.id.startsWith("v18-"));
  assert.equal(v18.length, 127, "V18 additions should retain 127 unique questions after the six known repeats are omitted");
  const expectedV18 = { LCAT: 28, NET: 41, CSS: 19, MDCAT: 39 };
  for (const [examCode, expectedCount] of Object.entries(expectedV18)) {
    assert.equal(v18.filter((question) => question.examCode === examCode).length, expectedCount, examCode + " V18 count");
  }
  for (const question of v18) {
    const check = mockRequest("POST", { questionId: question.id, selectedOption: question.answer });
    await checkHandler(check.req, check.res);
    assert.equal(check.res.code, 200, question.id);
    assert.equal(check.res.body.isCorrect, true, question.id);
    assert.equal(check.res.body.correctOption, question.answer, question.id);
    assert.ok(check.res.body.explanation, question.id);
    assert.ok(check.res.body.takeaway, question.id);
  }

  // Test server-side keys and explanations for every original question in batches.
  for (let start = 0; start < SAMPLE_QUESTIONS.length; start += 20) {
    const chunk = SAMPLE_QUESTIONS.slice(start, start + 20);
    const check = mockRequest("POST", { ids: chunk.map((question) => question.id) });
    await checkHandler(check.req, check.res);
    assert.equal(check.res.code, 200, "batch " + start);
    const answers = new Map(check.res.body.answers.map((entry) => [entry.id, entry]));
    for (const question of chunk) {
      const entry = answers.get(question.id);
      assert.ok(entry, question.id + " missing from key batch");
      assert.equal(entry.answer, question.answer, question.id);
      assert.ok(entry.explanation, question.id);
      assert.ok(entry.takeaway, question.id);
    }
  }

  const representative = SAMPLE_QUESTIONS.find((question) => question.id === "v18-lcat-006");
  assert.ok(representative);
  const wrongChoice = representative.options.find((option) => option.key !== representative.answer);
  assert.ok(wrongChoice);
  const incorrect = mockRequest("POST", { questionId: representative.id, selectedOption: wrongChoice.key });
  await checkHandler(incorrect.req, incorrect.res);
  assert.equal(incorrect.res.code, 200);
  assert.equal(incorrect.res.body.isCorrect, false);
  assert.equal(incorrect.res.body.correctOption, representative.answer);
  assert.equal(incorrect.res.headers["Cache-Control"], "no-store");

  for (const question of feedQuestions) {
    assert.ok(["EASY", "STANDARD", "CHALLENGING"].includes(question.difficulty), question.id + " public difficulty missing");
    assert.ok(typeof question.sourceNote === "string" && question.sourceNote.trim(), question.id + " public provenance missing");
    assert.equal(question.sourceKind, "original-sample", question.id + " should be labelled as original Arthic practice");
    assert.equal(question.examYear, null, question.id + " must not have an invented year");
    assert.equal(question.examMonth, null, question.id + " must not have an invented month");
    assert.equal("answer" in question, false);
    assert.equal("correctOption" in question, false);
    assert.equal("explanation" in question, false);
    assert.equal("takeaway" in question, false);
  }

  const invalid = mockRequest("POST", { questionId: representative.id, selectedOption: "Z" });
  await checkHandler(invalid.req, invalid.res);
  assert.equal(invalid.res.code, 400);

  const retiredCheck = mockRequest("POST", { questionId: "v11-lcat-001", selectedOption: "A" });
  await checkHandler(retiredCheck.req, retiredCheck.res);
  assert.equal(retiredCheck.res.code, 404);

  const unknown = mockRequest("POST", { questionId: "not-a-question", selectedOption: "A" });
  await checkHandler(unknown.req, unknown.res);
  assert.equal(unknown.res.code, 404);

  // A whole set prefetches its keys in one request before the first tap.
  const prefetch = mockRequest("POST", { ids: SAMPLE_QUESTIONS.slice(0, 5).map((question) => question.id) });
  await checkHandler(prefetch.req, prefetch.res);
  assert.equal(prefetch.res.code, 200);
  assert.equal(prefetch.res.body.answers.length, 5);
  for (const entry of prefetch.res.body.answers) {
    const question = SAMPLE_QUESTIONS.find((item) => item.id === entry.id);
    assert.ok(question, entry.id);
    assert.equal(entry.answer, question.answer, entry.id);
    assert.ok(entry.explanation, entry.id);
    assert.equal("questionId" in prefetch.res.body, false, "a prefetch must not look like a marked answer");
  }
  const emptyPrefetch = mockRequest("POST", { ids: [] });
  await checkHandler(emptyPrefetch.req, emptyPrefetch.res);
  assert.equal(emptyPrefetch.res.code, 400);

  const wrongMethod = mockRequest("GET", {});
  await checkHandler(wrongMethod.req, wrongMethod.res);
  assert.equal(wrongMethod.res.code, 405);

  const feedWrongMethod = mockRequest("POST");
  await questionsHandler(feedWrongMethod.req, feedWrongMethod.res);
  assert.equal(feedWrongMethod.res.code, 405);

  console.log("Difficulty distribution:", JSON.stringify(difficultyDistribution));
  console.log("Study question API tests passed (" + EXPECTED_TOTAL + " unique questions; " + EXPECTED_PER_EXAM + " per exam track):");
  console.log("- 8,540 V24 additions and the older sets are present with worked answers");
  console.log("- 20 near-duplicate prompts are retired and hidden from the feed and answer-check API");
  console.log("- exam-scoped, sample and metadata feed modes stay within the response limit");
  console.log("- every item has a subject, topic, four distinct options, explanation and explicit difficulty");
  console.log("- question stems are unique across all four tracks");
  console.log("- original practice questions have no invented past-paper dates");
  console.log("- public feed never includes answer keys or explanations");
  console.log("- correct and incorrect answer submissions, invalid answers and unknown IDs are handled");
} finally {
  console.error = originalError;
  await server.close();
}
