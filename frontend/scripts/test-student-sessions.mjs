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
const originalFetch = globalThis.fetch;
const saved = {
  url: process.env.SUPABASE_URL,
  key: process.env.SUPABASE_PUBLISHABLE_KEY,
  open: process.env.STUDENT_WORKSPACE_OPEN,
  db: process.env.POSTGRES_URL,
};

function restore(name, value) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

function mockRequest(method, { authorization, body } = {}) {
  const res = {
    code: 200,
    headers: {},
    body: null,
    setHeader(name, value) {
      this.headers[name] = value;
      return this;
    },
    status(code) {
      this.code = code;
      return this;
    },
    json(value) {
      this.body = value;
      return this;
    },
  };
  return {
    req: { method, headers: authorization ? { authorization } : {}, body },
    res,
  };
}

try {
  // The rate limiter falls back to per-instance counting when the database
  // is unreachable; that is the path this suite exercises on purpose.
  console.error = () => {};
  const { parseSessionDraft, isWorkspaceOpen } = await server.ssrLoadModule("/api/student/_workspace.ts");
  const { SAMPLE_QUESTIONS } = await server.ssrLoadModule("/api/study/_sample-content.ts");
  const sessionsEndpoint = (await server.ssrLoadModule("/api/student/_sessions.ts")).default;

  const bank = new Map(SAMPLE_QUESTIONS.map((question) => [question.id, question]));
  const lcat = SAMPLE_QUESTIONS.find((question) => question.examCode === "LCAT");
  const net = SAMPLE_QUESTIONS.find((question) => question.examCode === "NET");
  const wrongOption = lcat.options.find((option) => option.key !== lcat.answer).key;

  // The draft parser is where a saved score is earned, so check it on its own.
  const good = parseSessionDraft({
    examCode: "LCAT",
    subjectCode: "MATH",
    answers: [{ questionId: lcat.id, selectedOption: lcat.answer }],
  }, bank);
  assert.equal(good.ok, true);
  assert.equal(good.value.correctCount, 1);
  assert.equal(good.value.answers[0].isCorrect, true);

  const partlyWrong = parseSessionDraft({
    examCode: "LCAT",
    subjectCode: "MATH",
    answers: [{ questionId: lcat.id, selectedOption: wrongOption }],
  }, bank);
  assert.equal(partlyWrong.ok, true);
  assert.equal(partlyWrong.value.correctCount, 0);
  assert.equal(partlyWrong.value.answers[0].isCorrect, false);

  const cases = [
    ["empty session", { examCode: "LCAT", subjectCode: "MATH", answers: [] }],
    ["unknown exam", { examCode: "ECAT", subjectCode: "MATH", answers: [{ questionId: lcat.id, selectedOption: lcat.answer }] }],
    ["missing subject", { examCode: "LCAT", subjectCode: "", answers: [{ questionId: lcat.id, selectedOption: lcat.answer }] }],
    ["unknown question", { examCode: "LCAT", subjectCode: "MATH", answers: [{ questionId: "not-a-question", selectedOption: "A" }] }],
    ["question from another exam", { examCode: "LCAT", subjectCode: "MATH", answers: [{ questionId: net.id, selectedOption: "A" }] }],
    ["option the question lacks", { examCode: "LCAT", subjectCode: "MATH", answers: [{ questionId: lcat.id, selectedOption: "F" }] }],
    ["same question twice", {
      examCode: "LCAT", subjectCode: "MATH",
      answers: [
        { questionId: lcat.id, selectedOption: lcat.answer },
        { questionId: lcat.id, selectedOption: wrongOption },
      ],
    }],
    ["too many answers", {
      examCode: "LCAT", subjectCode: "MATH",
      answers: Array.from({ length: 31 }, () => ({ questionId: lcat.id, selectedOption: lcat.answer })),
    }],
  ];
  for (const [name, body] of cases) {
    assert.equal(parseSessionDraft(body, bank).ok, false, name);
  }
  assert.equal(parseSessionDraft(null, bank).ok, false, "a missing body is refused");

  // The endpoint stays closed unless the deployment opens it.
  delete process.env.STUDENT_WORKSPACE_OPEN;
  assert.equal(isWorkspaceOpen(), false);
  const closed = mockRequest("GET", { authorization: "Bearer demo.token" });
  await sessionsEndpoint(closed.req, closed.res);
  assert.equal(closed.res.code, 503);
  assert.equal(closed.res.body.code, "closed");

  const wrongMethod = mockRequest("DELETE");
  await sessionsEndpoint(wrongMethod.req, wrongMethod.res);
  assert.equal(wrongMethod.res.code, 405);

  process.env.STUDENT_WORKSPACE_OPEN = "true";
  const anonymous = mockRequest("GET");
  await sessionsEndpoint(anonymous.req, anonymous.res);
  assert.equal(anonymous.res.code, 401);
  assert.equal(anonymous.res.body.code, "missing-token");

  process.env.SUPABASE_URL = "https://arthic-test.supabase.co";
  process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_key";
  globalThis.fetch = async () => new Response(JSON.stringify({
    id: "550e8400-e29b-41d4-a716-446655440000",
    email: "student@example.com",
    email_confirmed_at: "2026-10-12T10:30:00.000Z",
    user_metadata: { full_name: "Student One" },
  }), { status: 200, headers: { "Content-Type": "application/json" } });

  delete process.env.POSTGRES_URL;
  const noDatabase = mockRequest("GET", { authorization: "Bearer demo.token" });
  await sessionsEndpoint(noDatabase.req, noDatabase.res);
  assert.equal(noDatabase.res.code, 503);
  assert.equal(noDatabase.res.body.code, "database-unavailable");

  // A malformed session is refused before any write is attempted.
  process.env.POSTGRES_URL = "postgres://example.test/db";
  const badBody = mockRequest("POST", {
    authorization: "Bearer demo.token",
    body: { examCode: "LCAT", subjectCode: "MATH", answers: [] },
  });
  await sessionsEndpoint(badBody.req, badBody.res);
  assert.equal(badBody.res.code, 400);
  assert.equal(badBody.res.body.code, "invalid-session");

  const noHeaders = mockRequest("GET");
  assert.equal(noHeaders.res.headers["Cache-Control"], undefined);
  assert.equal(closed.res.headers["Cache-Control"], "no-store");

  console.log("Saved-session tests passed:");
  console.log("- the score is worked out on the server from the picked options");
  console.log("- a session cannot name a missing question, an option it lacks or another exam");
  console.log("- the endpoint stays closed until the flag is set, and needs a signed-in student");
  console.log("- a malformed session is refused before any write");
} finally {
  console.error = originalError;
  globalThis.fetch = originalFetch;
  restore("SUPABASE_URL", saved.url);
  restore("SUPABASE_PUBLISHABLE_KEY", saved.key);
  restore("STUDENT_WORKSPACE_OPEN", saved.open);
  restore("POSTGRES_URL", saved.db);
  await server.close();
}
