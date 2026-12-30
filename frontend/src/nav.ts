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

export function setupSiteNav(): void {
  if (document.documentElement.dataset.arthicNav === "1") return;
  document.documentElement.dataset.arthicNav = "1";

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
    if (event.key === "Escape") closeSiteMenus();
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
    document.documentElement.classList.add("page-leaving");
    window.setTimeout(() => {
      window.location.href = link.href;
    }, 170);
  });

  window.addEventListener("pageshow", () => {
    document.documentElement.classList.remove("page-leaving");
  });
}
