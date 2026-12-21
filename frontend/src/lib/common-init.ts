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
import { forwardSigninFromHome } from "./student-session";
import { initAccountLink } from "./account-link";
import { initKeyDates } from "./key-dates";
import { initFooterMotion } from "./footer-motion";

export function initCommon(): void {
  // The default mailer returns links to the site root. Send the token to the
  // sign-in page so the student finishes sign-in and sees the right state.
  if (forwardSigninFromHome()) return;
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
  initAccountLink();
  initKeyDates();
  initFooterMotion();
}
