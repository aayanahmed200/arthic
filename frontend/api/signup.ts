import { bumpStat } from "./_stats.js";

type ApiRequest = {
  method?: string;
  body?: unknown;
};

type ApiResponse = {
  status: (code: number) => ApiResponse;
  setHeader: (name: string, value: string) => void;
  json: (body: unknown) => void;
};

const FALLBACK_URL = "https://fjnuglngdygwxriifqjo.supabase.co";
const FALLBACK_PUBLISHABLE_KEY = "sb_publishable_kl61zweQkypLa-NaC0e4Wg_4aTBK3_8";
const SITE_URL = "https://www.arthic.tech";
const RESEND_API_URL = "https://api.resend.com/emails";
const REPLY_TO = "hello@arthic.tech";
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type SignupBody = {
  name?: unknown;
  email?: unknown;
  password?: unknown;
};

type SupabaseSignupUser = {
  id?: string;
  email?: string;
  identities?: unknown[];
  error_code?: string;
  code?: number | string;
  msg?: string;
  message?: string;
};

type SignupResult = {
  ok: boolean;
  status: number;
  error?: string;
  detail?: string;
  userId?: string;
};

function getEnv(): Record<string, string | undefined> {
  const runtime = globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } };
  return runtime.process?.env ?? {};
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => {
    const map: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return map[char] ?? char;
  });
}

function welcomeEmail(name: string, link: string): { subject: string; html: string; text: string } {
  const safeName = escapeHtml(name);
  const safeLink = escapeHtml(link);
  const subject = "Welcome to Arthic — confirm your email";
  const html = `<!doctype html>
<html lang="en">
  <body style="margin:0;padding:0;background-color:#fbfaf8;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#fbfaf8;padding:28px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#ffffff;border:1px solid #e9e5de;border-radius:18px;font-family:Arial,Helvetica,sans-serif;">
            <tr>
              <td style="padding:30px 32px 0;">
                <span style="display:inline-block;padding:7px 12px;border-radius:999px;background-color:#fbf0ea;color:#b23c1d;font-size:12px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;">Arthic</span>
                <h1 style="margin:18px 0 10px;font-size:26px;line-height:1.25;color:#16171b;font-weight:700;">Welcome to Arthic.</h1>
                <p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:#535760;">Hi ${safeName}, your free college planning workspace is almost ready. Confirm your email address to activate your account.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:2px 32px 8px;">
                <a href="${safeLink}" style="display:inline-block;padding:14px 24px;border-radius:12px;background-color:#b23c1d;color:#ffffff;text-decoration:none;font-size:15px;font-weight:700;">Confirm my email</a>
              </td>
            </tr>
            <tr>
              <td style="padding:14px 32px 0;">
                <p style="margin:0 0 8px;font-size:13px;line-height:1.6;color:#686c75;">If the button does not work, copy and paste this link into your browser:</p>
                <p style="margin:0 0 20px;font-size:12px;line-height:1.6;word-break:break-all;"><a href="${safeLink}" style="color:#b23c1d;">${safeLink}</a></p>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 24px;">
                <div style="padding:18px 20px;border-radius:14px;background-color:#f4f1ec;">
                  <p style="margin:0 0 8px;font-size:13px;font-weight:700;color:#16171b;">While you are here, you can:</p>
                  <p style="margin:0;font-size:13px;line-height:1.8;color:#535760;">Run your Guide Score &middot; Build a balanced shortlist &middot; Track applications and deadlines &middot; Plan yearly costs &middot; Check your essay with Final Read</p>
                </div>
              </td>
            </tr>
            <tr>
              <td style="padding:0 32px 26px;">
                <p style="margin:0;font-size:12px;line-height:1.65;color:#686c75;">This link expires in 1 hour. If you did not create an Arthic account, you can safely ignore this email.</p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px;background-color:#fbfaf8;border-top:1px solid #e9e5de;">
                <p style="margin:0;font-size:12px;line-height:1.65;color:#686c75;">Arthic &middot; Free college planning workspace<br><a href="mailto:hello@arthic.tech" style="color:#b23c1d;text-decoration:none;">hello@arthic.tech</a> &middot; <a href="https://www.arthic.tech/" style="color:#b23c1d;text-decoration:none;">arthic.tech</a></p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;
  const text = [
    `Welcome to Arthic, ${name}.`,
    "",
    "Your free college planning workspace is almost ready. Confirm your email address to activate your account:",
    link,
    "",
    "While you are here, you can: run your Guide Score, build a balanced shortlist, track applications and deadlines, plan yearly costs, and check your essay with Final Read.",
    "",
    "This link expires in 1 hour. If you did not create an Arthic account, you can ignore this email.",
    "",
    "Arthic · hello@arthic.tech · https://www.arthic.tech/",
  ].join("\n");
  return { subject, html, text };
}

function classifyFailure(status: number, detail: string): { status: number; error: string } {
  if (detail.includes("already") || detail.includes("exists") || detail.includes("registered") || status === 422 || status === 409) {
    return { status: 409, error: "An account with this email already exists. Log in instead." };
  }
  if (detail.includes("password") || detail.includes("weak")) {
    return { status: 400, error: "Use a stronger password with at least 8 characters." };
  }
  if (status === 429 || detail.includes("rate limit") || detail.includes("too many")) {
    return { status: 429, error: "Too many sign-up emails were requested. Wait a few minutes and try again." };
  }
  return { status: 502, error: "We could not create your account. Please try again." };
}

function failureDetail(data: SupabaseSignupUser): string {
  return `${data.error_code ?? ""} ${data.msg ?? ""} ${data.message ?? ""} ${data.code ?? ""}`.toLowerCase();
}

async function sendWithResend(
  env: Record<string, string | undefined>,
  url: string,
  name: string,
  email: string,
  password: string,
  redirectTo: string,
): Promise<SignupResult> {
  const apiKey = env.RESEND_API_KEY?.trim() ?? "";
  const secret = (env.SUPABASE_SECRET_KEY || env.ARTHIC_SUPABASE_SECRET || "").trim();
  const from = env.SIGNIN_EMAIL_FROM?.trim() ?? "";
  const publishable = env.SUPABASE_PUBLISHABLE_KEY || env.VITE_SUPABASE_PUBLISHABLE_KEY || FALLBACK_PUBLISHABLE_KEY;
  if (!apiKey || !secret || !from) return { ok: false, status: 0 };

  const headers: Record<string, string> = { "Content-Type": "application/json", Accept: "application/json" };
  if (secret.startsWith("sb_secret_")) headers.apikey = secret;
  else {
    headers.apikey = publishable;
    headers.Authorization = `Bearer ${secret}`;
  }

  const linkRes = await fetch(`${url}/auth/v1/admin/generate_link`, {
    method: "POST",
    headers,
    body: JSON.stringify({ type: "signup", email, password, data: { full_name: name }, redirect_to: redirectTo }),
  });
  const linkData = (await linkRes.json().catch(() => ({}))) as {
    action_link?: string;
    hashed_token?: string;
    id?: string;
    user?: { id?: string };
    error_code?: string;
    msg?: string;
    message?: string;
    code?: string | number;
  };
  if (!linkRes.ok) {
    const failure = classifyFailure(linkRes.status, failureDetail(linkData));
    return { ok: false, status: failure.status, error: failure.error };
  }

  const userId = typeof linkData.id === "string" ? linkData.id : linkData.user?.id;
  const rollback = async (): Promise<void> => {
    if (!userId) return;
    try {
      await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(userId)}`, { method: "DELETE", headers });
    } catch {
      // Best effort cleanup so a failed email does not leave a stuck account.
    }
  };

  let link = typeof linkData.action_link === "string" ? linkData.action_link.trim() : "";
  if (!link && typeof linkData.hashed_token === "string" && linkData.hashed_token.trim()) {
    const verifyUrl = new URL("/auth/v1/verify", url);
    verifyUrl.searchParams.set("token", linkData.hashed_token.trim());
    verifyUrl.searchParams.set("type", "signup");
    verifyUrl.searchParams.set("redirect_to", redirectTo);
    link = verifyUrl.toString();
  }
  if (!link) {
    await rollback();
    return { ok: false, status: 502, error: "We could not create your account. Please try again." };
  }

  const message = welcomeEmail(name, link);
  const mailRes = await fetch(RESEND_API_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify({
      from,
      to: [email],
      reply_to: REPLY_TO,
      subject: message.subject,
      html: message.html,
      text: message.text,
      tags: [{ name: "type", value: "signup" }],
    }),
  });
  if (!mailRes.ok) {
    const raw = await mailRes.text().catch(() => "");
    let reason = "";
    try {
      const parsed = JSON.parse(raw) as { message?: string; error?: string; name?: string };
      reason = parsed.message || parsed.error || parsed.name || "";
    } catch {
      reason = raw;
    }
    console.error("resend send failed", mailRes.status, reason.slice(0, 240));
    await rollback();
    return { ok: false, status: 502, error: "We could not send the verification email. Please try again.", detail: `resend ${mailRes.status}: ${reason.slice(0, 240)}` };
  }

  return { ok: true, status: 200, userId };
}

async function sendWithSupabase(
  url: string,
  publishableKey: string,
  name: string,
  email: string,
  password: string,
  redirectTo: string,
): Promise<SignupResult> {
  const upstream = await fetch(`${url}/auth/v1/signup?redirect_to=${encodeURIComponent(redirectTo)}`, {
    method: "POST",
    headers: {
      apikey: publishableKey,
      Authorization: `Bearer ${publishableKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({ email, password, data: { full_name: name } }),
  });

  const data = (await upstream.json().catch(() => ({}))) as SupabaseSignupUser;
  if (!upstream.ok) {
    const failure = classifyFailure(upstream.status, failureDetail(data));
    return { ok: false, status: failure.status, error: failure.error };
  }
  if (Array.isArray(data.identities) && data.identities.length === 0) {
    return { ok: false, status: 409, error: "An account with this email already exists. Log in instead." };
  }
  return { ok: true, status: 200, userId: typeof data.id === "string" ? data.id : "" };
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  const body = (typeof req.body === "string" ? safeParse(req.body) : req.body) as SignupBody | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body?.password === "string" ? body.password : "";

  if (name.length < 2 || name.length > 80) {
    res.status(400).json({ error: "Enter your full name." });
    return;
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 254) {
    res.status(400).json({ error: "Enter a valid email address." });
    return;
  }
  if (password.length < 8 || password.length > 72) {
    res.status(400).json({ error: "Use 8 to 72 characters for your password." });
    return;
  }

  const env = getEnv();
  const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || FALLBACK_URL).replace(/\/$/, "");
  const secret = env.ARTHIC_SUPABASE_SECRET || env.SUPABASE_SECRET_KEY || "";
  const publishableKey =
    env.VITE_SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_PUBLISHABLE_KEY || FALLBACK_PUBLISHABLE_KEY;

  if (!secret) {
    res.status(500).json({ error: "Sign-up is not configured right now. Please try again later." });
    return;
  }

  const redirectTo = `${(env.ARTHIC_SITE_URL || SITE_URL).replace(/\/$/, "")}/?verified=1`;

  try {
    // Use the branded Resend email when configured. Otherwise Supabase Auth
    // sends its confirmation email (still required before login works).
    let result = await sendWithResend(env, url, name, email, password, redirectTo);
    if (result.status === 0) {
      result = await sendWithSupabase(url, publishableKey, name, email, password, redirectTo);
    }
    if (!result.ok) {
      res.status(result.status).json({ error: result.error, ...(result.detail ? { detail: result.detail } : {}) });
      return;
    }

    await bumpStat(url, secret, "students");
    res.status(200).json({
      ok: true,
      needsVerification: true,
      user: { id: result.userId ?? "", email },
    });
  } catch {
    res.status(502).json({ error: "We could not create your account. Please try again." });
  }
}

function safeParse(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}
