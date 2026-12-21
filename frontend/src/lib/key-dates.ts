/**
 * Key exam dates: fills in the days left for dates written in the page HTML
 * with a [data-countdown-to] attribute. Pages without a countdown keep their
 * plain date text.
 */
export function initKeyDates(): void {
  const nodes = document.querySelectorAll<HTMLElement>("[data-countdown-to]");
  if (!nodes.length) return;

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  nodes.forEach((node) => {
    const iso = node.dataset.countdownTo;
    if (!iso) return;
    const target = new Date(iso + "T00:00:00");
    if (Number.isNaN(target.getTime())) return;

    const days = Math.round((target.getTime() - todayStart) / 86400000);
    if (days > 1) node.textContent = days + " days to go";
    else if (days === 1) node.textContent = "Tomorrow";
    else if (days === 0) node.textContent = "Today";
    else node.textContent = "Date passed. Check for a new date.";
  });
}
