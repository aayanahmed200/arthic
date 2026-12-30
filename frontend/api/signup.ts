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
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

type SignupBody = {
  name?: unknown;
  email?: unknown;
  password?: unknown;
};

type SupabaseError = {
  error_code?: string;
  code?: number | string;
  msg?: string;
  message?: string;
};

function getEnv(): Record<string, string | undefined> {
  const runtime = globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } };
  return runtime.process?.env ?? {};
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

  if (!secret) {
    res.status(500).json({ error: "Sign-up is not configured right now. Please try again later." });
    return;
  }

  try {
    const upstream = await fetch(`${url}/auth/v1/admin/users`, {
      method: "POST",
      headers: {
        apikey: secret,
        Authorization: `Bearer ${secret}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
        email_confirm: true,
        user_metadata: { full_name: name },
      }),
    });

    if (!upstream.ok) {
      const data = (await upstream.json().catch(() => ({}))) as SupabaseError;
      const detail = `${data.error_code ?? ""} ${data.msg ?? ""} ${data.message ?? ""} ${data.code ?? ""}`.toLowerCase();

      if (detail.includes("already") || detail.includes("exists") || upstream.status === 422) {
        res.status(409).json({ error: "An account with this email already exists. Log in instead." });
        return;
      }
      if (detail.includes("password") || detail.includes("weak")) {
        res.status(400).json({ error: "Use a stronger password with at least 8 characters." });
        return;
      }

      res.status(502).json({ error: "We could not create your account. Please try again." });
      return;
    }

    const created = (await upstream.json()) as { id?: string; email?: string };
    await bumpStat(url, secret, "students");
    res.status(200).json({ ok: true, user: { id: created.id ?? "", email: created.email ?? email } });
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
