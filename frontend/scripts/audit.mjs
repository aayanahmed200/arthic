/**
 * Arthic audit: the checks we kept rewriting by hand.
 *
 *   bun scripts/audit.mjs             # build first, then audit dist/
 *   bun scripts/audit.mjs --base URL  # audit a server that is already running
 *
 * Verifies, without any test framework:
 *   bank   — totals, per-track balance, answer keys, unique stems, copy that
 *            quotes the counts, and that no authored question is dropped
 *   copy   — nothing renders in caps except acronyms and legal clauses
 *   layout — no full-width rules that are not card edges
 *   phone  — no page wider than a 390px viewport
 *   narrow — no text block on a phone is thinner than 14 characters, which
 *            catches a hero that collapsed into a tall thin column
 *   states — theme flag, select list, open FAQ, form error and phone menu
 *   text   — every piece of text meets WCAG AA against its real background
 *   hover  — a control changes on hover and stays readable while hovered
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync } from "node:fs";
import { readFile, readdir, rm } from "node:fs/promises";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
// /admin is served by an authenticated route now. If anything under it ever
// lands in the build output again, it is public — that is a real regression.
function checkAdminIsNotPublished(dist) {
  if (existsSync(join(dist, "admin"))) {
    fail("admin", "dist/admin", "the admin console is copied into the build output again");
  }
  for (const name of ["admin.js", "admin.css"]) {
    if (existsSync(join(dist, name))) {
      fail("admin", "dist/" + name, "admin assets are published as static files");
    }
  }
}

const pages = [
  "index.html", "study-preview.html", "signin.html", "subjects.html", "pricing.html", "sample-questions.html",
  "lcat.html", "net.html", "css.html", "mdcat.html", "plan.html", "progress.html",
  "revision.html", "revision-lcat.html", "revision-net.html", "revision-css.html", "revision-mdcat.html",
  "lcat-mathematics.html", "lcat-verbal-reasoning.html", "lcat-logical-reasoning.html",
  "lcat-english.html", "lcat-analytical-reasoning.html",
  "net-mathematics.html", "net-physics.html", "net-chemistry.html",
  "net-computer-science.html", "net-english.html", "net-biology.html",
  "css-general-studies.html", "css-pakistan-studies.html", "css-economics.html",
  "css-international-relations.html", "css-english.html", "css-analytical-reasoning.html",
  "css-civics-and-ethics.html", "css-governance.html",
  "mdcat-biology.html", "mdcat-physics.html", "mdcat-chemistry.html",
  "mdcat-logical-reasoning.html", "mdcat-english.html",
  "method.html", "careers.html", "waitlist.html", "apply.html",
  "404.html", "terms.html", "privacy.html", "cookies.html",
];

const config = {
  // Text that is legitimately uppercase: acronyms, and the statutory wording
  // in the terms where capitals are the convention.
  // Sources only: the config is serialised into the page.
  allowCapsText: ["^[A-Z]{2,5}$", "^[A-Z]{2,5}(?: [A-Z]{2,5})*(?: · [A-Z]{2,5}(?: [A-Z]{2,5})*)*$", "^TO THE MAXIMUM EXTENT"],
  ignoreAny: ["[data-audit-ignore]", ".sr-only", ".visually-hidden", "noscript"],
  allowRules: [".op-header", ".site-footer"],
};

const args = process.argv.slice(2);
const baseFlag = args.indexOf("--base");
const explicitBase = baseFlag >= 0 ? args[baseFlag + 1] : null;

const failures = [];
const fail = (area, page, detail) => failures.push({ area, page, detail });

/* ------------------------------------------------------------------ bank */

async function checkBank() {
  const { SAMPLE_QUESTIONS, RETIRED_NEAR_DUPLICATE_IDS } = await import(
    new URL("../api/study/_sample-content.ts", import.meta.url).href
  );
  const { normalizeQuestionStem } = await import(
    new URL("../src/data/question-difficulty.ts", import.meta.url).href
  );

  const byExam = new Map();
  for (const question of SAMPLE_QUESTIONS) {
    byExam.set(question.examCode, (byExam.get(question.examCode) ?? 0) + 1);
  }
  const total = SAMPLE_QUESTIONS.length;
  const tracks = [...byExam.entries()];

  if (tracks.length !== 4) fail("bank", "-", "expected four exam tracks, found " + tracks.length);
  const sizes = new Set(tracks.map(([, n]) => n));
  if (sizes.size !== 1) {
    fail("bank", "-", "tracks are unbalanced: " + tracks.map(([e, n]) => e + "=" + n).join(", "));
  }
  const perExam = tracks.length ? tracks[0][1] : 0;
  const perExamPretty = perExam.toLocaleString("en-US");

  const ids = new Set();
  const stems = new Set();
  for (const question of SAMPLE_QUESTIONS) {
    if (ids.has(question.id)) fail("bank", "-", "duplicate id " + question.id);
    ids.add(question.id);
    const stem = normalizeQuestionStem(question.prompt);
    if (stems.has(stem)) fail("bank", "-", "duplicate stem " + question.id);
    stems.add(stem);
    if (question.options.length !== 4) fail("bank", "-", question.id + " has " + question.options.length + " options");
    if (!question.options.some((option) => option.key === question.answer)) {
      fail("bank", "-", question.id + " answer key is not one of its options");
    }
    if (!question.explanation || question.explanation.trim().length < 8) {
      fail("bank", "-", question.id + " has no worked explanation");
    }
    if (!question.takeaway || question.takeaway.trim().length < 8) {
      fail("bank", "-", question.id + " has no takeaway");
    }
  }

  // Every authored question in the newest module must reach a student: the
  // aggregator silently drops exact-stem duplicates. Older modules carry known
  // historical duplicates, so those are counted and reported, not failed.
  const dataDir = join(root, "src/data");
  const modules = (await readdir(dataDir)).filter((file) => /^v\d+-sample-questions\.ts$/.test(file));
  const newest = modules.sort((a, b) => parseInt(b.slice(1), 10) - parseInt(a.slice(1), 10))[0];
  let legacyDrops = 0;
  for (const file of modules) {
    const mod = await import(new URL("../src/data/" + file, import.meta.url).href);
    for (const value of Object.values(mod)) {
      if (!Array.isArray(value) || !value.every((entry) => entry && entry.id && entry.prompt)) continue;
      for (const question of value) {
        if (ids.has(question.id) || RETIRED_NEAR_DUPLICATE_IDS.has(question.id)) continue;
        if (file === newest) fail("bank", "-", question.id + " is authored in " + file + " but never served");
        else legacyDrops++;
      }
    }
  }
  if (legacyDrops) {
    console.log("bank: " + legacyDrops + " older authored question(s) are duplicates that never reach a student (informational)");
  }

  // Copy that quotes the counts has to keep up with the bank.
  const pretty = total.toLocaleString("en-US");
  const copy = [
    ["index.html", ["<h1>" + pretty + " questions"], ["<strong>" + pretty + "</strong>"], ["<strong>" + perExamPretty + "</strong>"]],
    ["method.html", ["<h2>" + pretty + " questions.</h2>"], [perExamPretty + " for each exam"]],
    ["study-preview.html", ["data-bank-total>" + pretty + "<"], [perExamPretty + " questions in each exam track"]],
  ];
  for (const [file, ...groups] of copy) {
    const html = await readFile(join(root, file), "utf8");
    for (const group of groups) {
      if (!group.some((needle) => html.includes(needle))) {
        fail("bank", file, "count copy does not match the bank (" + group[0] + ")");
      }
    }
  }
  // The public feed advertises its data version, which quotes the bank size.
  const api = await readFile(join(root, "api/study/questions.ts"), "utf8");
  const version = /DATA_VERSION = "([^"]+)"/.exec(api)?.[1] ?? "";
  if (!version.endsWith("-" + pretty.replace(/,/g, ""))) {
    fail("bank", "api/study/questions.ts", "dataVersion \"" + version + "\" does not carry the current total");
  }

  console.log(
    "bank: " + total + " questions, " + perExam + " per track " +
    "(" + tracks.map(([exam, n]) => exam + " " + n).join(", ") + "), copy in sync",
  );
  return { total, perExam };
}

/* ------------------------------------------------------- browser harness */

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.CHROME_BIN,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/snap/bin/chromium",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  ];
  return candidates.find((candidate) => candidate && existsSync(candidate)) ?? null;
}

async function launchChrome() {
  const binary = findChrome();
  if (!binary) {
    throw new Error("no Chrome found; set CHROME_PATH to a Chrome or Chromium binary");
  }
  const profile = mkdtempSync(join(tmpdir(), "arthic-audit-"));
  const child = spawn(binary, [
    "--headless=new",
    "--remote-debugging-port=0",
    "--user-data-dir=" + profile,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    "--no-sandbox",
    "about:blank",
  ]);

  const endpoint = await new Promise((resolveEndpoint, rejectEndpoint) => {
    const timer = setTimeout(() => rejectEndpoint(new Error("Chrome did not report a DevTools endpoint")), 30000);
    const onData = (chunk) => {
      const match = /DevTools listening on (ws:\/\/\S+)/.exec(String(chunk));
      if (match) {
        clearTimeout(timer);
        resolveEndpoint(match[1]);
      }
    };
    child.stderr.on("data", onData);
    child.on("exit", (code) => {
      clearTimeout(timer);
      rejectEndpoint(new Error("Chrome exited early with code " + code));
    });
  });

  return {
    endpoint,
    async close() {
      child.kill("SIGKILL");
      await rm(profile, { recursive: true, force: true }).catch(() => {});
    },
  };
}

function connect(endpoint) {
  const socket = new WebSocket(endpoint);
  let nextId = 0;
  const pending = new Map();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (message.id && pending.has(message.id)) {
      pending.get(message.id)(message.result ?? message.error);
      pending.delete(message.id);
    }
  });
  const send = (method, params = {}, sessionId) =>
    new Promise((settle) => {
      const id = ++nextId;
      pending.set(id, settle);
      socket.send(JSON.stringify({ id, method, params, sessionId }));
    });
  const ready = new Promise((done) => socket.addEventListener("open", () => done()));
  return { send, ready, close: () => socket.close() };
}

/* --------------------------------------------------------- page checking */

/** Runs inside the page. Must stay self-contained: no outer references. */
function inspectPage(options) {
  const ignored = (element) => options.ignoreAny.some((selector) => element.closest(selector));
  const visible = (element) => {
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") return false;
    const box = element.getBoundingClientRect();
    if (!box.width || !box.height) return false;
    // Skip content parked off-canvas, such as a skip link awaiting focus.
    if (box.bottom <= 0 || box.right <= 0) return false;
    let node = element;
    while (node && node !== document.documentElement) {
      if (Number(getComputedStyle(node).opacity) < 0.9) return false;
      node = node.parentElement;
    }
    return true;
  };
  const parseColor = (value) => {
    const match = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?\)/.exec(value || "");
    if (!match) return null;
    return { r: +match[1], g: +match[2], b: +match[3], a: match[4] === undefined ? 1 : +match[4] };
  };
  const luminance = (color) => {
    const channel = (value) => {
      const scaled = value / 255;
      return scaled <= 0.03928 ? scaled / 12.92 : Math.pow((scaled + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
  };
  const contrast = (a, b) => {
    const first = luminance(a);
    const second = luminance(b);
    const light = Math.max(first, second);
    const dark = Math.min(first, second);
    return (light + 0.05) / (dark + 0.05);
  };
  const background = (element) => {
    let node = element;
    while (node && node !== document.documentElement) {
      const style = getComputedStyle(node);
      if (style.backgroundImage !== "none") return null;
      const color = parseColor(style.backgroundColor);
      if (color && color.a > 0.99) return color;
      node = node.parentElement;
    }
    return { r: 255, g: 255, b: 255, a: 1 };
  };
  const name = (element) => {
    const cls = (element.className || "").toString().trim().split(/\s+/).filter(Boolean)[0];
    return cls || element.tagName.toLowerCase();
  };

  const results = { contrast: [], caps: [], rules: [] };
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let node;
  while ((node = walker.nextNode())) {
    const text = node.textContent.trim();
    if (!text || !/[A-Za-z]/.test(text)) continue;
    const element = node.parentElement;
    if (!element || ignored(element) || !visible(element)) continue;
    const style = getComputedStyle(element);

    // Text rendered in caps, whether by CSS or by the markup.
    const letters = (text.match(/[A-Z]/g) || []).length;
    const allCaps = !/[a-z]/.test(text) && letters >= 2 && text.length > 2;
    const allowed = options.allowCapsText.some((pattern) => new RegExp(pattern).test(text));
    if ((style.textTransform === "uppercase" || allCaps) && !allowed) {
      results.caps.push(name(element) + ": " + text.slice(0, 48));
    }

    // Contrast against the first opaque background behind the text.
    if (element.closest("input, textarea, select") || element.closest(":disabled") || element.closest("[aria-disabled='true']")) continue;
    const foreground = parseColor(style.webkitTextFillColor) ?? parseColor(style.color);
    const behind = background(element);
    if (!foreground || !behind) continue;
    const size = parseFloat(style.fontSize);
    const weight = Number(style.fontWeight) || 400;
    const large = size >= 24 || (size >= 18.66 && weight >= 700);
    const ratio = contrast(foreground, behind);
    if (ratio < (large ? 3 : 4.5)) {
      results.contrast.push(name(element) + " " + ratio.toFixed(2) + ":1 (" + text.slice(0, 32) + ")");
    }
  }

  for (const element of document.querySelectorAll("body *")) {
    if (ignored(element) || !visible(element)) continue;
    if (options.allowRules.some((selector) => element.closest(selector))) continue;
    const style = getComputedStyle(element);
    const box = element.getBoundingClientRect();
    if (box.width <= 400) continue;
    const horizontal = parseFloat(style.borderTopWidth) > 0 || parseFloat(style.borderBottomWidth) > 0;
    const vertical = parseFloat(style.borderLeftWidth) > 0 || parseFloat(style.borderRightWidth) > 0;
    if (horizontal && !vertical) results.rules.push(name(element) + " (" + Math.round(box.width) + "px)");
  }

  for (const key of Object.keys(results)) results[key] = [...new Set(results[key])];
  return results;
}

/** Runs inside the page at phone width. */
function inspectOverflow(expectedWidth) {
  const width = window.innerWidth;
  const offenders = [];
  for (const element of document.querySelectorAll("body *")) {
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") continue;
    const box = element.getBoundingClientRect();
    if (box.width > 0 && box.right > width + 1) {
      offenders.push(((element.className || "").toString().trim().split(/\s+/)[0] || element.tagName.toLowerCase()) + " right=" + Math.round(box.right));
    }
  }
  return {
    scrollWidth: Math.round(document.documentElement.scrollWidth),
    width,
    expected: expectedWidth,
    offenders: [...new Set(offenders)].slice(0, 6),
  };
}

/**
 * Runs inside the page at phone width: a block of text must have room for at
 * least `minChars` of its own characters. A hero squeezed into a thin column
 * still passes overflow and contrast, but its box is thinner than one short
 * line of its own text.
 */
function inspectNarrowText(options) {
  const ignored = (element) => options.ignoreAny.some((selector) => element.closest(selector));
  const visible = (element) => {
    const style = getComputedStyle(element);
    if (style.display === "none" || style.visibility === "hidden") return false;
    const box = element.getBoundingClientRect();
    if (!box.width || !box.height) return false;
    if (box.bottom <= 0 || box.right <= 0) return false;
    let node = element;
    while (node && node !== document.documentElement) {
      if (Number(getComputedStyle(node).opacity) < 0.9) return false;
      node = node.parentElement;
    }
    return true;
  };
  const name = (element) => {
    const cls = (element.className || "").toString().trim().split(/\s+/).filter(Boolean)[0];
    return cls || element.tagName.toLowerCase();
  };

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");
  const offenders = [];

  for (const element of document.querySelectorAll("body *")) {
    if (element.closest("input, textarea, select, option, svg, canvas")) continue;
    if (ignored(element) || !visible(element)) continue;

    // Only the text this element draws itself; a wrapper has no text of its own.
    const own = [...element.childNodes]
      .filter((node) => node.nodeType === 3)
      .map((node) => node.textContent)
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();
    if (own.length < options.minChars) continue;

    const style = getComputedStyle(element);
    if (style.whiteSpace === "nowrap" || style.whiteSpace === "pre") continue;
    if (style.textOverflow === "ellipsis") continue;

    context.font = style.fontStyle + " " + style.fontWeight + " " + style.fontSize + " " + style.fontFamily;
    const needed = context.measureText(own.slice(0, options.minChars)).width;
    const box = element.getBoundingClientRect();
    // One pixel of slack for sub-pixel rounding.
    if (box.width + 1 < needed) {
      offenders.push(
        name(element) + " is " + Math.round(box.width) + "px wide, but " + options.minChars +
        " characters need " + Math.round(needed) + "px (\"" + own.slice(0, 28) + "\")",
      );
    }
  }

  return [...new Set(offenders)].slice(0, 8);
}

/** Runs inside the page: put the interactive states into their open/error form. */
function setupStates(entry) {
  if (entry === "index.html") {
    document.querySelector(".custom-select__trigger")?.click();
  }
  if (entry === "pricing.html") {
    document.querySelectorAll(".pricing-faq-item").forEach((item) => { item.open = true; });
  }
  if (entry === "apply.html") {
    const status = document.querySelector(".apply-form__status, [data-form-status]");
    const form = document.querySelector(".apply-form");
    if (status) status.setAttribute("data-state", "error");
    form?.querySelectorAll("input, select, textarea").forEach((field) => {
      if (!field.value) field.setAttribute("aria-invalid", "true");
    });
  }
}

/** Runs inside the page after the states settle: the dark theme and every
 *  open state must keep its fill, ink and edge. */
function inspectStates(entry) {
  const problems = [];
  const theme = document.documentElement.getAttribute("data-theme");
  if (theme !== "light") problems.push("theme flag is " + theme);
  // The Bedrock skin paints a warm paper canvas, and the phone chrome must
  // match it. Both values are kept here so a drift fails the audit.
  const meta = document.querySelector('meta[name="theme-color"]');
  if (!meta || meta.content.toLowerCase() !== "#f7f6f2") problems.push("theme-color is " + (meta ? meta.content : "missing"));
  const canvas = getComputedStyle(document.body).backgroundColor;
  if (canvas !== "rgb(247, 246, 242)") problems.push("page canvas is " + canvas);

  if (entry === "index.html") {
    const panel = [...document.querySelectorAll(".custom-select__listbox")].find((node) => !node.hidden);
    if (!panel) problems.push("the select listbox does not open");
    else {
      const style = getComputedStyle(panel);
      if (style.backgroundColor === "rgba(0, 0, 0, 0)") problems.push("the select listbox has no fill");
      if (style.boxShadow === "none") problems.push("the select listbox has no shadow");
    }
  }

  if (entry === "pricing.html") {
    const item = document.querySelector(".pricing-faq-item[open]");
    if (!item) problems.push("the FAQ row does not open");
    else {
      const style = getComputedStyle(item);
      if (style.backgroundColor === "rgba(0, 0, 0, 0)") problems.push("the open FAQ row has no fill");
      const answer = item.querySelector(".pricing-faq-answer");
      if (answer && getComputedStyle(answer).color !== "rgb(20, 20, 20)") {
        problems.push("the FAQ answer reads " + getComputedStyle(answer).color);
      }
    }
  }

  if (entry === "apply.html") {
    const field = document.querySelector("[aria-invalid=\"true\"]");
    if (!field) problems.push("no field is marked invalid");
    else {
      const border = getComputedStyle(field).borderTopColor;
      if (border !== "rgb(179, 38, 30)") problems.push("an empty field keeps the quiet border " + border);
    }
    const status = document.querySelector(".apply-form__status, [data-form-status]");
    if (status && getComputedStyle(status).color !== "rgb(179, 38, 30)") {
      problems.push("the error line reads " + getComputedStyle(status).color);
    }
  }
  return problems;
}

/** Runs at phone width: the menu must cover the viewport and lock the page. */
function inspectPhoneMenu() {
  const toggle = document.querySelector(".op-menu-toggle");
  if (!toggle) return ["no menu toggle"];
  toggle.click();
  const menu = document.querySelector(".mobile-menu");
  if (!menu || menu.hidden) return ["the phone menu does not open"];
  const problems = [];
  const box = menu.getBoundingClientRect();
  if (Math.round(box.width) !== Math.round(window.innerWidth)) problems.push("the phone menu is " + Math.round(box.width) + "px wide");
  if (getComputedStyle(menu).backgroundColor !== "rgb(247, 246, 242)") problems.push("the phone menu has no page fill");
  if (!document.body.style.overflow) problems.push("the page still scrolls behind the phone menu");
  if (document.documentElement.scrollWidth > window.innerWidth + 1) problems.push("the open menu widens the page");
  return problems;
}

/* ------------------------------------------------------------------ hover */

function parseRgb(value) {
  const match = String(value).match(/rgba?\(([^)]+)\)/);
  if (!match) return null;
  const [r, g, b, a = 1] = match[1].split(",").map((part) => Number(part.trim()));
  return { r, g, b, a };
}

function relativeLuminance(color) {
  const channel = (value) => {
    const s = value / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(color.r) + 0.7152 * channel(color.g) + 0.0722 * channel(color.b);
}

function contrastBetween(foreground, background) {
  const a = relativeLuminance(foreground);
  const b = relativeLuminance(background);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/** Runs inside the page: the paint properties a hover rule may change. */
function readControl(selector) {
  const element = document.querySelector(selector);
  if (!element) return null;
  const style = getComputedStyle(element);
  return {
    background: style.backgroundColor,
    color: style.color,
    shadow: style.boxShadow,
    transform: style.transform,
    border: style.borderTopColor,
  };
}

// A control that reacts to the pointer, and stays readable while it does.
// These are the components whose hover rules were rewritten for the dark page.
const HOVER_TARGETS = [
  ["primary button", ".op-btn--solid"],
  ["exam card", ".op-exam"],
  ["study card", ".exam-track-card"],
  ["quiet button", ".op-btn--ghost"],
];

async function checkHover(page, call, evaluate) {
  // Forced state, not a mouse move: the pointer's position between checks made
  // the old version pass a button whose hover rule had been deleted.
  const doc = await call("DOM.getDocument", { depth: 1 });
  let tested = 0;

  for (const [label, selector] of HOVER_TARGETS) {
    const found = await call("DOM.querySelector", { nodeId: doc.root.nodeId, selector });
    if (!found?.nodeId) continue;

    const before = await evaluate(readControl, selector);
    if (!before) continue;

    try {
      await call("CSS.forcePseudoState", { nodeId: found.nodeId, forcedPseudoClasses: ["hover"] });
    } catch {
      fail("hover", page, `could not force :hover on ${selector}`);
      continue;
    }
    await new Promise((done) => setTimeout(done, 400));
    const after = await evaluate(readControl, selector);
    await call("CSS.forcePseudoState", { nodeId: found.nodeId, forcedPseudoClasses: [] }).catch(() => {});
    if (!after) continue;
    tested += 1;

    // Transform is deliberately not compared: a reveal animation changes it
    // between the two reads, which made a deleted hover rule look alive.
    const changed = ["background", "color", "border", "shadow"].some((key) => before[key] !== after[key]);
    if (!changed) {
      fail("hover", page, `${label} (${selector}) does not change on hover`);
      continue;
    }

    const ink = parseRgb(after.color);
    const fill = parseRgb(after.background);
    if (ink && fill && fill.a > 0) {
      const ratio = contrastBetween(ink, fill);
      if (ratio < 4.5) {
        fail("hover", page, `${label} (${selector}) reads ${ratio.toFixed(1)}:1 while hovered`);
      }
    }
  }
  if (!tested) fail("hover", page, "no hover target was found on this page");
}

/* ------------------------------------------------------------ static server */

const CONTENT_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".woff2": "font/woff2",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
};

function serveDist(dist) {
  return new Promise((resolveServer) => {
    const server = createServer(async (request, response) => {
      const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
      let file = join(dist, pathname.endsWith("/") ? pathname + "index.html" : pathname);
      if (!existsSync(file) && !extname(pathname)) file = join(dist, pathname + ".html");
      if (!existsSync(file)) file = join(dist, "404.html");
      try {
        const body = await readFile(file);
        response.writeHead(200, { "content-type": CONTENT_TYPES[extname(file)] ?? "application/octet-stream" });
        response.end(body);
      } catch {
        response.writeHead(500);
        response.end("not found");
      }
    });
    server.listen(0, "127.0.0.1", () => resolveServer({ server, port: server.address().port }));
  });
}

/* ------------------------------------------------------------------- run */

async function main() {
  const bank = await checkBank();
  checkAdminIsNotPublished(join(root, "dist"));

  let base = explicitBase;
  let staticServer = null;
  if (!base) {
    const dist = join(root, "dist");
    if (!existsSync(join(dist, "index.html"))) {
      console.error("audit: dist/ is missing. Run the build first, or pass --base URL.");
      process.exit(1);
    }
    staticServer = await serveDist(dist);
    base = "http://127.0.0.1:" + staticServer.port;
  }

  const chrome = await launchChrome();
  const client = connect(chrome.endpoint);
  await client.ready;

  try {
    for (const page of pages) {
      const { targetId } = await client.send("Target.createTarget", { url: "about:blank" });
      const { sessionId } = await client.send("Target.attachToTarget", { targetId, flatten: true });
      const call = (method, params = {}) => client.send(method, params, sessionId);
      // Needed to force :hover on a node without a pointer.
      await call("DOM.enable");
      await call("CSS.enable");
      const evaluate = async (fn, argument) => {
        const expression = "(" + fn.toString() + ")(" + JSON.stringify(argument ?? {}) + ")";
        const result = await call("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
        if (result?.exceptionDetails) throw new Error(page + ": " + result.exceptionDetails.text);
        return result?.result?.value;
      };

      await call("Emulation.setDeviceMetricsOverride", { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
      await call("Page.navigate", { url: base + "/" + page });
      for (let attempt = 0; attempt < 60; attempt++) {
        const state = await call("Runtime.evaluate", { expression: "document.readyState", returnByValue: true });
        if (state?.result?.value === "complete") break;
        await new Promise((done) => setTimeout(done, 100));
      }
      await new Promise((done) => setTimeout(done, 600));

      const desktop = await evaluate(inspectPage, config);
      for (const detail of desktop.contrast) fail("contrast", page, detail);
      for (const detail of desktop.caps) fail("caps", page, detail);
      for (const detail of desktop.rules) fail("rules", page, detail);

      // The four interactive states, plus the theme flag and the canvas.
      await evaluate(setupStates, page);
      await new Promise((done) => setTimeout(done, 450));
      const states = await evaluate(inspectStates, page);
      for (const detail of states) fail("states", page, detail);
      await checkHover(page, call, evaluate);

      await call("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
      await new Promise((done) => setTimeout(done, 350));
      for (const detail of await evaluate(inspectPhoneMenu, page)) fail("states", page, detail);
      await new Promise((done) => setTimeout(done, 250));
      const narrow = await evaluate(inspectNarrowText, { ...config, minChars: 14 });
      for (const detail of narrow) fail("narrow", page, detail);
      const phone = await evaluate(inspectOverflow, 390);
      if (phone.scrollWidth > 391) {
        fail("overflow", page, "page lays out at " + phone.scrollWidth + "px in a 390px viewport" +
          (phone.offenders.length ? " (" + phone.offenders.join(", ") + ")" : ""));
      }

      await client.send("Target.closeTarget", { targetId });
      console.log(
        page.padEnd(22) + "contrast " + desktop.contrast.length +
        "  caps " + desktop.caps.length +
        "  rules " + desktop.rules.length +
        "  narrow " + narrow.length +
        "  width " + phone.scrollWidth + "/" + phone.width,
      );
    }
  } finally {
    client.close();
    await chrome.close();
    staticServer?.server.close();
  }

  console.log("\nbank: " + bank.total + " questions, " + bank.perExam + " per track");
  if (!failures.length) {
    console.log("audit: all checks passed");
    return;
  }
  console.log("audit: " + failures.length + " problem(s)\n");
      for (const area of ["bank", "admin", "states", "hover", "contrast", "caps", "rules", "narrow", "overflow"]) {
    const group = failures.filter((item) => item.area === area);
    if (!group.length) continue;
    console.log(area + ":");
    for (const item of group) console.log("  " + item.page + " — " + item.detail);
  }
  process.exit(1);
}

await main();
