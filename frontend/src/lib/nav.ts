/**
 * Nav chrome: hide-on-scroll header, mobile menu, active-page links.
 */
export function initNav(): void {
  const header = document.querySelector<HTMLElement>("[data-nav]");
  const toggle = document.querySelector<HTMLButtonElement>("[data-nav-toggle]");
  const mobileNav = document.querySelector<HTMLElement>("[data-mobile-nav]");

  initScrollState(header);
  initMobileMenu(toggle, mobileNav);
  initActiveNavByPath();
}

/**
 * Most nav links are real routes (/, /pricing.html, /careers.html), so
 * "which nav link is active" is a one-time pathname match on load. A few
 * links (Subjects, Method) are in-page anchors into the homepage instead
 * (/#subjects) — those must never be marked active by a pathname-only
 * comparison, since "/#subjects" and "/" share the same pathname and
 * every anchor link would light up together the instant you're on the
 * homepage, regardless of scroll position. Skipping any link with a
 * hash is what keeps that from happening.
 */
function initActiveNavByPath(): void {
  const current = normalizePath(window.location.pathname);
  const links = document.querySelectorAll<HTMLAnchorElement>("[data-nav-link]");

  links.forEach((link) => {
    const url = new URL(link.href, window.location.origin);
    const isCurrentPage = url.hash === "" && normalizePath(url.pathname) === current;
    link.classList.toggle("is-active", isCurrentPage);

    if (isCurrentPage) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
}

function normalizePath(pathname: string): string {
  const stripped = pathname.replace(/\.html$/, "").replace(/\/index$/, "/");
  return stripped.length > 1 ? stripped.replace(/\/$/, "") : stripped;
}

function initScrollState(header: HTMLElement | null): void {
  if (!header) return;
  // The masthead stays in place; it only gains a soft shadow once the page moves.
  const update = () => {
    const y = window.scrollY;
    header.classList.remove("is-hidden");
    header.classList.toggle("is-scrolled", y > 8);
  };

  update();
  // Direct, not through requestAnimationFrame: two class toggles are cheap and
  // the bar must react even when the tab is throttled.
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", update);
}

function initMobileMenu(toggle: HTMLButtonElement | null, panel: HTMLElement | null): void {
  if (!toggle || !panel) return;

  // The phone menu copies the desktop links at runtime. Crawlers and screen
  // readers then see each navigation link once in the page HTML.
  const mobileLinks = panel.querySelector<HTMLElement>("nav");
  if (mobileLinks && mobileLinks.children.length === 0) {
    document.querySelectorAll<HTMLAnchorElement>(".op-nav a").forEach((link) => {
      const clone = link.cloneNode(true) as HTMLAnchorElement;
      clone.classList.remove("is-active");
      clone.removeAttribute("aria-current");
      mobileLinks.append(clone);
    });
  }
  const mobileActions = panel.querySelector<HTMLElement>(".mobile-menu__actions");
  if (mobileActions && mobileActions.children.length === 0) {
    const desktopActions = document.querySelector<HTMLElement>(".op-actions");
    if (desktopActions) {
      Array.from(desktopActions.children).forEach((child) => mobileActions.append(child.cloneNode(true)));
    }
  }

  panel.setAttribute("role", "dialog");
  panel.setAttribute("aria-modal", "true");
  panel.setAttribute("aria-label", "Main menu");
  panel.hidden = true;
  panel.setAttribute("aria-hidden", "true");
  panel.inert = true;

  // A soft dim layer behind the panel. It fades with the panel and closes it on tap.
  const scrim = document.createElement("div");
  scrim.className = "mobile-menu__scrim";
  scrim.setAttribute("aria-hidden", "true");
  panel.parentElement?.insertBefore(scrim, panel);

  let closeTimer = 0;

  const getFocusableItems = (): HTMLElement[] =>
    Array.from(
      panel.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((item) => !item.hasAttribute("hidden"));

  const close = (restoreFocus = false, instant = false) => {
    window.clearTimeout(closeTimer);
    panel.classList.remove("is-open");
    scrim.classList.remove("is-open");
    toggle.classList.remove("is-open");
    panel.inert = true;
    panel.setAttribute("aria-hidden", "true");
    toggle.setAttribute("aria-expanded", "false");
    toggle.setAttribute("aria-label", "Open menu");
    document.body.style.removeProperty("overflow");
    const finish = () => {
      if (!panel.classList.contains("is-open")) panel.hidden = true;
    };
    if (instant) finish();
    else closeTimer = window.setTimeout(finish, 340);
    if (restoreFocus) toggle.focus();
  };

  const open = (focusFirst: boolean) => {
    window.clearTimeout(closeTimer);
    panel.hidden = false;
    panel.inert = false;
    panel.setAttribute("aria-hidden", "false");
    toggle.setAttribute("aria-expanded", "true");
    toggle.setAttribute("aria-label", "Close menu");
    document.body.style.overflow = "hidden";
    // Next frame: the browser paints the closed state first, so the panel
    // slides and fades in instead of snapping open.
    window.requestAnimationFrame(() => {
      panel.classList.add("is-open");
      scrim.classList.add("is-open");
      toggle.classList.add("is-open");
    });

    if (!focusFirst) return;
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        if (!panel.classList.contains("is-open")) return;
        getFocusableItems()[0]?.focus();
      });
    });
  };

  toggle.addEventListener("click", event => {
    if (panel.classList.contains("is-open")) close(true);
    else open(event.detail === 0);
  });

  panel.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => close(false));
  });

  document.addEventListener("pointerdown", (event) => {
    if (!panel.classList.contains("is-open") || !(event.target instanceof Node)) return;
    if (!panel.contains(event.target) && !toggle.contains(event.target)) close(false);
  });

  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && panel.classList.contains("is-open")) {
      event.preventDefault();
      close(true);
    }
  });

  panel.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || !panel.classList.contains("is-open")) return;

    const items = getFocusableItems();
    if (items.length === 0) {
      event.preventDefault();
      toggle.focus();
      return;
    }

    const first = items[0];
    const last = items[items.length - 1];
    const active = document.activeElement;
    const focusIsInside = active instanceof HTMLElement && panel.contains(active);

    if (event.shiftKey && (!focusIsInside || active === first)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (!focusIsInside || active === last)) {
      event.preventDefault();
      first.focus();
    }
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 760 && panel.classList.contains("is-open")) close(false, true);
  });
}
