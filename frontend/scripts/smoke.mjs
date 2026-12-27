/**
 * Smoke test against the built site (dist/) through Vite preview.
 *
 * Build first: bun run build. Then: bun scripts/smoke.mjs
 * Checks that key pages and public files answer 200, that a missing page is a
 * real 404, that built HTML assets resolve, and that vercel.json keeps the
 * caching, security and admin rules in place.
 */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { preview } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");
assert.equal(existsSync(path.join(dist, "index.html")), true, "dist/ is missing. Run the build first.");

const server = await preview({
  root,
  configFile: path.join(root, "vite.config.ts"),
  logLevel: "silent",
  preview: { host: "127.0.0.1", port: 4180, strictPort: false },
});
const base = server.resolvedUrls?.local?.[0]?.replace(/\/$/, "");
assert.ok(base, "preview did not report a local URL");

async function get(pathname) {
  const response = await fetch(base + pathname, { redirect: "manual" });
  const text = await response.text();
  return { status: response.status, text, type: response.headers.get("content-type") ?? "" };
}

const failures = [];
let assetCount = 0;
const check = (name, fn) => {
  try {
    fn();
  } catch (error) {
    failures.push(name + ": " + error.message);
  }
};

try {
  const pages = [
    ["/", "Arthic"],
    ["/practice.html", "data-study-offline"],
    ["/plan.html", "data-plan-email-form"],
    ["/progress.html", "data-progress-email-form"],
    ["/revision.html", "one-line takeaways"],
    ["/lcat.html", "LCAT"],
    ["/css-mpt.html", "CSS MPT"],
    ["/pricing.html", "Pricing"],
    ["/404.html", "Page not found"],
    ["/500.html", "Something went wrong"],
  ];
  for (const [pathname, marker] of pages) {
    const result = await get(pathname);
    check(pathname, () => {
      assert.equal(result.status, 200, `status ${result.status}`);
      assert.match(result.type, /text\/html/, `content-type ${result.type}`);
      assert.equal(result.text.includes(marker), true, `marker "${marker}" is missing`);
    });
  }

  // Built JS and CSS referenced by the home page must resolve.
  const home = await get("/");
  const assets = [...new Set([...home.text.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((match) => match[1]))];
  assetCount = assets.length;
  assert.ok(assets.length > 0, "no built assets referenced from index.html");
  for (const asset of assets) {
    const result = await get(asset);
    check(asset, () => assert.equal(result.status, 200, `status ${result.status}`));
  }

  // Public files.
  for (const [pathname, marker] of [
    ["/robots.txt", "Sitemap:"],
    ["/sitemap.xml", "https://www.arthic.tech/"],
    ["/llms.txt", "10,000 exam-aligned practice questions"],
    ["/site.webmanifest", '"name"'],
    ["/sw.js", "caches"],
    ["/favicon.ico", ""],
    ["/og-image.png", ""],
  ]) {
    const result = await get(pathname);
    check(pathname, () => {
      assert.equal(result.status, 200, `status ${result.status}`);
      if (marker) assert.equal(result.text.includes(marker), true, `marker "${marker}" is missing`);
    });
  }
  const manifest = JSON.parse((await get("/site.webmanifest")).text);
  check("manifest", () => {
    assert.equal(Boolean(manifest.name), true, "manifest name");
    assert.ok(Array.isArray(manifest.icons) && manifest.icons.length > 0, "manifest icons");
  });

  // A missing path must be a real 404, not a 200 soft 404, and must use the
  // custom page when the host does.
  const missing = await get("/this-page-does-not-exist-arthic-smoke");
  check("missing page", () => {
    assert.equal(missing.status, 404, `expected 404, got ${missing.status}`);
  });

  // Cache, security and admin rules in vercel.json.
  const vercel = JSON.parse(await readFile(path.join(root, "vercel.json"), "utf8"));
  const headers = vercel.headers ?? [];
  const hasHeader = (source, key, valuePart) =>
    headers.some((entry) => entry.source === source && (entry.headers ?? []).some((h) => h.key === key && String(h.value).includes(valuePart)));
  check("vercel caching", () => {
    assert.equal(hasHeader("/assets/(.*)", "Cache-Control", "immutable"), true, "hashed assets are not immutable");
    assert.equal(hasHeader("/fonts/(.*)", "Cache-Control", "immutable"), true, "fonts are not cached");
    assert.equal(hasHeader("/sw.js", "Cache-Control", "no-cache"), true, "service worker must not be cached");
  });
  check("vercel security", () => {
    assert.equal(hasHeader("/(.*)", "Strict-Transport-Security", "max-age="), true, "HSTS is missing");
    assert.equal(hasHeader("/(.*)", "X-Content-Type-Options", "nosniff"), true, "nosniff is missing");
    assert.equal(hasHeader("/(.*)", "X-Frame-Options", "DENY"), true, "frame policy is missing");
  });
  check("admin rewrite", () => {
    assert.ok((vercel.rewrites ?? []).some((r) => r.source === "/admin" && r.destination === "/api/admin/page"), "/admin rewrite");
  });
  check("admin not in dist", () => {
    assert.equal(existsSync(path.join(dist, "admin")), false, "dist/admin must not exist");
  });
  check("500 page built", () => {
    assert.equal(existsSync(path.join(dist, "500.html")), true, "dist/500.html was not built");
  });
} finally {
  await server.close?.();
  server.httpServer?.close();
}

if (failures.length) {
  console.error("Smoke test failed:");
  for (const line of failures) console.error("  " + line);
  process.exit(1);
}
console.log(`Smoke test passed (${assetCount} built assets, key pages, 404, public files, vercel config).`);
