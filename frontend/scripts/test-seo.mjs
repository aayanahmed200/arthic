/**
 * SEO, AEO and basic accessibility checks for every public page.
 *
 * Verifies the sitemap, robots.txt, llms.txt, titles, descriptions, canonical
 * URLs, social cards, structured data, internal links, image budgets and the
 * handful of markup rules a screen reader depends on.
 */
import assert from "node:assert/strict";
import { existsSync, statSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const ORIGIN = "https://www.arthic.tech";
const NON_INDEXABLE = new Set(["404.html", "500.html"]);

const files = (await readdir(root)).filter((name) => name.endsWith(".html")).sort();
const publicFiles = await readdir(path.join(root, "public"));
const failures = [];
const fail = (page, detail) => failures.push({ page, detail });

const attr = (html, re) => re.exec(html)?.[1] ?? "";
const urlFor = (file) => (file === "index.html" ? "/" : "/" + file);
const canonicalFor = (file) => ORIGIN + urlFor(file);

// Every HTML page must have the basics and unique metadata.
const titles = new Map();
const descriptions = new Map();
const indexable = files.filter((file) => !NON_INDEXABLE.has(file));

for (const file of files) {
  const html = await readFile(path.join(root, file), "utf8");
  const isIndexable = !NON_INDEXABLE.has(file);

  assert.equal(/<html[^>]+lang="en"/.test(html), true, `${file}: html lang is missing`);
  assert.equal(html.includes('class="skip-link"'), true, `${file}: skip link is missing`);

  const h1s = html.match(/<h1\b/g) ?? [];
  assert.equal(h1s.length, 1, `${file}: expected one h1, found ${h1s.length}`);

  if (!isIndexable) {
    assert.match(html, /<meta name="robots" content="noindex/, `${file}: error page must be noindex`);
    assert.match(html, /<title>[^<]+<\/title>/, `${file}: title is missing`);
    continue;
  }

  const title = attr(html, /<title>([^<]+)<\/title>/).trim();
  const description = attr(html, /<meta name="description" content="([^"]+)"/).trim();
  const canonical = attr(html, /<link rel="canonical" href="([^"]+)"/);
  assert.equal(title.length >= 10, true, `${file}: title is too short`);
  assert.equal(description.length >= 40, true, `${file}: description is too short`);
  assert.equal(canonical, canonicalFor(file), `${file}: canonical mismatch`);
  if (titles.has(title)) fail(file, `duplicate title with ${titles.get(title)}`);
  titles.set(title, file);
  if (descriptions.has(description)) fail(file, `duplicate description with ${descriptions.get(description)}`);
  descriptions.set(description, file);

  for (const [label, re] of [
    ["og:title", /<meta property="og:title" content="([^"]+)"/],
    ["og:description", /<meta property="og:description" content="([^"]+)"/],
    ["og:image", /<meta property="og:image" content="([^"]+)"/],
    ["og:url", /<meta property="og:url" content="([^"]+)"/],
    ["twitter:card", /<meta name="twitter:card" content="([^"]+)"/],
    ["twitter:image", /<meta name="twitter:image" content="([^"]+)"/],
  ]) {
    const value = attr(html, re);
    if (!value) fail(file, `${label} is missing`);
  }
  assert.equal(attr(html, /<meta property="og:image" content="([^"]+)"/), ORIGIN + "/og-image.png", `${file}: og:image should be the site card`);
  assert.equal(attr(html, /<meta property="og:url" content="([^"]+)"/), canonical, `${file}: og:url must match canonical`);

  for (const icon of ["favicon.ico", "favicon-rock-a.svg", "favicon-rock-a-32.png", "apple-touch-icon-180.png", "site.webmanifest"]) {
    if (!html.includes(`/${icon}`)) fail(file, `missing icon/manifest link /${icon}`);
  }

  // Structured data must parse and describe this page.
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (!blocks.length) fail(file, "no JSON-LD structured data");
  for (const [, raw] of blocks) {
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      fail(file, "JSON-LD does not parse");
      continue;
    }
    assert.equal(data["@context"], "https://schema.org", `${file}: JSON-LD @context`);
    assert.equal(Boolean(data["@graph"] || data["@type"]), true, `${file}: JSON-LD has no type`);
    const page = data["@graph"]?.find((node) => node["@type"] === "WebPage");
    if (page) {
      assert.equal(page.url, canonical, `${file}: JSON-LD WebPage url must match canonical`);
      assert.equal(Boolean(page.name), true, `${file}: JSON-LD WebPage name is missing`);
    }
    const graph = data["@graph"] ?? [data];
    for (const node of graph) {
      if (node["@type"] === "FAQPage") {
        assert.equal(Array.isArray(node.mainEntity) && node.mainEntity.length > 0, true, `${file}: FAQPage has no questions`);
      }
    }
  }

  // Images need alt text, and form inputs need an accessible name.
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\balt=/.test(tag)) fail(file, `img without alt: ${tag.slice(0, 80)}`);
  }
  for (const [tag] of html.matchAll(/<input\b[^>]*>/g)) {
    if (/\btype="(?:hidden|submit|button)"/.test(tag)) continue;
    const id = attr(tag, /\bid="([^"]+)"/);
    const index = html.indexOf(tag);
    const before = html.slice(0, index);
    const wrapped = before.lastIndexOf("<label") > before.lastIndexOf("</label>");
    const named = wrapped || /\baria-label=/.test(tag) || /\baria-labelledby=/.test(tag) ||
      (id && new RegExp(`<label[^>]+for="${id}"`).test(html));
    if (!named) fail(file, `input without label: ${tag.slice(0, 90)}`);
  }
}

// The sitemap must list every indexable page exactly once, with absolute URLs.
const sitemap = await readFile(path.join(root, "public/sitemap.xml"), "utf8");
assert.equal(sitemap.includes("<urlset"), true, "sitemap.xml is missing <urlset>");
const locs = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]);
assert.equal(new Set(locs).size, locs.length, "sitemap.xml has duplicate URLs");
for (const loc of locs) {
  assert.equal(loc.startsWith(ORIGIN + "/"), true, `sitemap URL is not on the canonical origin: ${loc}`);
  const pathname = loc.slice(ORIGIN.length);
  const relative = pathname === "/" ? "index.html" : pathname.slice(1);
  assert.equal(existsSync(path.join(root, relative)), true, `sitemap points at a missing page: ${loc}`);
  assert.equal(relative === "404.html" || relative === "500.html" || relative.startsWith("admin"), false, `sitemap lists a private/error page: ${loc}`);
}
const listed = new Set(locs.map((loc) => loc.slice(ORIGIN.length)));
for (const file of indexable) {
  assert.equal(listed.has(urlFor(file)), true, `indexable page missing from sitemap: ${file}`);
}

// robots.txt points at the sitemap and keeps the admin area out.
const robots = await readFile(path.join(root, "public/robots.txt"), "utf8");
assert.match(robots, /User-agent: \*/i, "robots.txt has no wildcard user-agent");
assert.match(robots, /Sitemap: https:\/\/www\.arthic\.tech\/sitemap\.xml/, "robots.txt sitemap URL");
assert.match(robots, /Disallow: \/admin/, "robots.txt should disallow /admin");

// llms.txt gives answer engines a plain summary and key links.
const llms = await readFile(path.join(root, "public/llms.txt"), "utf8");
assert.match(llms, /^# Arthic/m, "llms.txt title");
assert.match(llms, /10,000 exam-aligned practice questions/, "llms.txt explains the question bank");
for (const link of [ORIGIN + "/", ORIGIN + "/plan.html", ORIGIN + "/revision.html", ORIGIN + "/privacy.html"]) {
  assert.equal(llms.includes(link), true, `llms.txt should link ${link}`);
}

// Internal links must resolve to a built page or public file.
const linkTargets = new Set();
for (const file of files) {
  const html = await readFile(path.join(root, file), "utf8");
  for (const [, href] of html.matchAll(/(?:href|src)="(\/[^"#?]*)/g)) {
    if (href.startsWith("//") || href.startsWith("/api/") || href === "/admin" || href === "/admin/") continue;
    linkTargets.add(href);
  }
}
for (const target of linkTargets) {
  const relative = target === "/" ? "index.html" : target.slice(1);
  const found = existsSync(path.join(root, relative)) ||
    existsSync(path.join(root, "public", relative)) ||
    existsSync(path.join(root, "public", relative + ".html"));
  if (!found) fail("internal links", `missing target ${target}`);
}

// Image and font budgets keep pages light on slow connections.
for (const name of ["og-image.png", "apple-touch-icon-180.png", "apple-touch-icon.png", "icon-512.png", "favicon-32.png", "favicon.ico"]) {
  const file = path.join(root, "public", name);
  assert.equal(existsSync(file), true, `missing public asset ${name}`);
  assert.equal(statSync(file).size < 300 * 1024, true, `${name} is larger than 300 KB`);
}
for (const name of ["site.webmanifest", "sw.js", "robots.txt", "sitemap.xml", "llms.txt"]) {
  assert.equal(publicFiles.includes(name), true, `missing public/${name}`);
}

if (failures.length) {
  console.error("SEO/AEO checks failed:");
  for (const item of failures) console.error(`  ${item.page} — ${item.detail}`);
  process.exit(1);
}
console.log(`SEO/AEO checks passed (${files.length} pages, ${locs.length} sitemap URLs, ${linkTargets.size} internal targets).`);
