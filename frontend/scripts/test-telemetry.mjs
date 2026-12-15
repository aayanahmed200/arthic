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

const ADMIN_USER = "admin";
const ADMIN_PASSWORD = "test-only-password";

function mockRequest({ method = "POST", body = {}, headers = {}, query = {} } = {}) {
  const res = {
    code: 200,
    headers: {},
    body: null,
    text: null,
    ended: false,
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
    send(value) {
      this.text = value;
      return this;
    },
    end() {
      this.ended = true;
      return this;
    },
  };
  return {
    req: {
      method,
      body,
      query,
      headers: {
        "x-forwarded-for": "203.0.113.10",
        "user-agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15",
        ...headers,
      },
    },
    res,
  };
}

const basic = (user, password) => "Basic " + Buffer.from(`${user}:${password}`, "utf8").toString("base64");

const previousError = console.error;

try {
  console.error = () => {};
  delete process.env.POSTGRES_URL;
  process.env.ADMIN_USER = ADMIN_USER;
  process.env.ADMIN_PASSWORD = ADMIN_PASSWORD;
  process.env.TELEMETRY_SALT = "test-salt";

  const trackHandler = (await server.ssrLoadModule("/api/track.ts")).default;
  const analyticsHandler = (await server.ssrLoadModule("/api/admin/analytics.ts")).default;
  const telemetry = await server.ssrLoadModule("/api/_telemetry.ts");

  // Payload hygiene: the endpoint is public, so it must be fussy about input.
  assert.equal(telemetry.normalizePath("/apply.html?utm=x#top"), "/apply.html");
  assert.equal(telemetry.normalizePath("https://evil.example/steal"), "/");
  assert.equal(telemetry.normalizePath("constructor"), "/");

  const props = telemetry.sanitizeProps({
    form: "apply",
    ok: true,
    count: 3,
    nested: { a: 1 },
    long: "x".repeat(200),
    a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7,
    "bad key": "nope",
  });
  assert.ok(Object.keys(props).length <= 6, "props are capped at six keys");
  assert.equal(props.form, "apply");
  assert.equal(props.ok, true);
  assert.equal(props.nested, undefined);
  assert.ok(String(props.long).length <= 60, "prop values are capped");
  assert.equal(props["bad key"], undefined);

  assert.equal(telemetry.isBot("Mozilla/5.0 (compatible; Googlebot/2.1)"), true);
  assert.equal(telemetry.isBot(""), true);
  assert.equal(telemetry.isBot("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)"), false);
  assert.equal(telemetry.deviceFrom("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0)"), "phone");
  assert.equal(telemetry.deviceFrom("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)"), "desktop");

  // A visitor hash exists only with a salt, is stable within a day, and is not
  // the raw address.
  const first = telemetry.visitorHash({ headers: { "x-forwarded-for": "203.0.113.10", "user-agent": "UA" } });
  const second = telemetry.visitorHash({ headers: { "x-forwarded-for": "203.0.113.10", "user-agent": "UA" } });
  const other = telemetry.visitorHash({ headers: { "x-forwarded-for": "203.0.113.11", "user-agent": "UA" } });
  assert.match(first, /^[0-9a-f]{16}$/);
  assert.equal(first, second);
  assert.notEqual(first, other);
  const savedSalt = process.env.TELEMETRY_SALT;
  delete process.env.TELEMETRY_SALT;
  assert.equal(telemetry.visitorHash({ headers: { "x-forwarded-for": "203.0.113.10", "user-agent": "UA" } }), null,
    "no salt means no visitor attribution");
  process.env.TELEMETRY_SALT = savedSalt;

  // Transport rules.
  {
    const { req, res } = mockRequest({ method: "GET" });
    await trackHandler(req, res);
    assert.equal(res.code, 405);
    assert.equal(res.headers.Allow, "POST");
  }
  {
    const { req, res } = mockRequest({ body: { name: "not-a-real-event", path: "/" } });
    await trackHandler(req, res);
    assert.equal(res.code, 400);
    assert.equal(res.headers["Cache-Control"], "no-store");
  }
  {
    const { req, res } = mockRequest({
      body: { name: "pageview", path: "/apply.html" },
      headers: { "user-agent": "Googlebot/2.1 (+http://www.google.com/bot.html)" },
    });
    await trackHandler(req, res);
    assert.equal(res.code, 204, "bot traffic is dropped without an error");
  }
  {
    // No database configured: the beacon still answers, it just stores nothing.
    const { req, res } = mockRequest({ body: { name: "pageview", path: "/apply.html" } });
    await trackHandler(req, res);
    assert.equal(res.code, 204);
    assert.ok(res.ended);
  }

  // The report is admin-only. The route's rate limiter fails closed without a
  // database, so the gate itself is exercised directly.
  const { requireAdmin } = await server.ssrLoadModule("/api/_auth.ts");
  {
    const { req, res } = mockRequest({ method: "GET" });
    assert.equal(requireAdmin(req, res), false);
    assert.equal(res.code, 401);
    assert.match(String(res.headers["WWW-Authenticate"]), /Basic/);
  }
  {
    const { req, res } = mockRequest({
      method: "GET",
      headers: { authorization: basic(ADMIN_USER, "wrong") },
    });
    assert.equal(requireAdmin(req, res), false);
    assert.equal(res.code, 401);
  }
  {
    const { req, res } = mockRequest({
      method: "GET",
      headers: { authorization: basic(ADMIN_USER, ADMIN_PASSWORD) },
    });
    assert.equal(requireAdmin(req, res), true, "correct credentials pass the gate");
  }
  {
    const { req, res } = mockRequest({ method: "GET" });
    delete process.env.ADMIN_PASSWORD;
    assert.equal(requireAdmin(req, res), false);
    assert.equal(res.code, 500, "a missing admin password fails closed");
    process.env.ADMIN_PASSWORD = ADMIN_PASSWORD;
  }

  {
    const { req, res } = mockRequest({ method: "POST" });
    await analyticsHandler(req, res);
    assert.equal(res.code, 405);
  }
  {
    // No Postgres: the report refuses to answer rather than showing zeros.
    const { req, res } = mockRequest({
      method: "GET",
      headers: { authorization: basic(ADMIN_USER, ADMIN_PASSWORD) },
    });
    await analyticsHandler(req, res);
    assert.equal(res.code, 503);
  }

  // The study API is wrapped so a failure is written down instead of vanishing
  // into a log line — and the wrapper must never change how the route answers.
  {
    const { req, res } = mockRequest({});
    await assert.rejects(
      () => telemetry.guardApi("study/check", req, res, async () => { throw new Error("boom"); }),
      /boom/,
      "a thrown error still propagates to the platform",
    );
    await telemetry.guardApi("study/check", req, res.status(503), async () => undefined);
    assert.equal(res.code, 503, "a deliberate 503 is left as-is");
    await telemetry.guardApi("study/check", req, mockRequest({}).res, async () => undefined);
  }

  // The report page is what an administrator actually looks at, so make sure
  // it renders data and escapes anything that came out of an error message.
  {
    const { renderAnalyticsReport } = await server.ssrLoadModule("/api/_analytics-report.ts");
    const html = renderAnalyticsReport({
      generatedAt: "2026-12-08T00:00:00.000Z",
      days: 7,
      totals: { pageviews: 120, visitors: 42, conversions: 3, clientErrors: 1, ctaClicks: 9 },
      pages: [{ path: "/apply.html", views: 44, visitors: 12 }, { path: "/index.html", views: 76, visitors: 30 }],
      funnels: [{
        name: "apply",
        steps: [
          { label: "Opened /apply", count: 44, rate: 100 },
          { label: "Saved", count: 3, rate: 6.8 },
        ],
      }],
      daily: [{ day: "2026-12-07", views: 30 }],
      errors: {
        groups: [{
          route: "study/check", method: "POST", status: 503, hits: 2,
          lastSeen: "2026-12-07T10:00:00.000Z", sample: "<script>alert(1)</script>",
        }],
        recent: [{ route: "study/questions", method: "GET", status: 500, message: "boom", at: "2026-12-07T10:01:00.000Z" }],
      },
    });
    assert.match(html, /<\/html>/);
    assert.ok(html.includes("/apply.html"), "page rows are listed");
    assert.ok(html.includes("Opened /apply"), "funnel steps are listed");
    assert.ok(html.includes("6.8%"), "funnel rates are shown");
    assert.ok(html.includes("study/check"), "failing routes are listed");
    assert.ok(!html.includes("<script>alert(1)</script>"), "error text is escaped");
    assert.ok(html.includes("&lt;script&gt;"), "error text is escaped visibly");
    assert.ok(html.includes('name="robots" content="noindex"'), "the report stays out of search engines");

    const empty = renderAnalyticsReport({
      generatedAt: "2026-12-08T00:00:00.000Z",
      days: 1,
      totals: { pageviews: 0, visitors: 0, conversions: 0, clientErrors: 0, ctaClicks: 0 },
      pages: [], funnels: [], daily: [],
      errors: { groups: [], recent: [] },
    });
    assert.ok(empty.includes("nothing recorded yet"), "an empty window says so instead of showing zeros");
  }

  console.error = previousError;
  console.log("Telemetry tests passed (beacon validation, bot filtering, admin-only report, report page).");
} catch (error) {
  console.error = previousError;
  console.error(error);
  process.exitCode = 1;
} finally {
  await server.close();
}
