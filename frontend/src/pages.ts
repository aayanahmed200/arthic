import "./styles.css";
import "./page-v2.css";
import { setupSiteNav } from "./nav";
import { initUniProfileModal } from "./uni-profile";

setupSiteNav();
initUniProfileModal();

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

// ---------- Ranking table search ----------
function normaliseText(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim();
}

function initRankingSearch(): void {
  for (const board of Array.from(document.querySelectorAll<HTMLElement>(".rk-board"))) {
    const input = board.querySelector<HTMLInputElement>(".rk-search__input");
    const status = board.querySelector<HTMLElement>(".rk-search__status");
    const empty = board.querySelector<HTMLElement>(".rk-empty");
    const emptyQuery = board.querySelector<HTMLElement>(".rk-empty__query");
    const rows = Array.from(board.querySelectorAll<HTMLElement>(".rk-row"));
    if (!input || !status || !rows.length) continue;
    const total = rows.length;
    const names = rows.map((row) => normaliseText(row.querySelector(".rk-name")?.textContent ?? ""));
    const update = (): void => {
      const raw = input.value.trim();
      const query = normaliseText(raw);
      let shown = 0;
      rows.forEach((row, index) => {
        const match = !query || names[index].includes(query);
        row.hidden = !match;
        if (match) shown += 1;
      });
      status.textContent = query ? `${shown} of ${total} schools` : `${total} schools`;
      if (empty) empty.hidden = shown > 0;
      if (emptyQuery) emptyQuery.textContent = raw;
    };
    input.addEventListener("input", update);
    input.addEventListener("search", update);
    input.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && input.value) {
        input.value = "";
        update();
      }
    });
    update();
  }
}

initRankingSearch();

// ---------- FAQ search ----------
function initFaqSearch(): void {
  const input = document.getElementById("faq-search") as HTMLInputElement | null;
  const status = document.getElementById("faq-status");
  const empty = document.getElementById("faq-empty");
  const emptyQuery = document.getElementById("faq-empty-query");
  if (!input) return;
  const items = Array.from(document.querySelectorAll<HTMLElement>("[data-faq-item]"));
  const groups = Array.from(document.querySelectorAll<HTMLElement>("[data-faq-group]"));
  if (!items.length) return;
  const total = items.length;
  const texts = items.map((item) => {
    const groupTitle = item.closest("[data-faq-group]")?.querySelector(".fp-group__title")?.textContent ?? "";
    return normaliseText(`${groupTitle} ${item.textContent ?? ""}`);
  });
  const update = (): void => {
    const raw = input.value.trim();
    const query = normaliseText(raw);
    let shown = 0;
    items.forEach((item, index) => {
      const match = !query || texts[index].includes(query);
      item.hidden = !match;
      if (match) shown += 1;
    });
    groups.forEach((group) => {
      const visible = Array.from(group.querySelectorAll<HTMLElement>("[data-faq-item]")).some((item) => !item.hidden);
      group.hidden = !visible;
    });
    if (status) status.textContent = query ? `${shown} of ${total} answers` : `${total} answers`;
    if (empty) empty.hidden = shown > 0;
    if (emptyQuery) emptyQuery.textContent = raw;
  };
  input.addEventListener("input", update);
  input.addEventListener("search", update);
  input.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && input.value) {
      input.value = "";
      update();
    }
  });
  update();
}

initFaqSearch();

// ---------- Reviews filters ----------
function initReviewFilters(): void {
  const cards = Array.from(document.querySelectorAll<HTMLElement>("[data-review-rating]"));
  if (!cards.length) return;
  const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>("[data-review-rating-filter]"));
  const yearSelect = document.getElementById("review-year") as HTMLSelectElement | null;
  const status = document.getElementById("review-count");
  const empty = document.getElementById("review-empty");
  const total = cards.length;
  let rating = "All";
  const update = (): void => {
    const year = yearSelect?.value ?? "All";
    let shown = 0;
    for (const card of cards) {
      const matchRating = rating === "All" || card.dataset.reviewRating === rating;
      const matchYear = year === "All" || card.dataset.reviewYear === year;
      const match = matchRating && matchYear;
      card.hidden = !match;
      if (match) shown += 1;
    }
    for (const button of buttons) button.classList.toggle("is-active", button.dataset.reviewRatingFilter === rating);
    if (status) status.textContent = rating === "All" && year === "All" ? `${total} reviews` : `${shown} of ${total} reviews`;
    if (empty) empty.hidden = shown > 0;
  };
  for (const button of buttons) {
    button.addEventListener("click", () => {
      rating = button.dataset.reviewRatingFilter ?? "All";
      update();
    });
  }
  yearSelect?.addEventListener("change", update);
  update();
}

initReviewFilters();
