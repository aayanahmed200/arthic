/**
 * Cookie-less, first-party analytics.
 *
 * No cookies, no localStorage, no fingerprint stored on the device: this only
 * posts event names to /api/track, which counts them and forgets the visitor.
 * Nothing here may break a page, so every send is wrapped and every failure is
 * swallowed — a beacon is never worth an error message to a visitor.
 */

type Props = Record<string, string | number | boolean>;

const ENDPOINT = "/api/track";
const MAX_CLIENT_ERRORS = 5;

let started = false;
let clientErrors = 0;

function hostOf(value: string): string {
  try {
    return new URL(value).hostname;
  } catch {
    return "";
  }
}

function post(payload: Record<string, unknown>): void {
  const body = JSON.stringify(payload);
  try {
    // A Blob keeps the JSON content type; a bare string would arrive as text/plain.
    if (typeof navigator.sendBeacon === "function" && navigator.sendBeacon(ENDPOINT, new Blob([body], { type: "application/json" }))) {
      return;
    }
  } catch {
    // fall through to fetch
  }
  try {
    void fetch(ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // deliberately silent
  }
}

export function track(name: string, props: Props = {}): void {
  post({
    name,
    props,
    path: location.pathname,
    referrer: document.referrer ? hostOf(document.referrer) : "",
  });
}

function trackClientError(kind: string, message: string): void {
  if (clientErrors >= MAX_CLIENT_ERRORS) return;
  clientErrors += 1;
  track("client_error", { kind, message: message.slice(0, 60) });
}

/**
 * Which pages send people to the two forms the business runs on. Recorded as
 * a click on the source page; the destination page's own view is separate, so
 * nothing needs to be remembered between pages.
 */
const CTA_TARGETS = ["/apply.html", "/waitlist.html", "/study-preview.html", "/pricing.html"];

function watchCallsToAction(): void {
  document.addEventListener(
    "click",
    (event) => {
      const target = event.target as Element | null;
      const anchor = target?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      let pathname = "";
      try {
        pathname = new URL(anchor.href, location.href).pathname;
      } catch {
        return;
      }
      if (!CTA_TARGETS.some((page) => pathname === page || pathname.endsWith(page))) return;
      track("cta_click", {
        target: pathname,
        label: (anchor.textContent ?? "").replace(/\s+/g, " ").trim().slice(0, 40),
      });
    },
    { capture: true },
  );
}

export function initTelemetry(): void {
  if (started) return;
  started = true;

  track("pageview");
  watchCallsToAction();

  window.addEventListener("error", (event) => {
    if (!(event instanceof ErrorEvent)) return;
    trackClientError("error", String(event.message || "script error"));
  });
  window.addEventListener("unhandledrejection", (event) => {
    const reason = event.reason;
    trackClientError("rejection", reason instanceof Error ? reason.message : String(reason ?? "unhandled rejection"));
  });
}
