type ApiRequest = {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  headers?: Record<string, string | string[] | undefined>;
};

type ApiResponse = {
  status: (code: number) => ApiResponse;
  setHeader: (name: string, value: string | string[]) => void;
  json: (body: unknown) => void;
  end: () => void;
};

const FALLBACK_URL = "https://fjnuglngdygwxriifqjo.supabase.co";
const DEFAULT_CLIENT_ID = "526342551400-t3htc3d5b1fohid81gb19vrleua9vinf.apps.googleusercontent.com";
const STATE_COOKIE = "arthic_google_state";
const TOKEN_COOKIE = "arthic_google";
const ERROR_COOKIE = "arthic_google_error";

type GoogleTokenResponse = {
  id_token?: string;
  error?: string;
  error_description?: string;
};

type GoogleClaims = {
  aud?: string;
  email?: string;
  email_verified?: boolean | string;
  name?: string;
  picture?: string;
};

type AdminUser = {
  id?: string;
  email?: string;
};

function getEnv(): Record<string, string | undefined> {
  const runtime = globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } };
  return runtime.process?.env ?? {};
}

function first(value: string | string[] | undefined): string {
  return Array.isArray(value) ? (value[0] ?? "") : (value ?? "");
}

function header(req: ApiRequest, name: string): string {
  const value = req.headers?.[name] ?? req.headers?.[name.toLowerCase()];
  return first(value);
}

function parseCookies(req: ApiRequest): Record<string, string> {
  const raw = header(req, "cookie");
  const out: Record<string, string> = {};
  for (const part of raw.split(";")) {
    const index = part.indexOf("=");
    if (index < 0) continue;
    const key = part.slice(0, index).trim();
    const value = part.slice(index + 1).trim();
    if (key) out[key] = decodeURIComponent(value);
  }
  return out;
}

function randomState(): string {
  const bytes = new Uint8Array(24);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function decodeJwtPayload(token: string): GoogleClaims | null {
  try {
    const part = token.split(".")[1];
    if (!part) return null;
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
    const json = atob(padded);
    return JSON.parse(json) as GoogleClaims;
  } catch {
    return null;
  }
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  res.setHeader("Cache-Control", "no-store");

  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  const env = getEnv();
  const clientId = env.GOOGLE_CLIENT_ID || DEFAULT_CLIENT_ID;
  const clientSecret = env.GOOGLE_CLIENT_SECRET || "";
  const supabaseUrl = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || FALLBACK_URL).replace(/\/$/, "");
  const supabaseSecret = env.ARTHIC_SUPABASE_SECRET || env.SUPABASE_SECRET_KEY || "";
  const host = header(req, "x-forwarded-host") || header(req, "host") || "www.arthic.tech";
  const local = host.startsWith("localhost") || host.startsWith("127.");
  const proto = header(req, "x-forwarded-proto") || (local ? "http" : "https");
  const origin = `${proto}://${host}`;
  const redirectUri = `${origin}/api/google`;
  const secure = proto === "https" ? "; Secure" : "";
  const query = req.query ?? {};
  const code = first(query.code);
  const state = first(query.state);
  const oauthError = first(query.error);

  const fail = (): void => {
    res.setHeader("Set-Cookie", [
      `${STATE_COOKIE}=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax${secure}`,
      `${ERROR_COOKIE}=1; Max-Age=120; Path=/; SameSite=Lax${secure}`,
    ]);
    res.status(302);
    res.setHeader("Location", `${origin}/#/login`);
    res.end();
  };

  const start = (): void => {
    if (!clientSecret) {
      fail();
      return;
    }
    const nextState = randomState();
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state: nextState,
      prompt: "select_account",
    });
    res.setHeader(
      "Set-Cookie",
      `${STATE_COOKIE}=${nextState}; Max-Age=600; Path=/; HttpOnly; SameSite=Lax${secure}`,
    );
    res.status(302);
    res.setHeader("Location", `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
    res.end();
  };

  if (!code && !oauthError) {
    start();
    return;
  }

  const cookies = parseCookies(req);
  if (oauthError || !code || !state || !cookies[STATE_COOKIE] || cookies[STATE_COOKIE] !== state) {
    fail();
    return;
  }
  if (!clientSecret || !supabaseSecret) {
    fail();
    return;
  }

  try {
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }).toString(),
    });
    const tokenData = (await tokenResponse.json().catch(() => ({}))) as GoogleTokenResponse;
    if (!tokenResponse.ok || !tokenData.id_token) {
      fail();
      return;
    }

    const claims = decodeJwtPayload(tokenData.id_token);
    const email = claims?.email?.trim().toLowerCase() ?? "";
    const verified = claims?.email_verified === true || claims?.email_verified === "true";
    if (!claims || claims.aud !== clientId || !email || !verified) {
      fail();
      return;
    }
    const name = (claims.name ?? "").trim() || email.split("@")[0];

    const adminHeaders: Record<string, string> = {
      apikey: supabaseSecret,
      Authorization: `Bearer ${supabaseSecret}`,
      "Content-Type": "application/json",
    };

    const createResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({
        email,
        email_confirm: true,
        user_metadata: { full_name: name, avatar_url: claims.picture ?? "", provider: "google" },
      }),
    });

    let userId = "";
    if (createResponse.ok) {
      const created = (await createResponse.json().catch(() => ({}))) as AdminUser;
      userId = created.id ?? "";
    } else {
      const listResponse = await fetch(`${supabaseUrl}/auth/v1/admin/users?page=1&per_page=1000`, {
        headers: adminHeaders,
      });
      if (listResponse.ok) {
        const listed = (await listResponse.json().catch(() => ({}))) as { users?: AdminUser[] };
        const found = (listed.users ?? []).find((user) => (user.email ?? "").toLowerCase() === email);
        userId = found?.id ?? "";
      }
    }
    if (!userId) {
      fail();
      return;
    }

    const linkResponse = await fetch(`${supabaseUrl}/auth/v1/admin/generate_link`, {
      method: "POST",
      headers: adminHeaders,
      body: JSON.stringify({ type: "magiclink", email }),
    });
    const linkData = (await linkResponse.json().catch(() => ({}))) as {
      hashed_token?: string;
      properties?: { hashed_token?: string };
    };
    const tokenHash = linkData.hashed_token ?? linkData.properties?.hashed_token ?? "";
    if (!linkResponse.ok || !tokenHash) {
      fail();
      return;
    }

    res.setHeader("Set-Cookie", [
      `${STATE_COOKIE}=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax${secure}`,
      `${TOKEN_COOKIE}=${encodeURIComponent(tokenHash)}; Max-Age=120; Path=/; SameSite=Lax${secure}`,
    ]);
    res.status(302);
    res.setHeader("Location", `${origin}/#/login`);
    res.end();
  } catch {
    fail();
  }
}
