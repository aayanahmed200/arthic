/**
 * Soft page loading: a short fade in when a page opens, and a short fade out
 * before an internal link opens the next page. In-page anchors, new-tab
 * links, external sites and reduced-motion readers keep normal browser
 * behaviour.
 */
export function initPageTransitions(): void {
  document.documentElement.classList.add("has-page-motion");
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

  document.addEventListener("click", (event) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    const target = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>("a[href]") : null;
    if (!target || target.target || target.hasAttribute("download")) return;

    const url = new URL(target.href, window.location.href);
    if (url.origin !== window.location.origin) return;
    if (url.pathname === window.location.pathname && url.search === window.location.search) return;

    event.preventDefault();
    document.body.classList.add("is-leaving");
    window.setTimeout(() => {
      window.location.href = url.href;
    }, 170);
  });

  window.addEventListener("pageshow", () => {
    document.body.classList.remove("is-leaving");
  });
}
