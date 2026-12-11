/**
 * Shared submit handler for the job-application forms. Posts JSON to a
 * same-origin Vercel serverless function under /api — no separate backend
 * deploy required, unlike the waitlist/subscribe feature.
 */
import { track } from "./telemetry";

interface SubmitOptions {
  endpoint: string;
  buildPayload: (form: HTMLFormElement) => Record<string, unknown> | null;
  invalidMessage: string;
  successMessage: string;
}

export function initFormSubmit(form: HTMLFormElement, opts: SubmitOptions): void {
  const formName = opts.endpoint.replace(/^\/api\//, "").replace(/[^a-z0-9-]/gi, "") || "form";
  let started = false;
  const status = form.querySelector<HTMLElement>("[data-form-status]");
  const button = form.querySelector<HTMLButtonElement>("button[type='submit']");
  const honeypot = form.querySelector<HTMLInputElement>("input[name='website']");

  // Drop-off is measured from first interaction, not from page load.
  form.addEventListener("focusin", () => {
    if (started) return;
    started = true;
    track("form_start", { form: formName });
  });

  const setStatus = (message: string, state: "idle" | "error" | "success") => {
    if (!status) return;
    status.textContent = message;
    status.dataset.state = state;
  };

  form.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (honeypot?.value) {
      // Hidden field — real visitors never fill this in. Pretend success
      // and skip the network call entirely rather than tipping off a bot.
      setStatus(opts.successMessage, "success");
      form.reset();
      return;
    }

    const payload = opts.buildPayload(form);
    if (!payload) {
      setStatus(opts.invalidMessage, "error");
      return;
    }

    button?.setAttribute("disabled", "true");
    button?.classList.add("is-loading");
    button?.setAttribute("aria-busy", "true");
    track("form_submit", { form: formName });
    setStatus("sending…", "idle");

    try {
      const response = await fetch(opts.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        track("form_error", { form: formName, status: response.status });
        setStatus(
          typeof data?.error === "string" ? data.error : "couldn't reach the server — try again shortly.",
          "error",
        );
        return;
      }

      track("form_success", { form: formName });
      setStatus(opts.successMessage, "success");
      form.reset();
    } catch {
      track("form_error", { form: formName, status: 0 });
      setStatus("couldn't reach the server — try again shortly.", "error");
    } finally {
      button?.removeAttribute("disabled");
      button?.classList.remove("is-loading");
      button?.removeAttribute("aria-busy");
    }
  });
}
