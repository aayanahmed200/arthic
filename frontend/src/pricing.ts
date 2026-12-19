import { initCommon } from "./lib/common-init";

initCommon();

import "./styles/simple.css";

/**
 * The pay button stays hidden until the server gives a valid https payment
 * link. Without a link the page keeps the honest "not open yet" note.
 */
type StatusPayload = { plan?: { pricePkr?: unknown; paymentLink?: unknown } };

const payButton = document.querySelector<HTMLAnchorElement>("[data-plan-pay]");
const payNote = document.querySelector<HTMLElement>("[data-plan-pay-note]");

if (payButton) {
  void (async () => {
    try {
      const response = await fetch("/api/student/status", {
        headers: { Accept: "application/json" },
        credentials: "same-origin",
      });
      if (!response.ok) return;
      const payload = await response.json() as StatusPayload;
      const link = typeof payload.plan?.paymentLink === "string" ? payload.plan.paymentLink : "";
      if (!link) return;
      const price = typeof payload.plan?.pricePkr === "number" ? payload.plan.pricePkr : 999;
      payButton.href = link;
      payButton.target = "_blank";
      payButton.rel = "noopener noreferrer";
      payButton.textContent = "Pay Rs. " + price + " by card ↗";
      payButton.hidden = false;
      if (payNote) {
        payNote.textContent = "Use the same email as your Arthic sign-in. We turn on your account by hand after payment.";
      }
    } catch {
      // Keep the default note when the status check fails.
    }
  })();
}
