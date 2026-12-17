/**
 * Form endpoints without a database.
 *
 * /api/apply and /api/subscribe are public write endpoints behind a
 * fail-closed rate limiter. The limiter cannot work without Postgres, so the
 * storage check has to come first: otherwise a visitor is told the request
 * protection failed instead of the truth, that storage is not connected yet.
 * This test pins that order and the method guards.
 */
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

function mockRequest({ method = "POST", body = {}, headers = {} } = {}) {
  const res = {
    code: 200,
    headers: {},
    body: null,
    setHeader(name, value) { this.headers[name] = value; return this; },
    status(code) { this.code = code; return this; },
    json(value) { this.body = value; return this; },
    send(value) { this.text = value; return this; },
    end() { return this; },
  };
  return {
    req: { method, body, query: {}, headers: { "x-forwarded-for": "203.0.113.20", "user-agent": "Mozilla/5.0", ...headers } },
    res,
  };
}

const previousError = console.error;

try {
  console.error = () => {};
  delete process.env.POSTGRES_URL;

  const apply = (await server.ssrLoadModule("/api/apply.ts")).default;
  const subscribe = (await server.ssrLoadModule("/api/subscribe.ts")).default;
  const report = (await server.ssrLoadModule("/api/study/check.ts")).default;

  for (const [name, handler, message] of [
    ["apply", apply, /connected to storage/i],
    ["subscribe", subscribe, /connected to storage/i],
    ["report", report, /connected to storage/i],
  ]) {
    const { req, res } = mockRequest({ body: { action: "report", name: "Sam", email: "sam@example.com" } });
    await handler(req, res);
    assert.equal(res.code, 503, `${name} answers 503 without storage`);
    assert.match(String(res.body?.error), message,
      `${name} says storage is missing, not that protection failed`);

    const { req: getReq, res: getRes } = mockRequest({ method: "GET" });
    await handler(getReq, getRes);
    assert.equal(getRes.code, 405, `${name} only accepts POST`);
    assert.equal(getRes.headers.Allow, "POST");

    const { req: bugReq, res: bugRes } = mockRequest({ body: { action: "report", name: "Sam", email: "sam@example.com", website: "spam" } });
    await handler(bugReq, bugRes);
    assert.equal(bugRes.code, 503, `${name} checks storage before the honeypot`);
    assert.equal(bugRes.body?.ok, undefined, `${name} does not claim success without storage`);
  }

  console.error = previousError;
  console.log("Form endpoint tests passed (storage is reported before the limiter).");
} catch (error) {
  console.error = previousError;
  console.error(error);
  process.exitCode = 1;
} finally {
  await server.close();
}
