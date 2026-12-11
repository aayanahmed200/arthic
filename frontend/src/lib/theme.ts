const DARK_META = "#08080a";

/** Arthic uses one dark palette across every route. */
export function initTheme(): void {
  document.documentElement.setAttribute("data-theme", "dark");
  const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
  if (meta) meta.content = DARK_META;
}
