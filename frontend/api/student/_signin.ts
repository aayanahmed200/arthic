import { supabaseBaseUrl, supabasePublishableKey } from "./_supabase-auth.js";

/**
 * Email sign-in. A student types an address and we ask the identity provider to
 * email a one-time link. There is no password to store, and a link only works
 * for the address it was sent to.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL = 254;
// A host is a name, dots and an optional port. Nothing else gets a link.
const HOST_RE = /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::\d{1,5})?$/i;

export type EmailCheck =
  | { ok: true; email: string }
  | { ok: false; error: string };

/** One place decides what a usable sign-in address looks like. */
export function checkSigninEmail(value: unknown): EmailCheck {
  if (typeof value !== "string") return { ok: false, error: "Enter your email address." };
  const email = value.trim().toLowerCase();
  if (!email) return { ok: false, error: "Enter your email address." };
  if (email.length > MAX_EMAIL) {
    return { ok: false, error: "That email address is too long." };
  }
  if (!EMAIL_RE.test(email)) {
    return { ok: false, error: "Enter an email address like name@example.com." };
  }
  return { ok: true, email };
}

/**
 * Where the emailed link sends the student back to. The host comes from the
 * request, so the same code works on a preview deployment, and anything that is
 * not a plain host name is refused rather than passed on to the provider.
 */
export function signinRedirect(host: string | undefined): string | null {
  const clean = (host ?? "").trim();
  if (!clean || !HOST_RE.test(clean)) return null;
  const name = clean.split(":")[0];
  const local = name === "localhost" || name === "127.0.0.1";
  return (local ? "http://" : "https://") + clean + "/signin.html";
}

export type SigninSendResult =
  | { ok: true }
  | { ok: false; status: number; code: string; error: string };

export async function sendSignInLink(email: string, redirectTo: string): Promise<SigninSendResult> {
  const baseUrl = supabaseBaseUrl();
  const publishableKey = supabasePublishableKey();

  if (!baseUrl || !publishableKey) {
    return {
      ok: false,
      status: 503,
      code: "not-configured",
      error: "Email sign-in is not set up yet.",
    };
  }

  try {
    const response = await fetch(new URL("/auth/v1/otp", baseUrl), {
      method: "POST",
      headers: {
        apikey: publishableKey,
        Authorization: "Bearer " + publishableKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      // The link brings the student back here, and the provider makes the
      // account if this is a first visit.
      body: JSON.stringify({ email, create_user: true, redirect_to: redirectTo }),
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });

    if (response.status === 429) {
      return {
        ok: false,
        status: 429,
        code: "too-many",
        error: "Too many sign-in emails were requested. Wait a few minutes and try again.",
      };
    }
    if (!response.ok) {
      return {
        ok: false,
        status: 502,
        code: "provider-unavailable",
        error: "The sign-in email could not be sent right now. Try again shortly.",
      };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      status: 502,
      code: "provider-unavailable",
      error: "The sign-in email could not be sent right now. Try again shortly.",
    };
  }
}
