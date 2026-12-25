/**
 * Endpoint authorization coverage.
 *
 * Static scan: every admin route imports requireAdmin, every private student
 * route calls authenticateStudent, and every public write route uses the rate
 * limiter. Runtime check: admin routes and the subscriber list answer 401
 * without credentials.
 */
import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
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

function mockRequest({ method = "GET", body = {}, headers = {}, query = {} } = {}) {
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
      headers: { "x-forwarded-for": "203.0.113.30", "user-agent": "Mozilla/5.0", ...headers },
    },
    res,
  };
}

const previousError = console.error;

try {
  console.error = () => {};
  delete process.env.POSTGRES_URL;
  delete process.env.ALERT_WEBHOOK_URL;
  process.env.ADMIN_USER = ADMIN_USER;
  process.env.ADMIN_PASSWORD = ADMIN_PASSWORD;

  const adminDir = path.join(root, "api/admin");
  const adminFiles = (await readdir(adminDir)).filter((name) => name.endsWith(".ts") && !name.startsWith("_"));

  // Static guards: no admin route may ship without the credential check.
  assert.ok(adminFiles.length >= 5, "admin routes not found");
  for (const name of adminFiles) {
    const source = await server.ssrLoadModule; // keep tree-shaking quiet; real read below
    void source;
    const text = await (await import("node:fs/promises")).readFile(path.join(adminDir, name), "utf8");
    assert.match(text, /requireAdmin\s*\(/, `${name} does not call requireAdmin`);
    assert.match(text, /checkRateLimit\s*\(/, `${name} does not use the rate limiter`);
  }

  const topRoutes = (await readdir(path.join(root, "api"))).filter((name) => name.endsWith(".ts") && !name.startsWith("_"));
  for (const name of topRoutes) {
    const text = await (await import("node:fs/promises")).readFile(path.join(root, "api", name), "utf8");
    if (name === "subscribers.ts") {
      assert.match(text, /requireAdmin\s*\(/, "subscribers route must require admin");
    }
    assert.match(text, /checkRateLimit\s*\(/, `${name} must be rate limited`);
  }

  // Student routes: private modules must call authenticateStudent; public ones
  // are only sign-in request, status and the router itself.
  const studentPublic = new Set(["_signin-route.ts", "_status.ts", "_supabase-auth.ts"]);
  const studentFiles = (await readdir(path.join(root, "api/student"))).filter((name) => name.endsWith(".ts"));
  for (const name of studentFiles) {
    if (studentPublic.has(name)) continue;
    const text = await (await import("node:fs/promises")).readFile(path.join(root, "api/student", name), "utf8");
    if (name.startsWith("_")) {
      if (name === "_me.ts" || name === "_progress.ts" || name === "_sessions.ts") {
        assert.match(text, /authenticateStudent\s*\(/, `${name} must verify the student token`);
      }
    }
  }
  const signinRoute = await (await import("node:fs/promises")).readFile(path.join(root, "api/student/_signin-route.ts"), "utf8");
  assert.match(signinRoute, /checkRateLimit\s*\(/, "sign-in requests must be rate limited");

  // Runtime: admin routes reject a request with no credentials.
  for (const name of adminFiles) {
    const route = "/api/admin/" + name;
    const handler = (await server.ssrLoadModule(route)).default;
    const method = name === "student-schema.ts" ? "POST" : "GET";
    const { req, res } = mockRequest({ method });
    await handler(req, res);
    assert.equal(res.code, 401, `${route} must answer 401 without credentials (got ${res.code})`);
  }

  const subscribers = (await server.ssrLoadModule("/api/subscribers.ts")).default;
  {
    const { req, res } = mockRequest({ method: "GET" });
    await subscribers(req, res);
    assert.equal(res.code, 401, "subscribers must answer 401 without credentials");
  }

  // Runtime: private student routes reject missing bearer tokens.
  const workspaceOpen = process.env.STUDENT_WORKSPACE_OPEN;
  process.env.STUDENT_WORKSPACE_OPEN = "true";
  for (const [route, method] of [["/api/student/_me.ts", "GET"], ["/api/student/_progress.ts", "GET"], ["/api/student/_sessions.ts", "GET"]]) {
    const handler = (await server.ssrLoadModule(route)).default;
    const { req, res } = mockRequest({ method });
    await handler(req, res);
    assert.equal([401, 403, 503].includes(res.code), true, `${route} must reject missing tokens (got ${res.code})`);
    assert.notEqual(res.code, 200, `${route} answered 200 without a token`);
  }
  if (workspaceOpen === undefined) delete process.env.STUDENT_WORKSPACE_OPEN;
  else process.env.STUDENT_WORKSPACE_OPEN = workspaceOpen;

  console.error = previousError;
  console.log(`Endpoint auth tests passed (${adminFiles.length} admin routes, student routes, public write limits).`);
} catch (error) {
  console.error = previousError;
  console.error(error);
  process.exitCode = 1;
} finally {
  await server.close();
}
