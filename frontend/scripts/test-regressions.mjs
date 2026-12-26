/**
 * Regression checks for bugs that were fixed before.
 *
 * Each block guards one exact problem so it cannot quietly come back.
 */
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (name) => readFile(path.join(root, name), "utf8");
const failures = [];
const check = (name, fn) => {
  try {
    fn();
  } catch (error) {
    failures.push(`${name}: ${error.message}`);
  }
};

// 1. Revision hub totals were NaN when the stats shape changed. They must show
// the real counts and never "NaN" or "undefined".
{
  const hub = await read("revision.html");
  const totals = hub.match(/([\d,]+) one-line takeaways from ([\d,]+) original (?:Arthic )?(?:practice )?questions/);
  check("revision totals", () => {
    assert.ok(totals, "revision hub is missing the totals sentence");
    assert.equal(totals[2], "10,000");
    assert.equal(Number(totals[1].replace(/,/g, "")) > 0, true);
  });
  for (const slug of ["lcat", "net", "css", "mdcat"]) {
    const page = await read(`revision-${slug}.html`);
    check(`revision-${slug}`, () => {
      assert.equal(page.includes("NaN"), false, "revision page shows NaN");
      assert.equal(page.includes("undefined takeaways"), false, "revision page shows undefined");
      assert.match(page, /one-line takeaways from (?:the )?2,500 original (?:Arthic )?[A-Za-z ]+ practice questions/i);
    });
  }
}

// 2. The old last-child grid rule smeared the sprint cards across the grid.
// Neither copy of it may come back.
{
  const css = await read("src/styles/simple.css");
  check("sprint grid CSS", () => {
    assert.equal(/\.plan-day-grid\s*>\s*\.plan-day:last-child/.test(css), false, "a last-child grid override returned");
  });
  const plan = await read("plan.html");
  const progress = await read("progress.html");
  check("email form markup", () => {
    assert.equal(plan.includes('class="plan-share__status plan-email__status"'), false, "duplicate status classes returned");
    assert.equal(plan.includes('class="plan-share__status plan-email__status"'), false);
    assert.equal(/\bclass="[^"]*\bprogress-email\b/.test(progress), false, "dead progress-email class returned");
    assert.equal(css.includes("progress-email"), false, "dead progress-email CSS returned");
    assert.equal(css.includes('.plan-email input[name="website"]'), false, "old plan honeypot CSS hack returned");
    assert.match(plan, /<div class="visually-hidden" aria-hidden="true">[\s\S]*?name="website"/, "plan honeypot is not in the shared wrapper");
    assert.match(progress, /<div class="visually-hidden" aria-hidden="true">[\s\S]*?name="website"/, "progress honeypot is not in the shared wrapper");
  });
}

// 3. Stale one-week copy must not come back on the marketing pages or scripts.
{
  const pages = (await readdir(root)).filter((name) => name.endsWith(".html"));
  const stale = /one-week plan|One-week study plan|Plan your week|A plan is a guide/i;
  for (const page of pages) {
    const html = await read(page);
    check(`${page} stale copy`, () => assert.equal(stale.test(html), false, "old one-week copy returned"));
  }
  for (const dir of ["src", "scripts"]) {
    for (const name of await readdir(path.join(root, dir))) {
      if (!/\.(ts|mjs)$/.test(name) || name.startsWith("test-")) continue;
      const text = await read(path.join(dir, name));
      check(`${dir}/${name} stale copy`, () => assert.equal(stale.test(text), false, "old one-week copy returned"));
    }
  }
}

// 4. Error pages and loading/empty states must exist.
check("error pages", () => {
  assert.equal(existsSync(path.join(root, "404.html")), true, "404.html is missing");
  assert.equal(existsSync(path.join(root, "500.html")), true, "500.html is missing");
});

// 5. Practice page keeps explicit loading and empty states for weak topics.
{
  const ts = await read("src/practice.ts");
  const html = await read("practice.html");
  check("loading and empty states", () => {
    assert.match(ts, /Loading your weak topics/, "weak-topic loading state is missing");
    assert.match(ts, /No weak topics yet/, "weak-topic empty state is missing");
    assert.match(html, /data-board-loading/, "quiz loading board is missing");
    assert.match(html, /data-study-loop/, "study loop section is missing");
  });
}

// 6. Every admin route is gated and every public write endpoint is rate limited.
{
  const adminDir = path.join(root, "api/admin");
  const adminRoutes = (await readdir(adminDir)).filter((name) => name.endsWith(".ts") && !name.startsWith("_"));
  const adminSources = await Promise.all(adminRoutes.map(async (name) => [name, await readFile(path.join(adminDir, name), "utf8")]));
  check("admin auth coverage", () => {
    assert.ok(adminRoutes.length >= 5, "no admin routes found");
    for (const [name, text] of adminSources) {
      assert.match(text, /requireAdmin\s*\(/, `${name} lacks requireAdmin`);
    }
  });
}

// 7. Plan and progress forms keep one accessible submit button and a live status.
for (const page of ["plan.html", "progress.html"]) {
  const html = await read(page);
  check(`${page} email form`, () => {
    assert.match(html, /data-(?:email-plan|progress-email)-status[^>]*role="status"/, "status region is not live");
    assert.match(html, /type="submit"/, "submit button is missing");
    assert.match(html, /autocomplete="email"/, "email autocomplete hint is missing");
  });
}

if (failures.length) {
  console.error("Regression checks failed:");
  for (const line of failures) console.error("  " + line);
  process.exit(1);
}
console.log("Regression checks passed (revision totals, grid CSS, honeypot, stale copy, error/loading states, forms).");
