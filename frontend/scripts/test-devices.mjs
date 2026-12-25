/**
 * Multi-device and slow-network check.
 *
 * Opens key pages in headless Chrome at phone, tablet and desktop widths and
 * fails when a page is wider than the viewport. Then throttles the network to
 * slow 3G and verifies the home page and practice page still render their main
 * heading and fit the screen.
 *
 * Needs Chrome: set CHROME_PATH if it is not in the usual place.
 * Build first so dist/ exists.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync } from "node:fs";
import { rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { preview } from "vite";

const root = fileURLToPath(new URL("..", import.meta.url));
const dist = join(root, "dist");
assert.equal(existsSync(join(dist, "index.html")), true, "dist/ is missing. Run the build first.");

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.CHROME_BIN,
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  ];
  return candidates.find((candidate) => candidate && existsSync(candidate)) ?? null;
}

async function launchChrome() {
  const binary = findChrome();
  if (!binary) throw new Error("no Chrome found; set CHROME_PATH");
  const profile = mkdtempSync(join(tmpdir(), "arthic-devices-"));
  const child = spawn(binary, [
    "--headless=new", "--remote-debugging-port=0", "--user-data-dir=" + profile,
    "--no-first-run", "--no-default-browser-check", "--disable-gpu",
    "--disable-dev-shm-usage", "--no-sandbox", "about:blank",
  ]);
  const endpoint = await new Promise((resolveEndpoint, rejectEndpoint) => {
    const timer = setTimeout(() => rejectEndpoint(new Error("Chrome did not start")), 30000);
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

const server = await preview({
  root,
  configFile: join(root, "vite.config.ts"),
  logLevel: "silent",
  preview: { host: "127.0.0.1", port: 4181, strictPort: false },
});
const base = server.resolvedUrls.local[0].replace(/\/$/, "");
const chrome = await launchChrome();
const client = connect(chrome.endpoint);
await client.ready;
const failures = [];
let widthCount = 0;
let pageCount = 0;

async function waitComplete(call, timeoutMs = 30000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const state = await call("Runtime.evaluate", { expression: "document.readyState", returnByValue: true });
    if (state?.result?.value === "complete") return;
    await new Promise((done) => setTimeout(done, 150));
  }
  throw new Error("page did not finish loading in " + timeoutMs + "ms");
}

async function inspect(call) {
  const expression = `(() => {
    const offenders = [];
    const width = window.innerWidth;
    for (const el of document.querySelectorAll("body *")) {
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width > 1 && rect.right > width + 1.5) offenders.push(el.tagName.toLowerCase() + "." + String(el.className || "").split(" ")[0]);
    }
    return {
      scrollWidth: document.documentElement.scrollWidth,
      width,
      h1: document.querySelector("h1")?.textContent?.trim() ?? "",
      offenders: [...new Set(offenders)].slice(0, 4),
    };
  })()`;
  const result = await call("Runtime.evaluate", { expression, returnByValue: true });
  return result?.result?.value ?? {};
}

try {
  const target = await client.send("Target.createTarget", { url: "about:blank" });
  const { sessionId } = await client.send("Target.attachToTarget", { targetId: target.targetId, flatten: true });
  const call = (method, params = {}) => client.send(method, params, sessionId);
  await call("Page.enable");
  await call("Runtime.enable");
  await call("Network.enable");

  const pages = ["/", "/study-preview.html", "/plan.html", "/progress.html", "/revision.html", "/lcat.html", "/pricing.html", "/waitlist.html"];
  const widths = [360, 390, 430, 768, 1024, 1440];
  widthCount = widths.length;
  pageCount = pages.length;

  for (const width of widths) {
    const height = width <= 430 ? 844 : width <= 768 ? 1024 : 900;
    await call("Emulation.setDeviceMetricsOverride", {
      width, height, deviceScaleFactor: 1, mobile: width <= 430,
    });
    for (const pathname of pages) {
      await call("Page.navigate", { url: base + pathname });
      await waitComplete(call, 15000);
      await new Promise((done) => setTimeout(done, 250));
      const page = await inspect(call);
      if (!page.h1) failures.push(`${width}px ${pathname}: no h1`);
      if (page.scrollWidth > width + 1) {
        failures.push(`${width}px ${pathname}: layout is ${page.scrollWidth}px wide (${page.offenders.join(", ")})`);
      }
    }
    console.log(`width ${width}: checked ${pages.length} pages`);
  }

  // Slow 3G: 400 ms round trip and 400 kbps down.
  await call("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  await call("Network.setCacheDisabled", { cacheDisabled: true });
  await call("Network.emulateNetworkConditions", {
    offline: false,
    latency: 400,
    downloadThroughput: 50 * 1024,
    uploadThroughput: 25 * 1024,
    connectionType: "cellular3g",
  });
  for (const [pathname, started] of [["/", Date.now()], ["/study-preview.html", Date.now()]]) {
    const at = Date.now();
    await call("Page.navigate", { url: base + pathname });
    await waitComplete(call, 30000);
    await new Promise((done) => setTimeout(done, 300));
    const page = await inspect(call);
    if (!page.h1) failures.push(`slow network ${pathname}: no h1 after load`);
    if (page.scrollWidth > 391) failures.push(`slow network ${pathname}: overflow ${page.scrollWidth}px`);
    console.log(`slow 3G ${pathname}: loaded in ${Date.now() - at}ms, h1="${page.h1.slice(0, 40)}"`);
  }

  await client.send("Target.closeTarget", { targetId: target.targetId });
} finally {
  client.close();
  await chrome.close();
  await server.close?.();
  server.httpServer?.close();
}

if (failures.length) {
  console.error("Device/slow-network check failed:");
  for (const line of failures) console.error("  " + line);
  process.exit(1);
}
console.log(`Device/slow-network check passed (${widthCount} widths, ${pageCount} pages, slow 3G).`);
