/* Arthic service worker: app shell, offline practice page and saved questions. */
const VERSION = "arthic-offline-v1";

const CORE_PAGES = [
  "/",
  "/study-preview.html",
  "/subjects.html",
  "/plan.html",
  "/progress.html",
  "/revision.html",
];

const CORE_ASSETS = [
  "/site.webmanifest",
  "/favicon-rock-a.svg",
  "/favicon-rock-a-32.png",
  "/favicon-rock-a-192.png",
  "/apple-touch-icon-180.png",
  "/icon-rock-a-512.png",
  "/fonts/dm-sans-latin.woff2",
];

function assetUrlsFromHtml(html) {
  const urls = new Set();
  const pattern = /(?:src|href)="(\/(?:assets|fonts)\/[^"]+)"/g;
  let match;
  while ((match = pattern.exec(html))) urls.add(match[1]);
  return [...urls];
}

async function cacheAsset(cache, url) {
  try {
    const response = await fetch(url, { cache: "reload" });
    if (!response || !response.ok) return;
    await cache.put(url, response.clone());
    if (url.endsWith(".css")) {
      const css = await response.text();
      const fontPattern = /url\((['"]?)(\/[^)'"]+\.(?:woff2?|png|svg|webp))\1\)/g;
      let match;
      while ((match = fontPattern.exec(css))) {
        const nested = match[2];
        try {
          const nestedResponse = await fetch(nested, { cache: "reload" });
          if (nestedResponse && nestedResponse.ok) await cache.put(nested, nestedResponse);
        } catch {
          // A missing font only changes the fallback face while offline.
        }
      }
    }
  } catch {
    // Skip one asset and keep installing the rest.
  }
}

async function cachePage(cache, url) {
  try {
    const response = await fetch(url, { cache: "reload" });
    if (!response || !response.ok) return;
    const html = await response.clone().text();
    await cache.put(url, response);
    for (const asset of assetUrlsFromHtml(html)) await cacheAsset(cache, asset);
  } catch {
    // A missing page must not block the offline practice page.
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(VERSION);
    await Promise.allSettled([
      ...CORE_ASSETS.map((url) => cacheAsset(cache, url)),
      ...CORE_PAGES.map((url) => cachePage(cache, url)),
    ]);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => key !== VERSION).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // API calls stay live. Offline practice uses its bundled question set.
  if (url.pathname.startsWith("/api/")) return;

  if (request.mode === "navigate") {
    event.respondWith((async () => {
      const cache = await caches.open(VERSION);
      try {
        const fresh = await fetch(request);
        if (fresh && fresh.ok) await cache.put(request, fresh.clone());
        return fresh;
      } catch {
        const cached = await cache.match(request, { ignoreSearch: true });
        if (cached) return cached;
        const practice = await cache.match("/study-preview.html");
        if (practice) return practice;
        return new Response(
          "<!doctype html><meta charset=\"utf-8\"><title>Offline | Arthic</title><p>You are offline. Open the practice page again when your connection returns.</p>",
          { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } },
        );
      }
    })());
    return;
  }

  event.respondWith((async () => {
    const cache = await caches.open(VERSION);
    const cached = await cache.match(request, { ignoreSearch: true });
    if (cached) return cached;
    try {
      const fresh = await fetch(request);
      if (fresh && fresh.ok) await cache.put(request, fresh.clone());
      return fresh;
    } catch {
      return Response.error();
    }
  })());
});
