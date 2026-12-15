/**
 * Shared page bootstrap for the standalone Arthic pages. The sign-in link is
 * removed from the sign-in page before nav handlers are attached.
 */
import { initReferenceChrome } from "./reference-chrome";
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

export function initCommon(): void {
  // First, so a later failure still records the visit.
  initTelemetry();
  initReferenceChrome();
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
