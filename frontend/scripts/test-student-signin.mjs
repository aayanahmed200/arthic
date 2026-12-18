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

function mockRequest(method, { body, host = "www.arthic.tech" } = {}) {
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
  return { req: { method, headers: { host }, body }, res };
}

try {
  const { checkSigninEmail, signinRedirect } = await server.ssrLoadModule("/api/student/_signin.ts");
  const signin = (await server.ssrLoadModule("/api/student/_signin-route.ts")).default;

  // The email check: one place, one answer.
  assert.deepEqual(checkSigninEmail("  Student@Example.COM "), { ok: true, email: "student@example.com" });
  for (const value of ["", "   ", "student", "student@", "student@example", "stu dent@example.com",
                       "student@@example.com", null, undefined, 42]) {
    assert.equal(checkSigninEmail(value).ok, false, JSON.stringify(value));
  }
  assert.equal(checkSigninEmail("a".repeat(250) + "@example.com").ok, false, "an over-long address is refused");

  // The link comes back to this site, and to nothing else.
  assert.equal(signinRedirect("www.arthic.tech"), "https://www.arthic.tech/signin.html");
  assert.equal(signinRedirect("preview-abc.vercel.app"), "https://preview-abc.vercel.app/signin.html");
  assert.equal(signinRedirect("localhost:5173"), "http://localhost:5173/signin.html");
  for (const value of [undefined, "", "user@host", "host/path", "host with space", "javascript:alert(1)"]) {
    assert.equal(signinRedirect(value), null, String(value));
  }

  // Closed by default: the form answers before it reads anything.
  delete process.env.STUDENT_WORKSPACE_OPEN;
  const closed = mockRequest("POST", { body: { email: "student@example.com" } });
  await signin(closed.req, closed.res);
  assert.equal(closed.res.code, 503);
  assert.equal(closed.res.body.code, "closed");
  assert.equal(closed.res.headers["Cache-Control"], "no-store");

  const wrongMethod = mockRequest("GET");
  await signin(wrongMethod.req, wrongMethod.res);
  assert.equal(wrongMethod.res.code, 405);

  process.env.STUDENT_WORKSPACE_OPEN = "true";

  const badEmail = mockRequest("POST", { body: { email: "not-an-email" } });
  await signin(badEmail.req, badEmail.res);
  assert.equal(badEmail.res.code, 400);
  assert.equal(badEmail.res.body.code, "invalid-email");

  process.env.SUPABASE_URL = "https://arthic-test.supabase.co";
  process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_key";

  const badHost = mockRequest("POST", { body: { email: "student@example.com" }, host: "bad host!" });
  await signin(badHost.req, badHost.res);
  assert.equal(badHost.res.code, 400);
  assert.equal(badHost.res.body.code, "bad-host");

  const noProvider = mockRequest("POST", { body: { email: "student@example.com" } });
  delete process.env.SUPABASE_PUBLISHABLE_KEY;
  await signin(noProvider.req, noProvider.res);
  assert.equal(noProvider.res.code, 503);
  assert.equal(noProvider.res.body.code, "not-configured");

  process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_key";
  let sentBody = null;
  globalThis.fetch = async (url, options) => {
    assert.equal(String(url), "https://arthic-test.supabase.co/auth/v1/otp");
    assert.equal(options.method, "POST");
    assert.equal(options.headers.apikey, "sb_publishable_test_key");
    sentBody = JSON.parse(options.body);
    return new Response("{}", { status: 200, headers: { "Content-Type": "application/json" } });
  };

  const sent = mockRequest("POST", { body: { email: "Student@Example.com" } });
  await signin(sent.req, sent.res);
  assert.equal(sent.res.code, 200);
  assert.equal(sent.res.body.sent, true);
  assert.equal(sentBody.email, "student@example.com", "the address is normalised before it is sent");
  assert.equal(sentBody.redirect_to, "https://www.arthic.tech/signin.html");

  globalThis.fetch = async () => new Response("{}", { status: 429 });
  const throttled = mockRequest("POST", { body: { email: "student@example.com" } });
  await signin(throttled.req, throttled.res);
  assert.equal(throttled.res.code, 429);
  assert.equal(throttled.res.body.code, "too-many");

  // The four student routes share one function, so each action must reach its own handler.
  const router = (await server.ssrLoadModule("/api/student/[action].ts")).default;
  for (const action of ["me", "status", "sessions", "signin", "progress"]) {
    const routed = mockRequest("GET");
    routed.req.query = { action };
    await router(routed.req, routed.res);
    assert.notEqual(routed.res.code, 404, action + " reaches its handler");
  }
  const unknown = mockRequest("GET");
  unknown.req.query = { action: "nope" };
  await router(unknown.req, unknown.res);
  assert.equal(unknown.res.code, 404);

  console.log("Sign-in tests passed:");
  console.log("- a malformed address is refused before any email is sent");
  console.log("- the emailed link returns to this site only, never to another host");
  console.log("- the endpoint stays closed until the deployment opens accounts");
  console.log("- the address is lowercased before it reaches the provider");
} finally {
  globalThis.fetch = originalFetch;
  restore("SUPABASE_URL", saved.url);
  restore("SUPABASE_PUBLISHABLE_KEY", saved.key);
  restore("STUDENT_WORKSPACE_OPEN", saved.open);
  restore("POSTGRES_URL", saved.db);
  await server.close();
}
