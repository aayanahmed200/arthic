// One-off: strip every footer and put the shared masthead in each page.
import { readFileSync, writeFileSync } from "node:fs";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const dir = process.argv[2];
const HEADER = `<header class="op-header" data-header data-nav>
  <div class="op-header__inner">
    <a class="op-brand" href="/" aria-label="Arthic home">Arthic</a>
    <nav class="op-nav" aria-label="Primary navigation">
      <a href="/study-preview.html" data-nav-link>Practice</a>
      <a href="/subjects.html" data-nav-link>Exams</a>
      <a href="/method.html" data-nav-link>How it works</a>
      <a href="/pricing.html" data-nav-link>Pricing</a>
      <a href="/careers.html" data-nav-link>Careers</a>
    </nav>
    <div class="op-actions">
      <a class="op-btn op-btn--ghost" href="/signin.html" data-signin-link>Sign in</a>
      <a class="op-btn op-btn--solid" href="/waitlist.html">Join waitlist</a>
    </div>
    <button class="op-menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu"
      aria-label="Open menu" data-menu-toggle data-nav-toggle>
      <span></span><span></span>
    </button>
  </div>
</header>`;

const MENU = `<div class="mobile-menu" id="mobile-menu" data-mobile-menu data-mobile-nav hidden aria-hidden="true">
  <nav aria-label="Mobile navigation">
    <a href="/study-preview.html" data-nav-link>Practice</a>
    <a href="/subjects.html" data-nav-link>Exams</a>
    <a href="/method.html" data-nav-link>How it works</a>
    <a href="/pricing.html" data-nav-link>Pricing</a>
    <a href="/careers.html" data-nav-link>Careers</a>
  </nav>
  <div class="mobile-menu__actions">
    <a class="op-btn op-btn--ghost" href="/signin.html" data-signin-link>Sign in</a>
    <a class="op-btn op-btn--solid" href="/waitlist.html">Join waitlist</a>
  </div>
</div>`;

/** Return the end index of the element that starts at `start`. */
function elementEnd(html, start, tag) {
  const open = new RegExp("<" + tag + "\\b", "gi");
  const close = new RegExp("</" + tag + "\\s*>", "gi");
  let depth = 0;
  let cursor = start;
  while (cursor < html.length) {
    open.lastIndex = cursor;
    close.lastIndex = cursor;
    const nextOpen = open.exec(html);
    const nextClose = close.exec(html);
    if (!nextClose) return html.length;
    if (nextOpen && nextOpen.index < nextClose.index) {
      depth += 1;
      cursor = nextOpen.index + nextOpen[0].length;
      continue;
    }
    depth -= 1;
    cursor = nextClose.index + nextClose[0].length;
    if (depth === 0) return cursor;
  }
  return html.length;
}

function removeBlock(html, pattern, tag) {
  let out = html;
  for (;;) {
    const match = pattern.exec(out);
    if (!match) return out;
    const start = match.index;
    const end = elementEnd(out, start, tag);
    out = out.slice(0, start) + out.slice(end);
    pattern.lastIndex = 0;
  }
}

for (const file of readdirSync(dir).filter((name) => name.endsWith(".html"))) {
  const path = join(dir, file);
  let html = readFileSync(path, "utf8");
  const before = html;

  html = removeBlock(html, /<div class="footer-frame"[\s\S]{0,40}?>/i, "div");
  html = removeBlock(html, /<footer class="site-footer"[^>]*>/i, "footer");
  html = removeBlock(html, /<footer class="footer"[^>]*>/i, "footer");

  const headerStart = html.search(/<header\b/i);
  if (headerStart !== -1) {
    const headerEnd = elementEnd(html, headerStart, "header");
    html = html.slice(0, headerStart) + HEADER + html.slice(headerEnd);
  }

  const menuMatch = /<div class="mobile-(menu|nav)"[^>]*>/i.exec(html);
  if (menuMatch) {
    const menuEnd = elementEnd(html, menuMatch.index, "div");
    html = html.slice(0, menuMatch.index) + MENU + html.slice(menuEnd);
  }

  if (html !== before) {
    writeFileSync(path, html);
    console.log("updated", file);
  }
}
