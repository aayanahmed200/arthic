import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "./offline-network.mjs";
import { createServer } from "vite";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const server = await createServer({ root, configFile: path.join(root, "vite.config.ts"), server: { middlewareMode: true }, appType: "custom" });
try {
  const { parseQuestionDraft, EXAM_CODES } = await server.ssrLoadModule("/api/_question-bank-validation.ts");
  const { SAMPLE_QUESTIONS } = await server.ssrLoadModule("/api/study/_sample-content.ts");
  const { normalizeQuestionStem } = await server.ssrLoadModule("/src/data/question-difficulty.ts");
  assert.equal(SAMPLE_QUESTIONS.length, 10000, "the published demo bank has 10,000 unique questions");
  for (const examCode of ["LCAT", "NET", "CSS", "MDCAT"]) {
    assert.equal(SAMPLE_QUESTIONS.filter((question) => question.examCode === examCode).length, 2500,
      examCode + " should have 2,500 questions");
  }
  assert.equal(new Set(SAMPLE_QUESTIONS.map((question) => question.id)).size, SAMPLE_QUESTIONS.length,
    "question IDs must be unique");
  assert.equal(new Set(SAMPLE_QUESTIONS.map((question) => normalizeQuestionStem(question.prompt))).size, SAMPLE_QUESTIONS.length,
    "question stems must be unique after normalisation");

  const newest = ["v20-", "v21-", "v22-", "v23-", "v24-"].flatMap((prefix) => {
    const set = SAMPLE_QUESTIONS.filter((question) => question.id.startsWith(prefix));
    assert.equal(set.length, prefix === "v20-" ? 20 : prefix === "v23-" ? 284 : prefix === "v24-" ? 8540 : 48, prefix + " should serve every question it authors");
    return set;
  });
  for (const examCode of ["LCAT", "NET", "CSS", "MDCAT"]) {
    assert.equal(newest.filter((question) => question.id.startsWith("v23-") && question.examCode === examCode).length, 71,
      examCode + " should gain 71 questions in v23");
    assert.equal(newest.filter((question) => question.id.startsWith("v24-") && question.examCode === examCode).length, 2135,
      examCode + " should gain 2,135 questions in v24");
  }
  for (const version of ["v21-", "v22-"]) {
    assert.equal(newest.filter((question) => question.id.startsWith(version)).length, 48,
      version + " adds twelve questions to each exam track");
  }
  // The newest sets must land reasoning, not recall: every item carries a
  // worked explanation long enough to teach the step it tests.
  for (const question of newest.filter((entry) => entry.id.startsWith("v22-") || entry.id.startsWith("v23-"))) {
    assert.ok(question.explanation.trim().length > 60, question.id + " needs a worked explanation");
  }
  for (const question of newest) {
    assert.ok(["EASY", "STANDARD", "CHALLENGING"].includes(question.difficulty),
      question.id + " needs an explicit difficulty label");
    assert.equal(question.sourceKind, "original-sample", question.id + " should retain original provenance");
    assert.equal(question.examYear ?? null, null, question.id + " must not be assigned an invented paper year");
    assert.equal(question.examMonth ?? null, null, question.id + " must not be assigned an invented paper month");
    assert.equal(question.options.length, 4, question.id + " must have four answer choices");
    assert.equal(new Set(question.options.map((option) => option.key)).size, 4,
      question.id + " must have four distinct option keys");
    assert.ok(question.options.some((option) => option.key === question.answer),
      question.id + " must have an answer key that matches one of its options");
    assert.ok(question.explanation.trim().length > 20, question.id + " needs a worked explanation");
    assert.ok(question.takeaway.trim().length > 8, question.id + " needs a useful takeaway");
  }
  console.log("Question-bank editorial checks passed: track balance, unique stems, explicit difficulty, source dates and worked answers.");

  const previousQuestionFeedUrl = process.env.POSTGRES_URL;
  delete process.env.POSTGRES_URL;
  try {
    const questionsHandler = (await server.ssrLoadModule("/api/study/questions.ts")).default;
    const feedRes = {
      code: 200, headers: {}, body: null,
      setHeader(name, value) { this.headers[name] = value; return this; },
      status(code) { this.code = code; return this; },
      json(value) { this.body = value; return this; },
    };
    await questionsHandler({ method: "GET", headers: {}, query: { exam: "MDCAT" } }, feedRes);
    assert.equal(feedRes.code, 200);
    assert.equal(feedRes.body.dataVersion, "arthic-original-four-track-v24-10000");
    assert.equal(feedRes.body.questions.length, 2500);
    assert.ok(feedRes.body.questions.every((question) =>
      !("answer" in question) && !("answerKey" in question) &&
      !("explanation" in question) && !("takeaway" in question)),
      "the public question feed must not expose answer keys or explanations");
    const sampleRes = {
      code: 200, headers: {}, body: null,
      setHeader(name, value) { this.headers[name] = value; return this; },
      status(code) { this.code = code; return this; },
      json(value) { this.body = value; return this; },
    };
    await questionsHandler({ method: "GET", headers: {}, query: { sample: "3" } }, sampleRes);
    assert.equal(sampleRes.body.questions.length, 12);
    const metaRes = {
      code: 200, headers: {}, body: null,
      setHeader(name, value) { this.headers[name] = value; return this; },
      status(code) { this.code = code; return this; },
      json(value) { this.body = value; return this; },
    };
    await questionsHandler({ method: "GET", headers: {}, query: { meta: "1" } }, metaRes);
    assert.equal(metaRes.body.questions.length, 10000);
    assert.equal("options" in metaRes.body.questions[0], false);
  } finally {
    if (previousQuestionFeedUrl === undefined) delete process.env.POSTGRES_URL;
    else process.env.POSTGRES_URL = previousQuestionFeedUrl;
  }

  const base = {
    examCode: "MDCAT", subjectCode: "BIO", topic: "Cell biology",
    prompt: "Which organelle stores most of a eukaryotic cell's genetic material?",
    instruction: "Choose one answer.",
    options: [{ key: "A", text: "Ribosome" }, { key: "B", text: "Nucleus" }, { key: "C", text: "Golgi apparatus" }, { key: "D", text: "Lysosome" }],
    answerKey: "B", explanation: "The nucleus contains most of a eukaryotic cell's DNA.",
    takeaway: "The nucleus stores most of the cell's genetic material.",
    sourceKind: "original-sample", sourceNote: "", difficulty: "EASY",
    examYear: null, examMonth: null, examSession: null,
  };
  const valid = parseQuestionDraft(base);
  assert.equal(valid.ok, true);
  assert.ok(EXAM_CODES.includes("MDCAT"));
  assert.ok(EXAM_CODES.includes("LCAT"));
  assert.ok(EXAM_CODES.includes("NET"));
  assert.ok(EXAM_CODES.includes("CSS"));
  assert.equal(EXAM_CODES.includes("ECAT"), false);
  assert.equal(valid.value.answerKey, "B");
  for (const [name, patch] of [
    ["unsupported exam", { examCode: "UNKNOWN" }],
    ["missing prompt", { prompt: "" }],
    ["duplicate options", { options: [{ key: "A", text: "One" }, { key: "A", text: "Two" }] }],
    ["missing answer option", { answerKey: "F" }],
    ["licensed content without source note", { sourceKind: "licensed", sourceNote: "" }],
    ["missing difficulty", { difficulty: "" }],
    ["past paper without date", { sourceKind: "past-paper", sourceNote: "FPSC CSS MPT paper" }],
    ["past paper with invalid month", { sourceKind: "past-paper", sourceNote: "FPSC CSS MPT paper", examYear: 2025, examMonth: 13 }],
    ["original sample with invented date", { examYear: 2025, examMonth: 2 }],
    ["unpaired paper date", { sourceKind: "licensed", sourceNote: "Licensed set", examYear: 2025, examMonth: null }],
    ["too many options", { options: Array.from({ length: 7 }, (_, i) => ({ key: String.fromCharCode(65 + i), text: "Option " + i })) }],
  ]) assert.equal(parseQuestionDraft({ ...base, ...patch }).ok, false, name);
  const datedPastPaper = parseQuestionDraft({
    ...base,
    sourceKind: "past-paper",
    sourceNote: "FPSC CSS MPT 2025 paper, official public paper archive",
    examYear: 2025,
    examMonth: 2,
    examSession: "MPT",
  });
  assert.equal(datedPastPaper.ok, true);
  assert.equal(datedPastPaper.value.examYear, 2025);
  assert.equal(datedPastPaper.value.examMonth, 2);
  console.log("Question-bank validation tests passed: difficulty, source attribution, real paper dates, options and answer keys.");

  const admin = (await server.ssrLoadModule("/api/admin/questions.ts")).default;
  const previousAdminPassword = process.env.ADMIN_PASSWORD;
  const previousAdminUser = process.env.ADMIN_USER;
  const previousPostgresUrl = process.env.POSTGRES_URL;
  const mockAdminRequest = (method, authorization) => {
    const res = {
      code: 200, headers: {}, body: null,
      setHeader(name, value) { this.headers[name] = value; return this; },
      status(code) { this.code = code; return this; },
      json(value) { this.body = value; return this; },
    };
    return { req: { method, headers: authorization ? { authorization } : {} }, res };
  };
  try {
    process.env.ADMIN_PASSWORD = "question-bank-test-password";
    process.env.ADMIN_USER = "admin";
    delete process.env.POSTGRES_URL;

    const wrongMethod = mockAdminRequest("PUT");
    await admin(wrongMethod.req, wrongMethod.res);
    assert.equal(wrongMethod.res.code, 405);
    assert.equal(wrongMethod.res.headers.Allow, "GET, POST, PATCH");

    const unauthenticated = mockAdminRequest("GET");
    await admin(unauthenticated.req, unauthenticated.res);
    assert.equal(unauthenticated.res.code, 401,
      "an anonymous caller gets the auth challenge, never a rate-limit error");

    const authorizedWithoutDatabase = mockAdminRequest(
      "GET",
      "Basic " + Buffer.from("admin:question-bank-test-password").toString("base64"),
    );
    await admin(authorizedWithoutDatabase.req, authorizedWithoutDatabase.res);
    assert.equal(authorizedWithoutDatabase.res.code, 503,
      "a signed-in admin is told the database is missing, not that the limiter failed");
    console.log("Question-bank admin API access tests passed: invalid methods are rejected and a missing database is reported plainly.");
  } finally {
    if (previousAdminPassword === undefined) delete process.env.ADMIN_PASSWORD;
    else process.env.ADMIN_PASSWORD = previousAdminPassword;
    if (previousAdminUser === undefined) delete process.env.ADMIN_USER;
    else process.env.ADMIN_USER = previousAdminUser;
    if (previousPostgresUrl === undefined) delete process.env.POSTGRES_URL;
    else process.env.POSTGRES_URL = previousPostgresUrl;
  }

} finally { await server.close(); }
