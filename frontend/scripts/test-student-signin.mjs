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
  secret: process.env.SUPABASE_SECRET_KEY,
  resend: process.env.RESEND_API_KEY,
  from: process.env.SIGNIN_EMAIL_FROM,
  open: process.env.STUDENT_WORKSPACE_OPEN,
  db: process.env.POSTGRES_URL,
};

function restore(name, value) {
  if (value === undefined) delete process.env[name];
  else process.env[name] = value;
}

function mockRequest(method, { body, host = "www.arthic.tech", ip = "203.0.113.10" } = {}) {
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
  return { req: { method, headers: { host, "x-forwarded-for": ip }, body }, res };
}

try {
  delete process.env.RESEND_API_KEY;
  delete process.env.SUPABASE_SECRET_KEY;
  delete process.env.SIGNIN_EMAIL_FROM;

  const { checkSigninEmail, signinRedirect, signinEmailSender, signinEmailStatus } = await server.ssrLoadModule("/api/student/_signin.ts");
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
  assert.equal(signinEmailSender(), "none");
  assert.deepEqual(signinEmailStatus(), {
    activeSender: "none",
    resend: {
      allPresent: false,
      settingsPresent: { RESEND_API_KEY: false, SUPABASE_SECRET_KEY: false, SIGNIN_EMAIL_FROM: false },
    },
  });

  process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_key";
  assert.equal(signinEmailSender(), "supabase-default");
  assert.deepEqual(signinEmailStatus(), {
    activeSender: "supabase-default",
    resend: {
      allPresent: false,
      settingsPresent: { RESEND_API_KEY: false, SUPABASE_SECRET_KEY: false, SIGNIN_EMAIL_FROM: false },
    },
  });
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

  // Reliable sender: Supabase makes a fresh link and Resend delivers it.
  process.env.RESEND_API_KEY = "re_test_key";
  process.env.SUPABASE_SECRET_KEY = "sb_secret_test_key";
  process.env.SIGNIN_EMAIL_FROM = "Arthic <no-reply@auth.arthic.tech>";
  assert.equal(signinEmailSender(), "resend");
  const status = signinEmailStatus();
  assert.deepEqual(status, {
    activeSender: "resend",
    resend: {
      allPresent: true,
      settingsPresent: { RESEND_API_KEY: true, SUPABASE_SECRET_KEY: true, SIGNIN_EMAIL_FROM: true },
    },
  });
  assert.ok(!JSON.stringify(status).includes("re_test_key"), "status never exposes the API key");
  assert.ok(!JSON.stringify(status).includes("sb_secret_test_key"), "status never exposes the secret key");
  const calls = [];
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    if (calls.length === 1) {
      assert.equal(String(url), "https://arthic-test.supabase.co/auth/v1/admin/generate_link");
      assert.equal(options.method, "POST");
      assert.equal(options.headers.apikey, "sb_secret_test_key");
      assert.equal(options.headers.Authorization, undefined, "opaque secret keys use only the apikey header");
      assert.deepEqual(JSON.parse(options.body), {
        type: "magiclink",
        email: "student@example.com",
        redirect_to: "https://www.arthic.tech/signin.html",
      });
      return new Response(JSON.stringify({
        hashed_token: "hashed-token-123",
        action_link: "https://arthic-test.supabase.co/auth/v1/verify?token=hashed-token-123&type=magiclink&redirect_to=https://www.arthic.tech",
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    }
    assert.equal(String(url), "https://api.resend.com/emails");
    assert.equal(options.method, "POST");
    assert.equal(options.headers.Authorization, "Bearer re_test_key");
    const body = JSON.parse(options.body);
    assert.equal(body.from, "Arthic <no-reply@auth.arthic.tech>");
    assert.deepEqual(body.to, ["student@example.com"]);
    assert.equal(body.reply_to, "hello@arthic.tech");
    assert.equal(body.subject, "Sign in to Arthic");
    const expectedLink = "https://arthic-test.supabase.co/auth/v1/verify?token=hashed-token-123&type=magiclink&redirect_to=https%3A%2F%2Fwww.arthic.tech%2Fsignin.html";
    assert.ok(body.text.includes(expectedLink), "the text email returns to the sign-in page path");
    assert.ok(body.html.includes("redirect_to=https%3A%2F%2Fwww.arthic.tech%2Fsignin.html"), "the HTML email keeps the sign-in page path");
    return new Response(JSON.stringify({ id: "email-123" }), { status: 200, headers: { "Content-Type": "application/json" } });
  };
  const viaResend = mockRequest("POST", { body: { email: "student@example.com" } });
  await signin(viaResend.req, viaResend.res);
  assert.equal(viaResend.res.code, 200);
  assert.equal(viaResend.res.body.sent, true);
  assert.equal(calls.length, 2);

  // Legacy service_role keys are JWTs, so they also go in the Bearer header.
  calls.length = 0;
  process.env.SUPABASE_SECRET_KEY = "legacy.service.role.jwt";
  globalThis.fetch = async (url, options) => {
    calls.push({ url: String(url), options });
    if (calls.length === 1) {
      assert.equal(String(url), "https://arthic-test.supabase.co/auth/v1/admin/generate_link");
      assert.equal(options.headers.apikey, "sb_publishable_test_key");
      assert.equal(options.headers.Authorization, "Bearer legacy.service.role.jwt");
      return new Response(JSON.stringify({ hashed_token: "hashed-token-456" }), { status: 200 });
    }
    return new Response(JSON.stringify({ id: "email-456" }), { status: 200 });
  };
  const viaLegacy = mockRequest("POST", { body: { email: "student@example.com" }, ip: "203.0.113.11" });
  await signin(viaLegacy.req, viaLegacy.res);
  assert.equal(viaLegacy.res.code, 200);

  // Resend quota maps to the same "too many" answer.
  process.env.SUPABASE_SECRET_KEY = "sb_secret_test_key";
  globalThis.fetch = async (url) => {
    if (String(url).includes("/admin/generate_link")) {
      return new Response(JSON.stringify({ hashed_token: "hashed-token-789" }), { status: 200 });
    }
    return new Response(JSON.stringify({ name: "daily_quota_exceeded" }), { status: 429 });
  };
  const resendQuota = mockRequest("POST", { body: { email: "student@example.com" }, ip: "203.0.113.12" });
  await signin(resendQuota.req, resendQuota.res);
  assert.equal(resendQuota.res.code, 429);
  assert.equal(resendQuota.res.body.code, "too-many");

  // Provider failures stay generic and never echo provider details.
  globalThis.fetch = async (url) => {
    if (String(url).includes("/admin/generate_link")) {
      return new Response(JSON.stringify({ hashed_token: "hashed-token-000" }), { status: 200 });
    }
    return new Response(JSON.stringify({ name: "validation_error", message: "domain not verified" }), { status: 403 });
  };
  const resendDown = mockRequest("POST", { body: { email: "student@example.com" }, ip: "203.0.113.13" });
  await signin(resendDown.req, resendDown.res);
  assert.equal(resendDown.res.code, 502);
  assert.equal(resendDown.res.body.code, "provider-unavailable");
  assert.equal(resendDown.res.body.error, "The sign-in email could not be sent right now. Try again shortly.");

  globalThis.fetch = async (url) => {
    assert.ok(String(url).includes("/admin/generate_link"));
    return new Response("{}", { status: 503 });
  };
  const linkDown = mockRequest("POST", { body: { email: "student@example.com" }, ip: "203.0.113.14" });
  await signin(linkDown.req, linkDown.res);
  assert.equal(linkDown.res.code, 502);
  assert.equal(linkDown.res.body.code, "provider-unavailable");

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
  console.log("- Resend sends the link when configured, with the sign-in page path kept");
  console.log("- the Supabase default mailer stays as a safe fallback until keys are set");
  console.log("- provider failures and quota limits return generic messages");
} finally {
  globalThis.fetch = originalFetch;
  restore("SUPABASE_URL", saved.url);
  restore("SUPABASE_PUBLISHABLE_KEY", saved.key);
  restore("SUPABASE_SECRET_KEY", saved.secret);
  restore("RESEND_API_KEY", saved.resend);
  restore("SIGNIN_EMAIL_FROM", saved.from);
  restore("STUDENT_WORKSPACE_OPEN", saved.open);
  restore("POSTGRES_URL", saved.db);
  await server.close();
}
