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

const originalFetch = globalThis.fetch;
const originalError = console.error;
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
  console.error = () => {};
  const { parseProgress } = await server.ssrLoadModule("/api/student/_progress.ts");
  const progressEndpoint = (await server.ssrLoadModule("/api/student/_progress.ts")).default;
  const { mergeProgress } = await server.ssrLoadModule("/src/lib/progress-sync.ts");

  const sample = {
    seen: { "q-1": "LCAT", "q-2": "NET" },
    wrong: { "q-1": "LCAT" },
    review: {
      "q-1": { examCode: "LCAT", dueAt: 1797000000000, step: 0, lastResult: "wrong", answeredAt: 1796000000000 },
    },
    examDates: { LCAT: "2027-01-15" },
    updatedAt: 1796000000000,
  };
  assert.deepEqual(parseProgress(sample), sample, "a valid progress document is kept");

  const badCases = [
    ["missing maps", { updatedAt: 1 }],
    ["unknown exam in seen", { ...sample, seen: { "q-1": "ECAT" } }],
    ["unknown exam in wrong", { ...sample, wrong: { "q-1": "PMS" } }],
    ["bad review step", { ...sample, review: { "q-1": { ...sample.review["q-1"], step: -1 } } }],
    ["bad review result", { ...sample, review: { "q-1": { ...sample.review["q-1"], lastResult: "maybe" } } }],
    ["bad review time", { ...sample, review: { "q-1": { ...sample.review["q-1"], dueAt: "soon" } } }],
    ["bad exam date", { ...sample, examDates: { LCAT: "2027-02-30" } }],
    ["unknown exam date key", { ...sample, examDates: { ECAT: "2027-01-15" } }],
    ["non-object", "progress"],
  ];
  for (const [name, value] of badCases) {
    assert.equal(parseProgress(value), null, name);
  }

  // Combined copies keep answers from both devices and clear a corrected mistake.
  const first = {
    seen: { a: "LCAT" },
    wrong: { a: "LCAT" },
    review: { a: { examCode: "LCAT", dueAt: 200, step: 0, lastResult: "wrong", answeredAt: 100 } },
    examDates: { LCAT: "2027-01-15" },
    updatedAt: 100,
  };
  const second = {
    seen: { b: "NET" },
    wrong: {},
    review: { a: { examCode: "LCAT", dueAt: 900, step: 1, lastResult: "correct", answeredAt: 300 } },
    examDates: { NET: "2027-02-20" },
    updatedAt: 300,
  };
  const merged = mergeProgress(first, second);
  assert.deepEqual(merged.seen, { a: "LCAT", b: "NET" });
  assert.deepEqual(merged.wrong, {});
  assert.equal(merged.review.a.lastResult, "correct");
  assert.deepEqual(merged.examDates, { LCAT: "2027-01-15", NET: "2027-02-20" });
  assert.equal(merged.updatedAt, 300);

  // A newer empty document means the student cleared progress on purpose.
  const cleared = mergeProgress(first, { seen: {}, wrong: {}, review: {}, examDates: {}, updatedAt: 500 });
  assert.deepEqual(cleared, { seen: {}, wrong: {}, review: {}, examDates: {}, updatedAt: 500 });

  // Closed by default, then the usual method, auth and database guards.
  delete process.env.STUDENT_WORKSPACE_OPEN;
  const closed = mockRequest("GET", { authorization: "Bearer demo.token" });
  await progressEndpoint(closed.req, closed.res);
  assert.equal(closed.res.code, 503);
  assert.equal(closed.res.body.code, "closed");
  assert.equal(closed.res.headers["Cache-Control"], "no-store");

  const wrongMethod = mockRequest("POST");
  await progressEndpoint(wrongMethod.req, wrongMethod.res);
  assert.equal(wrongMethod.res.code, 405);
  assert.equal(wrongMethod.res.headers.Allow, "GET, PUT");

  process.env.STUDENT_WORKSPACE_OPEN = "true";
  const anonymous = mockRequest("GET");
  await progressEndpoint(anonymous.req, anonymous.res);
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
  const noDatabase = mockRequest("PUT", { authorization: "Bearer demo.token", body: sample });
  await progressEndpoint(noDatabase.req, noDatabase.res);
  assert.equal(noDatabase.res.code, 503);
  assert.equal(noDatabase.res.body.code, "database-unavailable");

  console.log("Progress sync tests passed:");
  console.log("- saved progress is validated before it reaches the account");
  console.log("- copies from two devices merge without losing answers or exam dates");
  console.log("- a newer empty document clears synced progress");
  console.log("- the progress endpoint stays closed, needs a signed-in student and reports a missing database");
} finally {
  console.error = originalError;
  globalThis.fetch = originalFetch;
  restore("SUPABASE_URL", saved.url);
  restore("SUPABASE_PUBLISHABLE_KEY", saved.key);
  restore("STUDENT_WORKSPACE_OPEN", saved.open);
  restore("POSTGRES_URL", saved.db);
  await server.close();
}
