const CLOSE_MS = 230;
let closeTimer: number | undefined;

function prefersReduced(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function navMenus(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(".site-mega"));
}

function navTriggers(): HTMLElement[] {
  return Array.from(document.querySelectorAll<HTMLElement>(".site-nav__trigger"));
}

function hideMenusLater(): void {
  if (closeTimer) window.clearTimeout(closeTimer);
  closeTimer = window.setTimeout(() => {
    for (const menu of navMenus()) {
      if (!menu.classList.contains("is-open")) menu.hidden = true;
    }
  }, CLOSE_MS);
}

export function closeSiteMenus(immediate = false): void {
  for (const menu of navMenus()) {
    menu.classList.remove("is-open");
    menu.setAttribute("aria-hidden", "true");
  }
  for (const trigger of navTriggers()) trigger.setAttribute("aria-expanded", "false");
  if (immediate) {
    if (closeTimer) window.clearTimeout(closeTimer);
    for (const menu of navMenus()) menu.hidden = true;
  } else {
    hideMenusLater();
  }
}

function openSiteMenu(menu: HTMLElement, trigger: HTMLElement): void {
  if (closeTimer) window.clearTimeout(closeTimer);
  for (const item of navMenus()) {
    if (item === menu) continue;
    item.classList.remove("is-open");
    item.setAttribute("aria-hidden", "true");
  }
  for (const item of navTriggers()) item.setAttribute("aria-expanded", String(item === trigger));
  menu.hidden = false;
  menu.setAttribute("aria-hidden", "false");
  // Force the closed state to paint, then open on the next frame for a smooth transition.
  void menu.offsetWidth;
  menu.classList.add("is-open");
  hideMenusLater();
}

function closeMobileNav(): void {
  const panel = document.getElementById("site-mobile-nav");
  const toggle = document.querySelector<HTMLButtonElement>(".site-nav__toggle");
  const header = document.querySelector<HTMLElement>(".landing-header");
  if (!panel || !toggle) return;
  panel.hidden = true;
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-label", "Open menu");
  header?.classList.remove("is-mobile-nav-open");
}

function openMobileNav(): void {
  const panel = document.getElementById("site-mobile-nav");
  const toggle = document.querySelector<HTMLButtonElement>(".site-nav__toggle");
  const header = document.querySelector<HTMLElement>(".landing-header");
  if (!panel || !toggle) return;
  closeSiteMenus(true);
  panel.hidden = false;
  toggle.setAttribute("aria-expanded", "true");
  toggle.setAttribute("aria-label", "Close menu");
  header?.classList.add("is-mobile-nav-open");
}

function buildMobileNav(): void {
  const header = document.querySelector<HTMLElement>(".landing-header");
  const inner = header?.querySelector<HTMLElement>(".landing-header__inner");
  const nav = inner?.querySelector<HTMLElement>(".site-nav");
  if (!header || !inner || !nav || inner.querySelector(".site-nav__toggle")) return;

  const toggle = document.createElement("button");
  toggle.className = "site-nav__toggle";
  toggle.type = "button";
  toggle.setAttribute("aria-expanded", "false");
  toggle.setAttribute("aria-controls", "site-mobile-nav");
  toggle.setAttribute("aria-label", "Open menu");
  toggle.innerHTML = '<span class="site-nav__toggle-bars" aria-hidden="true"><span></span><span></span><span></span></span>';
  inner.appendChild(toggle);

  const panel = document.createElement("div");
  panel.className = "site-mobile-nav";
  panel.id = "site-mobile-nav";
  panel.hidden = true;
  const wrap = document.createElement("nav");
  wrap.className = "site-mobile-nav__inner";
  wrap.setAttribute("aria-label", "Mobile");

  for (const child of Array.from(nav.children)) {
    if (child instanceof HTMLElement && child.classList.contains("site-nav__item--menu")) {
      const trigger = child.querySelector(".site-nav__trigger");
      const group = document.createElement("div");
      group.className = "site-mobile-nav__group";
      const label = document.createElement("p");
      label.className = "site-mobile-nav__label";
      label.textContent = (trigger?.textContent ?? "").replace(/\s+/g, " ").trim();
      group.appendChild(label);
      const links = document.createElement("div");
      links.className = "site-mobile-nav__links";
      child.querySelectorAll<HTMLAnchorElement>(".site-mega__link").forEach((orig) => {
        const link = document.createElement("a");
        link.className = "site-mobile-nav__link";
        link.href = orig.getAttribute("href") ?? "#";
        const icon = orig.querySelector<HTMLElement>(".site-mega__icon");
        if (icon) link.appendChild(icon.cloneNode(true));
        const text = document.createElement("span");
        text.textContent = (orig.textContent ?? "").trim();
        link.appendChild(text);
        links.appendChild(link);
      });
      group.appendChild(links);
      wrap.appendChild(group);
    } else if (child instanceof HTMLAnchorElement && child.classList.contains("site-nav__link")) {
      const link = document.createElement("a");
      link.className = "site-mobile-nav__single";
      link.href = child.getAttribute("href") ?? "#";
      const text = document.createElement("span");
      text.textContent = (child.textContent ?? "").trim();
      link.appendChild(text);
      wrap.appendChild(link);
    }
  }
  panel.appendChild(wrap);
  header.appendChild(panel);

  toggle.addEventListener("click", (event) => {
    event.stopPropagation();
    if (panel.hidden) openMobileNav();
    else closeMobileNav();
  });

  panel.addEventListener("click", (event) => {
    if ((event.target as Element | null)?.closest("a")) closeMobileNav();
  });

  document.addEventListener("click", (event) => {
    if (!panel.hidden && event.target instanceof Node && !header.contains(event.target)) closeMobileNav();
  });

  window.addEventListener("resize", () => {
    if (window.innerWidth > 1060 && !panel.hidden) closeMobileNav();
  });
}

export function setupSiteNav(): void {
  if (document.documentElement.dataset.arthicNav === "1") return;
  document.documentElement.dataset.arthicNav = "1";

  buildMobileNav();

  document.addEventListener("click", (event) => {
    const target = event.target as Element | null;
    if (!target) return;
    const trigger = target.closest<HTMLElement>(".site-nav__trigger");
    if (trigger) {
      event.preventDefault();
      const menuId = trigger.getAttribute("aria-controls");
      const menu = menuId ? document.getElementById(menuId) : null;
      if (!menu) return;
      if (menu.classList.contains("is-open")) closeSiteMenus();
      else openSiteMenu(menu, trigger);
      return;
    }
    if (!target.closest(".site-nav")) closeSiteMenus();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeSiteMenus();
      closeMobileNav();
    }
  });

  // Soft page fade when moving between internal pages.
  document.addEventListener("click", (event) => {
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>("a[href]");
    if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
    const raw = link.getAttribute("href") ?? "";
    if (!raw || raw.startsWith("#") || raw.startsWith("mailto:") || raw.startsWith("tel:") || /^https?:\/\//i.test(raw)) return;
    if (link.origin !== window.location.origin) return;
    if (link.pathname === window.location.pathname && link.search === window.location.search && link.hash) return;
    if (prefersReduced() || document.documentElement.classList.contains("page-leaving")) return;
    event.preventDefault();
    closeSiteMenus(true);
    closeMobileNav();
    document.documentElement.classList.add("page-leaving");
    window.setTimeout(() => {
      window.location.href = link.href;
    }, 170);
  });

  window.addEventListener("pageshow", () => {
    document.documentElement.classList.remove("page-leaving");
  });
}
