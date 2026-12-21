/**
 * Footer motion: plays the footer brand animation the first time the footer
 * scrolls into view. Without JavaScript, or with reduced motion, the footer
 * stays fully visible and still.
 */
export function initFooterMotion(): void {
  const footers = Array.from(document.querySelectorAll<HTMLElement>(".site-footer"));
  if (!footers.length) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (reduceMotion || typeof IntersectionObserver === "undefined") return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-inview");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.2 });

  footers.forEach((footer) => observer.observe(footer));
}
