const PAPER_META = "#f7f6f2";

/** Arthic uses one plain paper palette across every route. */
export function initTheme(): void {
  document.documentElement.setAttribute("data-theme", "light");
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = PAPER_META;
}
