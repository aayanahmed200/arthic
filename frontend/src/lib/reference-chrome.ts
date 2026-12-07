const HEADER = `<header class="op-header" data-header data-nav>
  <div class="op-header__inner">
    <a class="op-brand" href="/" aria-label="Arthic home">Arthic</a>
    <nav class="op-nav" aria-label="Primary navigation">
      <a href="/" data-nav-link>Home</a>
      <a href="/study-preview.html" data-nav-link>Practice</a>
      <a href="/subjects.html">Exams</a>
      <a href="/pricing.html" data-nav-link>Pricing</a>
      <a href="/careers.html">Careers</a>
    </nav>
    <div class="op-actions"><a class="op-btn op-btn--solid" href="/waitlist.html">Join waitlist</a></div>
    <button class="op-menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu"
      aria-label="Open navigation" data-menu-toggle data-nav-toggle>
      <span></span><span></span><span class="sr-only" data-nav-toggle-label>Open navigation</span>
    </button>
  </div>
</header>`;

const MOBILE_MENU = `<div class="mobile-menu" id="mobile-menu" data-mobile-menu data-mobile-nav hidden aria-hidden="true">
  <nav aria-label="Mobile navigation">
    <a href="/" data-mobile-link>Home</a>
    <a href="/study-preview.html" data-mobile-link>Practice</a>
    <a href="/pricing.html" data-mobile-link>Pricing</a>
    <a href="/careers.html" data-mobile-link>Careers</a>
    <a href="/waitlist.html" data-mobile-link>Join waitlist</a>
  </nav>
</div>`;

const FOOTER = `<footer class="site-footer" id="site-footer">
  <div class="footer-inner">
    <nav class="footer-grid" aria-label="Footer navigation">
      <div class="footer-column">
        <span>Learn</span>
        <a href="/study-preview.html">Practice</a>
        <a href="/subjects.html">Exams</a>
        <a href="/method.html">How it works</a>
        <a href="/pricing.html">Pricing</a>
      </div>
      <div class="footer-column">
        <span>Exam boards</span>
        <a href="/subjects.html#lcat">LCAT</a>
        <a href="/subjects.html#net">NUST NET</a>
        <a href="/subjects.html#css">CSS</a>
        <a href="/subjects.html#mdcat">MDCAT</a>
      </div>
      <div class="footer-column">
        <span>Company</span>
        <a href="/careers.html">Careers</a>
        <a href="/waitlist.html">Early access</a>
        <a href="mailto:hello@arthic.tech">Contact</a>
      </div>
      <div class="footer-column">
        <span>Policies</span>
        <a href="/terms.html">Terms of use</a>
        <a href="/privacy.html">Privacy policy</a>
        <a href="/cookies.html">Cookie policy</a>
      </div>
    </nav>
    <a class="footer-email" href="mailto:hello@arthic.tech">hello@arthic.tech</a>
  </div>
</footer>`;

let surfaceObserver: MutationObserver | null = null;

function applyReferenceSurfaces(): void {
  const cream = "#FFFFFF";
  const forest = "#0A0A0A";
  const surfaceSelector = [
    "main", ".content-main", ".home-page",
    "main > section:not(.not-found-card)",
    ".content-main > section:not(.not-found-card)",
    "[data-page-surface]"
  ].join(",");

  const applySurface = (surface: HTMLElement): void => {
    surface.style.setProperty("background-color", cream, "important");
    surface.style.setProperty("background-image", "none", "important");
    surface.style.setProperty("color", forest, "important");
  };

  document.documentElement.style.setProperty("background-color", cream, "important");
  document.documentElement.style.setProperty("background-image", "none", "important");
  document.body.style.setProperty("background-color", cream, "important");
  document.body.style.setProperty("background-image", "none", "important");
  document.body.style.setProperty("color", forest, "important");
  document.querySelectorAll<HTMLElement>(surfaceSelector).forEach(applySurface);

  // Keep delayed content on the same canvas too.
  if (!surfaceObserver) {
    surfaceObserver = new MutationObserver((records) => {
      records.forEach((record) => record.addedNodes.forEach((node) => {
        if (!(node instanceof HTMLElement)) return;
        if (node.matches(surfaceSelector)) applySurface(node);
        node.querySelectorAll<HTMLElement>(surfaceSelector).forEach(applySurface);
      }));
    });
    surfaceObserver.observe(document.body, { childList: true, subtree: true });
  }
}


function applyBrandFooter(): void {
  const cream = "#FFFFFF";
  const forest = "#0A0A0A";
  const footerSelector = ".site-footer,.footer-frame,.footer,.footer-inner,.footer-grid,.footer-column";
  document.querySelectorAll<HTMLElement>(footerSelector).forEach((surface) => {
    surface.style.setProperty("background-color", cream, "important");
    surface.style.setProperty("background-image", "none", "important");
    surface.style.setProperty("border", "0", "important");
    surface.style.setProperty("box-shadow", "none", "important");
    surface.style.setProperty("color", forest, "important");
  });

  // The older stylesheet forces a link colour on every anchor with a heavier
  // selector than any page rule can reach, so the footer ink is set here.
  document.querySelectorAll<HTMLElement>(".site-footer").forEach((footer) => {
    footer.style.setProperty("padding", "52px 0 36px", "important");
    footer.style.setProperty("border-top", "1px solid #e6e6e3", "important");
    footer.querySelectorAll<HTMLElement>(".footer-column > span").forEach((label) => {
      label.style.setProperty("color", "#8a8a86", "important");
    });
    footer.querySelectorAll<HTMLAnchorElement>(".footer-column a").forEach((link) => {
      link.style.setProperty("color", "#575757", "important");
    });
    footer.querySelectorAll<HTMLAnchorElement>(".footer-email").forEach((email) => {
      email.style.setProperty("color", "#0a0a0a", "important");
    });
  });
}

export function initReferenceChrome(): void {
  const existingHeader = document.querySelector<HTMLElement>("[data-nav], .site-header");
  if (existingHeader) existingHeader.outerHTML = HEADER;

  const existingMenu = document.querySelector<HTMLElement>("[data-mobile-nav], [data-mobile-menu]");
  if (existingMenu) existingMenu.outerHTML = MOBILE_MENU;

  const existingFooter = document.querySelector<HTMLElement>(".footer-frame, [data-footer-root], .site-footer");
  if (existingFooter) existingFooter.outerHTML = FOOTER;

  document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')?.setAttribute("content", "#FFFFFF");

  // Every page shares the homepage's display face.
  if (!document.querySelector('link[data-op-fonts]')) {
    const fonts = document.createElement("link");
    fonts.rel = "stylesheet";
    fonts.href =
      "https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=Inter:wght@400;500;600&display=swap";
    fonts.setAttribute("data-op-fonts", "");
    document.head.append(fonts);
  }
  document.querySelector<HTMLLinkElement>('link[rel="icon"]')?.setAttribute("href", "/favicon.svg");
  document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')?.setAttribute("href", "/icon-512.png");
  applyReferenceSurfaces();
  applyBrandFooter();
  applyHeaderInk();
}

/**
 * The old global `a:not(...)` rules outrank anything a page rule can write,
 * so the masthead ink is pinned inline.
 */
function applyHeaderInk(): void {
  document.querySelectorAll<HTMLElement>(".op-brand").forEach((brand) => {
    brand.style.setProperty("color", "#0a0a0a", "important");
    brand.style.setProperty("-webkit-text-fill-color", "#0a0a0a", "important");
  });
  document.querySelectorAll<HTMLAnchorElement>(".op-nav a").forEach((link) => {
    link.style.setProperty("color", "#575757", "important");
    link.style.setProperty("-webkit-text-fill-color", "#575757", "important");
  });
  document.querySelectorAll<HTMLAnchorElement>(".op-header a.op-btn--solid").forEach((button) => {
    button.style.setProperty("color", "#ffffff", "important");
    button.style.setProperty("-webkit-text-fill-color", "#ffffff", "important");
  });
  document.querySelectorAll<HTMLAnchorElement>(".op-header a.op-btn--ghost").forEach((button) => {
    button.style.setProperty("color", "#0a0a0a", "important");
    button.style.setProperty("-webkit-text-fill-color", "#0a0a0a", "important");
  });
}
