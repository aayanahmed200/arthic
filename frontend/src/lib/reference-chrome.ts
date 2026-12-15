/**
 * Shared chrome. Every route gets the same masthead: the wordmark on the left,
 * the page links in the middle, and the two actions on the right. There is no
 * footer; the page ends on its own content.
 */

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

const MOBILE_MENU = `<div class="mobile-menu" id="mobile-menu" data-mobile-menu data-mobile-nav hidden aria-hidden="true">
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

export function initReferenceChrome(): void {
  // Any page header is replaced, so the masthead is identical on every route.
  const existingHeader = document.querySelector<HTMLElement>("header");
  if (existingHeader) existingHeader.outerHTML = HEADER;

  const existingMenu = document.querySelector<HTMLElement>(
    "[data-mobile-nav], [data-mobile-menu], .mobile-nav, .mobile-menu",
  );
  if (existingMenu) existingMenu.outerHTML = MOBILE_MENU;

  // The site has no footer any more. Remove any that a page still carries.
  document
    .querySelectorAll<HTMLElement>(".footer-frame, .site-footer, .footer, [data-footer-root]")
    .forEach((footer) => footer.remove());

  // The sign-in page does not link to itself.
  if (window.location.pathname.replace(/\/$/, "").endsWith("/signin.html")) {
    document.querySelectorAll("[data-signin-link]").forEach((link) => link.remove());
  }

  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", "#f7f6f2");

  // Fonts are bundled with the stylesheets now, so every page shares the
  // homepage's faces without a third-party request.
  document.querySelector<HTMLLinkElement>('link[rel="icon"]')?.setAttribute("href", "/favicon.svg");
  document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')?.setAttribute("href", "/icon-512.png");
}
