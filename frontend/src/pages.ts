import "./styles.css";

function closeSiteMenu(): void {
  for (const menu of document.querySelectorAll<HTMLElement>(".site-mega")) menu.hidden = true;
  for (const trigger of document.querySelectorAll<HTMLElement>(".site-nav__trigger")) trigger.setAttribute("aria-expanded", "false");
}

document.addEventListener("click", (event) => {
  const target = event.target as Element | null;
  if (!target) return;

  const siteTrigger = target.closest<HTMLElement>(".site-nav__trigger");
  if (siteTrigger) {
    const menuId = siteTrigger.getAttribute("aria-controls");
    const menu = menuId ? document.getElementById(menuId) : null;
    const willOpen = menu?.hidden ?? false;
    closeSiteMenu();
    if (menu && willOpen) {
      menu.hidden = false;
      siteTrigger.setAttribute("aria-expanded", "true");
    }
    return;
  }

  if (!target.closest(".site-nav")) closeSiteMenu();
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeSiteMenu();
});

document.addEventListener("dragstart", (event) => {
  const target = event.target as Element | null;
  if (target?.closest?.("img")) event.preventDefault();
});

// ---------- Page motion: scroll reveals + count-up facts ----------
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function animateCount(el: HTMLElement): void {
  if (el.dataset.counted === "1") return;
  el.dataset.counted = "1";
  const target = Number(el.dataset.count ?? "0");
  const suffix = el.dataset.suffix ?? "";
  if (!Number.isFinite(target) || reducedMotion) {
    el.textContent = `${target.toLocaleString("en-US")}${suffix}`;
    return;
  }
  const duration = 1100;
  const start = performance.now();
  const tick = (now: number): void => {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = `${Math.round(target * eased).toLocaleString("en-US")}${suffix}`;
    if (progress < 1) requestAnimationFrame(tick);
    else el.textContent = `${target.toLocaleString("en-US")}${suffix}`;
  };
  requestAnimationFrame(tick);
}

function initPageMotion(): void {
  const revealItems = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
  const counters = Array.from(document.querySelectorAll<HTMLElement>("[data-count]"));
  if (reducedMotion || !("IntersectionObserver" in window)) {
    for (const item of revealItems) item.classList.add("is-visible");
    for (const counter of counters) animateCount(counter);
    return;
  }
  document.documentElement.classList.add("js-reveal");
  const reveal = (el: HTMLElement): void => {
    if (el.classList.contains("is-visible")) return;
    el.classList.add("is-visible");
    for (const counter of Array.from(el.querySelectorAll<HTMLElement>("[data-count]"))) animateCount(counter);
  };
  const inView = (el: HTMLElement): boolean => {
    const rect = el.getBoundingClientRect();
    return rect.top < window.innerHeight * 0.95 && rect.bottom > 0;
  };
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        reveal(el);
        observer.unobserve(el);
      }
    },
    { threshold: 0.12, rootMargin: "0px 0px -40px 0px" }
  );
  for (const item of revealItems) {
    if (inView(item)) reveal(item);
    else observer.observe(item);
  }
}

initPageMotion();
