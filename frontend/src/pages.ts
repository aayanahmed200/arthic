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
