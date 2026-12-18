import { supabaseBaseUrl, supabasePublishableKey } from "./_supabase-auth.js";

/**
 * Email sign-in. A student types an address and we send a one-time link.
 * There is no password to store, and a link only works for the address it was
 * sent to.
 *
 * When Resend and a Supabase server key are configured, the server asks
 * Supabase Auth for the link and delivers the email through Resend. This
 * avoids the Supabase default mailer limits. Until all settings are present,
 * the old Supabase mailer stays in use so sign-in keeps working.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL = 254;
// A host is a name, dots and an optional port. Nothing else gets a link.
const HOST_RE = /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?(?::\d{1,5})?$/i;
const RESEND_API_URL = "https://api.resend.com/emails";
const SIGNIN_EMAIL_REPLY_TO = "hello@arthic.tech";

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

type ResendConfig = {
  apiKey: string;
  secretKey: string;
  from: string;
};

function resendConfig(): ResendConfig | null {
  const apiKey = process.env.RESEND_API_KEY?.trim() ?? "";
  const secretKey = process.env.SUPABASE_SECRET_KEY?.trim() ?? "";
  const from = process.env.SIGNIN_EMAIL_FROM?.trim() ?? "";
  if (!apiKey || !secretKey || !from) return null;
  return { apiKey, secretKey, from };
}

/** Which mail path is active. Useful for setup checks and tests. */
export function signinEmailSender(): "resend" | "supabase-default" | "none" {
  if (!supabaseBaseUrl()) return "none";
  if (resendConfig()) return "resend";
  return supabasePublishableKey() ? "supabase-default" : "none";
}

export type SigninEmailStatus = {
  activeSender: "resend" | "supabase-default" | "none";
  resend: {
    allPresent: boolean;
    settingsPresent: {
      RESEND_API_KEY: boolean;
      SUPABASE_SECRET_KEY: boolean;
      SIGNIN_EMAIL_FROM: boolean;
    };
  };
};

/** Safe admin view: sender name and presence flags, never setting values. */
export function signinEmailStatus(): SigninEmailStatus {
  const apiKey = Boolean(process.env.RESEND_API_KEY?.trim());
  const secretKey = Boolean(process.env.SUPABASE_SECRET_KEY?.trim());
  const from = Boolean(process.env.SIGNIN_EMAIL_FROM?.trim());
  return {
    activeSender: signinEmailSender(),
    resend: {
      allPresent: apiKey && secretKey && from,
      settingsPresent: {
        RESEND_API_KEY: apiKey,
        SUPABASE_SECRET_KEY: secretKey,
        SIGNIN_EMAIL_FROM: from,
      },
    },
  };
}

const notConfigured: SigninSendResult = {
  ok: false,
  status: 503,
  code: "not-configured",
  error: "Email sign-in is not set up yet.",
};

const providerUnavailable: SigninSendResult = {
  ok: false,
  status: 502,
  code: "provider-unavailable",
  error: "The sign-in email could not be sent right now. Try again shortly.",
};

const tooMany: SigninSendResult = {
  ok: false,
  status: 429,
  code: "too-many",
  error: "Too many sign-in emails were requested. Wait a few minutes and try again.",
};

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return map[char] ?? char;
  });
}

function signInEmail(link: string): { subject: string; html: string; text: string } {
  const safeLink = escapeHtml(link);
  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:24px;background:#f7f6f2;color:#17191c;font-family:Arial,Helvetica,sans-serif;">
    <div style="max-width:520px;margin:0 auto;padding:28px;background:#ffffff;border:2px solid #17191c;border-radius:12px;">
      <p style="margin:0 0 12px;font-size:14px;font-weight:700;letter-spacing:0.04em;">ARTHIC</p>
      <h1 style="margin:0 0 12px;font-size:26px;line-height:1.25;">Sign in to Arthic</h1>
      <p style="margin:0 0 20px;font-size:16px;line-height:1.55;">Use this link to sign in and sync your practice progress across your devices.</p>
      <p style="margin:0 0 20px;">
        <a href="${safeLink}" style="display:inline-block;padding:12px 20px;background:#17191c;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:700;">Sign in</a>
      </p>
      <p style="margin:0 0 12px;font-size:14px;line-height:1.55;">If the button does not work, copy this address into your browser:</p>
      <p style="margin:0 0 20px;font-size:13px;line-height:1.55;word-break:break-all;"><a href="${safeLink}" style="color:#17191c;">${safeLink}</a></p>
      <p style="margin:0;font-size:13px;line-height:1.55;color:#4b4f54;">This link works once and expires shortly. If you did not ask for this email, ignore it.</p>
    </div>
  </body>
</html>`;
  const text = [
    "Sign in to Arthic",
    "",
    "Use this link to sign in and sync your practice progress across your devices:",
    link,
    "",
    "This link works once and expires shortly. If you did not ask for this email, ignore it.",
    "",
  ].join("\n");
  return { subject: "Sign in to Arthic", html, text };
}

/**
 * Secret keys (`sb_secret_...`) are opaque API keys and go only in `apikey`.
 * Legacy service_role keys are JWTs and also need the Authorization header.
 */
function supabaseAdminHeaders(secretKey: string, publishableKey: string): Record<string, string> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (secretKey.startsWith("sb_secret_")) {
    headers.apikey = secretKey;
  } else {
    headers.apikey = publishableKey || secretKey;
    headers.Authorization = "Bearer " + secretKey;
  }
  return headers;
}

async function generateSignInLink(
  baseUrl: URL,
  email: string,
  redirectTo: string,
  secretKey: string,
  publishableKey: string,
): Promise<string | null> {
  try {
    const response = await fetch(new URL("/auth/v1/admin/generate_link", baseUrl), {
      method: "POST",
      headers: supabaseAdminHeaders(secretKey, publishableKey),
      body: JSON.stringify({ type: "magiclink", email, redirect_to: redirectTo }),
      cache: "no-store",
      signal: AbortSignal.timeout(6000),
    });
    if (!response.ok) {
      console.error("signin link generation failed", response.status);
      return null;
    }
    const payload = await response.json().catch(() => null) as {
      hashed_token?: unknown;
      action_link?: unknown;
      verification_type?: unknown;
    } | null;
    const hashedToken = typeof payload?.hashed_token === "string" ? payload.hashed_token.trim() : "";
    const actionLink = typeof payload?.action_link === "string" ? payload.action_link.trim() : "";
    const verificationType = payload?.verification_type === "signup" || payload?.verification_type === "magiclink"
      ? payload.verification_type
      : "magiclink";

    // Build the verify URL from the token and our own redirect target. Some
    // Supabase versions drop the path from redirect_to inside action_link, so
    // relying on action_link can land students on the home page instead of
    // /signin.html.
    if (hashedToken) {
      const verifyUrl = new URL("/auth/v1/verify", baseUrl);
      verifyUrl.searchParams.set("token", hashedToken);
      verifyUrl.searchParams.set("type", verificationType);
      verifyUrl.searchParams.set("redirect_to", redirectTo);
      return verifyUrl.toString();
    }
    if (actionLink) {
      try {
        const parsed = new URL(actionLink);
        const local = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
        if (parsed.protocol === "https:" || (local && parsed.protocol === "http:")) return actionLink;
      } catch {
        // fall through to failure
      }
    }
  } catch (error) {
    console.error("signin link generation failed", error instanceof Error ? error.name : "unknown");
  }
  return null;
}

async function sendWithResend(
  config: ResendConfig,
  baseUrl: URL,
  publishableKey: string,
  email: string,
  redirectTo: string,
): Promise<SigninSendResult> {
  const link = await generateSignInLink(baseUrl, email, redirectTo, config.secretKey, publishableKey);
  if (!link) return providerUnavailable;

  const message = signInEmail(link);
  try {
    const response = await fetch(RESEND_API_URL, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + config.apiKey,
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify({
        from: config.from,
        to: [email],
        reply_to: SIGNIN_EMAIL_REPLY_TO,
        subject: message.subject,
        html: message.html,
        text: message.text,
        tags: [{ name: "type", value: "signin" }],
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(8000),
    });
    if (response.status === 429) return tooMany;
    if (!response.ok) {
      const failure = await response.json().catch(() => null) as { name?: unknown } | null;
      console.error(
        "signin email send failed",
        response.status,
        typeof failure?.name === "string" ? failure.name : "unknown",
      );
      return providerUnavailable;
    }
    return { ok: true };
  } catch (error) {
    console.error("signin email send failed", error instanceof Error ? error.name : "unknown");
    return providerUnavailable;
  }
}

export async function sendSignInLink(email: string, redirectTo: string): Promise<SigninSendResult> {
  const baseUrl = supabaseBaseUrl();
  if (!baseUrl) return notConfigured;

  const publishableKey = supabasePublishableKey();
  const resend = resendConfig();
  if (resend) return sendWithResend(resend, baseUrl, publishableKey, email, redirectTo);
  if (!publishableKey) return notConfigured;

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

    if (response.status === 429) return tooMany;
    if (!response.ok) return providerUnavailable;
    return { ok: true };
  } catch {
    return providerUnavailable;
  }
}
