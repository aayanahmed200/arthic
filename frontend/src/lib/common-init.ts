/**
 * Shared page bootstrap for the standalone Arthic pages.
 */
import { initNav } from "./nav";
import { initRegionPopover } from "./regions";
import { initSmoothScroll } from "./smooth-scroll";
import { initSubscribeForm } from "./subscribe";
import { initButtons } from "./buttons";
import { initFaq } from "./faq";
import { initExamFinder } from "./exam-finder";
import { initCustomSelects } from "./custom-select";
import { initTelemetry } from "./telemetry";
import { initPageTransitions } from "./page-transition";
import { startProgressSync } from "./progress-sync";

function forwardSigninHash(): boolean {
  if (typeof window === "undefined") return false;
  const path = window.location.pathname;
  if (path !== "/" && path !== "/index.html") return false;
  const hash = window.location.hash;
  if (!hash || hash.length < 2) return false;
  const params = new URLSearchParams(hash.slice(1));
  if (!params.get("access_token") && !params.get("error") && !params.get("error_description")) return false;
  window.location.replace("/signin.html" + window.location.search + hash);
  return true;
}

export function initCommon(): void {
  // The default mailer returns links to the site root. Send the token to the
  // sign-in page so the student finishes sign-in and sees the right state.
  if (forwardSigninHash()) return;
  // First, so a later failure still records the visit.
  initTelemetry();
  startProgressSync();
  initPageTransitions();
  initNav();
  initRegionPopover();
  initSmoothScroll();
  initSubscribeForm();
  initButtons();
  initFaq();
  initExamFinder();
  initCustomSelects();
}
