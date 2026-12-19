import { initCommon } from "./lib/common-init";
import { syncProgressNow } from "./lib/progress-sync";
import { clearStudentToken, readStudentToken, takeTokenFromHash } from "./lib/student-session";

initCommon();

/**
 * The email form, the email check and the link that comes back. One of three
 * cards is on screen: the form, the closed notice, or the signed-in view, and
 * the server decides which.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const root = document.querySelector<HTMLElement>("[data-signin]");

if (root) {
  const form = root.querySelector<HTMLFormElement>("[data-signin-form]");
  const emailInput = root.querySelector<HTMLInputElement>("[data-signin-email]");
  const submitButton = root.querySelector<HTMLButtonElement>("[data-signin-submit]");
  const status = root.querySelector<HTMLElement>("[data-signin-status]");
  const closedPanel = root.querySelector<HTMLElement>("[data-signin-closed]");
  const signedInPanel = root.querySelector<HTMLElement>("[data-signin-signedin]");
  const emailLabel = root.querySelector<HTMLElement>("[data-signin-email-label]");
  const planLine = root.querySelector<HTMLElement>("[data-signin-plan]");
  const payLink = root.querySelector<HTMLAnchorElement>("[data-signin-pay]");
  const signOutButton = root.querySelector<HTMLButtonElement>("[data-signin-signout]");

  if (form && emailInput && submitButton && status && closedPanel && signedInPanel) {
    let open = false;
    let busy = false;

    function setStatus(message: string, state: "info" | "ok" | "error" = "info"): void {
      status!.textContent = message;
      status!.dataset.state = state;
    }

    function showSignedIn(email: string): void {
      form!.hidden = true;
      closedPanel!.hidden = true;
      signedInPanel!.hidden = false;
      if (emailLabel) emailLabel.textContent = email;
    }

    type AccessPayload = { active?: unknown; paidUntil?: unknown };
    type PlanPayload = { pricePkr?: unknown; paymentLink?: unknown };

    /** Shows plan status and points the pay button at the payment link when one exists. */
    function showPlan(access: AccessPayload | undefined, plan: PlanPayload | undefined): void {
      if (!planLine || !payLink) return;
      const price = typeof plan?.pricePkr === "number" ? plan.pricePkr : 999;
      const paidUntil = typeof access?.paidUntil === "string" ? access.paidUntil : "";
      const day = (value: string): string => {
        const date = new Date(value);
        return Number.isNaN(date.getTime())
          ? value
          : date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
      };
      if (access?.active === true && paidUntil) {
        planLine.textContent = "Self-paced plan active until " + day(paidUntil) + ".";
      } else if (paidUntil) {
        planLine.textContent = "Your self-paced plan ended on " + day(paidUntil) + ". Pay again to add 30 days.";
      } else {
        planLine.textContent = "No active plan yet. The self-paced plan costs Rs. " + price + " per month.";
      }
      planLine.hidden = false;
      const link = typeof plan?.paymentLink === "string" ? plan.paymentLink : "";
      if (link) {
        payLink.href = link;
        payLink.target = "_blank";
        payLink.rel = "noopener noreferrer";
        payLink.textContent = access?.active === true ? "Add 30 days" : "Pay Rs. " + price + " by card";
      } else {
        payLink.href = "/pricing.html";
        payLink.textContent = "See the self-paced plan";
      }
      payLink.hidden = false;
    }

    /** A stored token is an answer only while the server still accepts it. */
    async function signedInNow(): Promise<boolean> {
      const token = readStudentToken();
      if (!token) return false;
      try {
        const response = await fetch("/api/student/me", {
          headers: { Accept: "application/json", Authorization: "Bearer " + token },
          credentials: "same-origin",
        });
        if (!response.ok) {
          if (response.status === 401 || response.status === 403) clearStudentToken();
          return false;
        }
        const payload = await response.json() as {
          authenticated?: unknown;
          identity?: { email?: unknown };
          access?: AccessPayload;
          plan?: PlanPayload;
        };
        if (payload.authenticated !== true) return false;
        const email = typeof payload.identity?.email === "string" ? payload.identity.email : "your account";
        showSignedIn(email);
        showPlan(payload.access, payload.plan);
        return true;
      } catch {
        return false;
      }
    }

    /** Asks the server once, then shows the form or the closed notice. */
    async function loadAccounts(): Promise<void> {
      try {
        const response = await fetch("/api/student/status", { headers: { Accept: "application/json" } });
        const payload = await response.json() as { accountsOpen?: unknown };
        open = payload.accountsOpen === true;
      } catch {
        open = false;
      }
      form!.hidden = !open;
      closedPanel!.hidden = open;
    }

    async function sendLink(email: string): Promise<void> {
      busy = true;
      submitButton!.disabled = true;
      setStatus("Sending the link…");

      try {
        const response = await fetch("/api/student/signin", {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({ email }),
        });
        const payload = await response.json().catch(() => null) as { code?: unknown; error?: unknown } | null;

        if (response.ok) {
          submitButton!.textContent = "Send another link";
          setStatus("Check your inbox at " + email + ". Open the link on this device to finish signing in.", "ok");
          return;
        }
        if (payload?.code === "closed") {
          // Accounts closed after this page loaded.
          await loadAccounts();
          return;
        }
        setStatus(
          typeof payload?.error === "string" ? payload.error : "The link could not be sent. Try again shortly.",
          "error",
        );
      } catch {
        setStatus("The link could not be sent. Check your connection and try again.", "error");
      } finally {
        busy = false;
        submitButton!.disabled = !open || busy;
      }
    }

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!open || busy) return;

      const email = emailInput.value.trim().toLowerCase();
      if (!EMAIL_RE.test(email)) {
        emailInput.setAttribute("aria-invalid", "true");
        setStatus("Enter an email address like name@example.com.", "error");
        emailInput.focus();
        return;
      }

      emailInput.removeAttribute("aria-invalid");
      void sendLink(email);
    });

    signOutButton?.addEventListener("click", () => {
      clearStudentToken();
      window.location.reload();
    });

    async function start(): Promise<void> {
      const fromLink = takeTokenFromHash();
      if (fromLink === "saved") void syncProgressNow();
      if (fromLink === "failed") {
        setStatus("That sign-in link has been used or has expired. Ask for a new one.", "error");
      }
      if (await signedInNow()) return;
      await loadAccounts();
    }

    void start();
  }
}

import "./styles/simple.css";
