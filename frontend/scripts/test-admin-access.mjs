import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import "./offline-network.mjs";
import { createServer } from "vite";
import { generateAdminPage } from "./build-admin-page.mjs";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// api/admin/_page-assets.ts is generated and gitignored, so it may not exist in
// a fresh checkout. Build it from admin/ first: the test then always runs
// against the current admin sources, and never needs the artifact on disk.
await generateAdminPage();

const server = await createServer({
  root,
  configFile: path.join(root, "vite.config.ts"),
  server: { middlewareMode: true },
  appType: "custom",
});

const ADMIN_USER = "admin";
const ADMIN_PASSWORD = "test-only-password";

let visitor = 0;

function mockRequest({ method = "GET", body = {}, headers = {}, query = {} } = {}) {
  visitor += 1;
  const res = {
    code: 200,
    headers: {},
    body: null,
    text: null,
    setHeader(name, value) { this.headers[name] = value; return this; },
    status(code) { this.code = code; return this; },
    json(value) { this.body = value; return this; },
    send(value) { this.text = value; return this; },
    end() { return this; },
  };
  return {
    req: {
      method,
      body,
      query,
      headers: { "x-forwarded-for": "203.0.113." + (10 + (visitor % 200)), "user-agent": "Mozilla/5.0", ...headers },
    },
    res,
  };
}

const basic = (user, password) => "Basic " + Buffer.from(`${user}:${password}`, "utf8").toString("base64");

// Every route that serves admin material, with a method each one accepts.
const ADMIN_ROUTES = [
  ["/api/admin/page.ts", "GET"],
  ["/api/admin/questions.ts", "GET"],
  ["/api/admin/analytics.ts", "GET"],
  ["/api/admin/reports.ts", "GET"],
  ["/api/admin/student-schema.ts", "POST"],
  ["/api/subscribers.ts", "GET"],
];

const previousError = console.error;

try {
  console.error = () => {};
  delete process.env.POSTGRES_URL;
  process.env.ADMIN_USER = ADMIN_USER;
  process.env.ADMIN_PASSWORD = ADMIN_PASSWORD;

  const handlers = new Map();
  for (const [route] of ADMIN_ROUTES) {
    handlers.set(route, (await server.ssrLoadModule(route)).default);
  }

  // The console page is not a public file any more: no credentials, no markup.
  {
    const { req, res } = mockRequest({ method: "GET" });
    await handlers.get("/api/admin/page.ts")(req, res);
    assert.equal(res.code, 401, "the admin page requires authentication");
    assert.match(String(res.headers["WWW-Authenticate"]), /Basic/, "and asks for it");
    assert.equal(res.text, null, "no HTML reaches an unauthenticated request");
    assert.equal(res.headers["Cache-Control"], "no-store");
    assert.match(String(res.headers["Content-Security-Policy"]), /default-src 'none'/);
    assert.match(String(res.headers["X-Robots-Tag"]), /noindex/);
  }
  {
    const { req, res } = mockRequest({ headers: { authorization: basic(ADMIN_USER, "wrong") } });
    await handlers.get("/api/admin/page.ts")(req, res);
    assert.equal(res.code, 401, "a wrong password does not get the page");
    assert.equal(res.text, null);
  }
  {
    const { req, res } = mockRequest({ headers: { authorization: "Basic !!!not-base64" } });
    await handlers.get("/api/admin/page.ts")(req, res);
    assert.equal(res.code, 401, "a malformed header does not get the page");
  }
  {
    const { req, res } = mockRequest({ method: "POST" });
    await handlers.get("/api/admin/page.ts")(req, res);
    assert.equal(res.code, 405);
  }
  {
    const { req, res } = mockRequest({ headers: { authorization: basic(ADMIN_USER, ADMIN_PASSWORD) } });
    await handlers.get("/api/admin/page.ts")(req, res);
    assert.equal(res.code, 200, "correct credentials get the page");
    assert.match(String(res.text), /arthic admin/);
    assert.ok(!/src="admin\.js"|href="admin\.css"/.test(String(res.text)),
      "the page is self-contained, so it has no assets left to fetch unauthenticated");
  }

  // Every data route refuses anonymous callers. Without a database they fail
  // closed (503) rather than falling back to data, so the assertion is: never a
  // successful payload, with or without credentials.
  for (const [route, method] of ADMIN_ROUTES) {
    const handler = handlers.get(route);
    for (const headers of [{}, { authorization: basic(ADMIN_USER, "wrong") }]) {
      const { req, res } = mockRequest({ method, headers });
      await handler(req, res);
      assert.notEqual(res.code, 200, `${route} answered 200 without valid credentials`);
      assert.equal(res.text, null, `${route} sent a page without valid credentials`);
      assert.ok(!Array.isArray(res.body), `${route} returned rows without valid credentials`);
      assert.ok(res.body === null || typeof res.body.error === "string",
        `${route} returned something other than an error without valid credentials`);
    }
  }

  // The status endpoint shows sender flags only, never secret values.
  {
    process.env.RESEND_API_KEY = "re_admin_status_secret";
    process.env.SUPABASE_SECRET_KEY = "sb_secret_admin_status_secret";
    process.env.SIGNIN_EMAIL_FROM = "Arthic <no-reply@auth.arthic.tech>";
    process.env.SUPABASE_URL = "https://admin-status-test.supabase.co";
    process.env.SUPABASE_PUBLISHABLE_KEY = "sb_publishable_admin_status_test";
    const unauth = mockRequest({ query: { view: "signin-email" } });
    await handlers.get("/api/admin/page.ts")(unauth.req, unauth.res);
    assert.equal(unauth.res.code, 401, "the status view refuses anonymous callers");
    assert.ok(!JSON.stringify(unauth.res.body || {}).includes("activeSender"), "no status data reaches anonymous callers");
    const { req, res } = mockRequest({
      query: { view: "signin-email" },
      headers: { authorization: basic(ADMIN_USER, ADMIN_PASSWORD) },
    });
    await handlers.get("/api/admin/page.ts")(req, res);
    assert.equal(res.code, 200, "the status view answers an admin");
    assert.equal(res.body?.signinEmail?.activeSender, "resend");
    assert.deepEqual(res.body?.signinEmail?.resend?.settingsPresent, {
      RESEND_API_KEY: true,
      SUPABASE_SECRET_KEY: true,
      SIGNIN_EMAIL_FROM: true,
    });
    assert.ok(!JSON.stringify(res.body).includes("re_admin_status_secret"), "the status payload never includes the API key");
    assert.ok(!JSON.stringify(res.body).includes("sb_secret_admin_status_secret"), "the status payload never includes the secret key");
    assert.equal(res.headers["Cache-Control"], "no-store");
    for (const name of ["RESEND_API_KEY", "SUPABASE_SECRET_KEY", "SIGNIN_EMAIL_FROM", "SUPABASE_URL", "SUPABASE_PUBLISHABLE_KEY"]) delete process.env[name];
  }

  // A deployment with no password configured must not open the console.
  {
    delete process.env.ADMIN_PASSWORD;
    const { req, res } = mockRequest({ headers: { authorization: basic(ADMIN_USER, "") } });
    await handlers.get("/api/admin/page.ts")(req, res);
    assert.equal(res.code, 500, "an unset ADMIN_PASSWORD fails closed");
    assert.equal(res.text, null);
    process.env.ADMIN_PASSWORD = ADMIN_PASSWORD;
  }

  // The basic-credentials check itself: timing-safe comparison, both fields.
  const { requireAdmin } = await server.ssrLoadModule("/api/_auth.ts");
  for (const [user, password, expected] of [
    [ADMIN_USER, ADMIN_PASSWORD, true],
    [ADMIN_USER, "nope", false],
    ["someone", ADMIN_PASSWORD, false],
    ["", "", false],
  ]) {
    const { req, res } = mockRequest({ headers: { authorization: basic(user, password) } });
    assert.equal(requireAdmin(req, res), expected, `credentials ${user}/${password || "(blank)"}`);
  }

  console.error = previousError;
  console.log("Admin access tests passed (page and every admin route refuse unauthenticated callers).");
} catch (error) {
  console.error = previousError;
  console.error(error);
  process.exitCode = 1;
} finally {
  await server.close();
}
