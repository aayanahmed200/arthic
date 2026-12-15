/**
 * The header and phone menu are written in each page. The sign-in page is
 * the one page that must not link to itself.
 */
export function initReferenceChrome(): void {
  if (window.location.pathname.replace(/\/$/, "").endsWith("/signin.html")) {
    document.querySelectorAll("[data-signin-link]").forEach((link) => link.remove());
  }
}
