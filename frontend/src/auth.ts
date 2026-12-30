const SUPABASE_URL = (
  (import.meta.env.VITE_SUPABASE_URL as string | undefined) ?? "https://fjnuglngdygwxriifqjo.supabase.co"
).replace(/\/$/, "");
const SUPABASE_KEY =
  (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined) ??
  "sb_publishable_kl61zweQkypLa-NaC0e4Wg_4aTBK3_8";
const SESSION_KEY = "arthic.session.v1";

export interface SessionUser {
  id: string;
  email: string;
  name: string;
}

export interface Session {
  access_token: string;
  refresh_token: string;
  expires_at: number;
  user: SessionUser;
}

export interface CloudRecord {
  profile: unknown;
  shortlist: unknown;
  plan: unknown;
  statuses: unknown;
  prefs: unknown;
  essay: unknown;
  saved_scholarships: unknown;
  applications: unknown;
  costs: unknown;
}

export interface CloudPayload {
  profile: unknown;
  shortlist: unknown;
  plan: unknown;
  statuses: unknown;
  prefs: unknown;
  essay: unknown;
  saved_scholarships: unknown;
  applications: unknown;
  costs: unknown;
}

export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "AuthError";
  }
}

type SupabaseUser = {
  id?: string;
  email?: string;
  user_metadata?: { full_name?: string };
};

type TokenResponse = {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  user?: SupabaseUser;
  error?: string;
  error_description?: string;
  error_code?: string;
  msg?: string;
  message?: string;
  code?: number | string;
};

function readSession(): Session | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<Session>;
    if (
      typeof value.access_token !== "string" ||
      typeof value.refresh_token !== "string" ||
      typeof value.expires_at !== "number" ||
      !value.user ||
      typeof value.user.id !== "string" ||
      typeof value.user.email !== "string"
    ) {
      return null;
    }
    return {
      access_token: value.access_token,
      refresh_token: value.refresh_token,
      expires_at: value.expires_at,
      user: {
        id: value.user.id,
        email: value.user.email,
        name: typeof value.user.name === "string" && value.user.name.trim() ? value.user.name : value.user.email.split("@")[0],
      },
    };
  } catch {
    return null;
  }
}

function writeSession(session: Session): void {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } catch {
    // The session still works for this page view.
  }
}

export function clearSession(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore blocked storage.
  }
}

export function peekSession(): Session | null {
  return readSession();
}

function friendlyError(error: unknown): string {
  const detail = String(error ?? "").toLowerCase();
  if (detail.includes("invalid_credentials") || detail.includes("invalid login")) return "Email or password is incorrect.";
  if (detail.includes("email_not_confirmed")) return "Confirm your email first, then log in.";
  if (detail.includes("rate") || detail.includes("429")) return "Too many attempts. Wait a minute and try again.";
  if (detail.includes("already") || detail.includes("exists")) return "An account with this email already exists. Log in instead.";
  if (detail.includes("password")) return "Use at least 8 characters for your password.";
  return "Something went wrong. Please try again.";
}

function buildSession(data: TokenResponse, fallbackEmail = ""): Session | null {
  if (!data.access_token || !data.refresh_token || !data.user?.id) return null;
  const email = data.user.email ?? fallbackEmail;
  const metaName = data.user.user_metadata?.full_name?.trim();
  return {
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    expires_at: Date.now() + (data.expires_in ?? 3600) * 1000 - 30_000,
    user: {
      id: data.user.id,
      email,
      name: metaName || email.split("@")[0] || "Student",
    },
  };
}

async function requestToken(path: string, body: Record<string, string>, fallbackEmail = ""): Promise<Session> {
  let response: Response;
  try {
    response = await fetch(`${SUPABASE_URL}/auth/v1/${path}`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AuthError("Cannot reach the server. Check your connection and try again.");
  }

  const data = (await response.json().catch(() => ({}))) as TokenResponse;
  if (!response.ok) {
    throw new AuthError(friendlyError(`${data.error_code ?? ""} ${data.error ?? ""} ${data.error_description ?? ""} ${data.msg ?? ""} ${data.message ?? ""} ${response.status}`));
  }
  const session = buildSession(data, fallbackEmail);
  if (!session) throw new AuthError("We could not start your session. Please try again.");
  writeSession(session);
  return session;
}

export async function signIn(email: string, password: string): Promise<Session> {
  return requestToken("token?grant_type=password", { email: email.trim().toLowerCase(), password }, email);
}

export async function signUp(name: string, email: string, password: string): Promise<Session | null> {
  let response: Response;
  try {
    response = await fetch("/api/signup", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: name.trim(), email: email.trim().toLowerCase(), password }),
    });
  } catch {
    throw new AuthError("Cannot reach the server. Check your connection and try again.");
  }

  const data = (await response.json().catch(() => ({}))) as { ok?: boolean; error?: string; needsVerification?: boolean };
  if (!response.ok || !data.ok) {
    throw new AuthError(data.error || "We could not create your account. Please try again.");
  }
  if (data.needsVerification) return null;
  return signIn(email, password);
}

export async function signInWithGoogle(tokenHash: string): Promise<Session> {
  let response: Response;
  try {
    response = await fetch(`${SUPABASE_URL}/auth/v1/verify`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ type: "magiclink", token_hash: tokenHash }),
    });
  } catch {
    throw new AuthError("Cannot reach the server. Check your connection and try again.");
  }
  const data = (await response.json().catch(() => ({}))) as TokenResponse;
  if (!response.ok) {
    throw new AuthError("Google sign in could not finish. Please try again.");
  }
  const session = buildSession(data);
  if (!session) throw new AuthError("We could not start your session. Please try again.");
  writeSession(session);
  return session;
}

async function refreshSession(session: Session): Promise<Session | null> {
  try {
    const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refresh_token: session.refresh_token }),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as TokenResponse;
    const next = buildSession(data, session.user.email);
    if (next) {
      next.user.name = data.user?.user_metadata?.full_name?.trim() || session.user.name;
      writeSession(next);
    }
    return next;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const session = readSession();
  if (!session) return null;
  if (session.expires_at > Date.now() + 60_000) return session;
  return refreshSession(session);
}

export async function signOut(): Promise<void> {
  const session = readSession();
  clearSession();
  if (!session) return;
  try {
    await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
      method: "POST",
      headers: {
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${session.access_token}`,
      },
    });
  } catch {
    // Local sign-out is enough if the network is down.
  }
}

function restHeaders(token: string, extra: Record<string, string> = {}): Record<string, string> {
  return {
    apikey: SUPABASE_KEY,
    Authorization: `Bearer ${token}`,
    ...extra,
  };
}

export async function loadCloudData(): Promise<CloudRecord | null> {
  const session = await getSession();
  if (!session) throw new AuthError("Your session has ended. Log in again.");
  let response: Response;
  try {
    response = await fetch(
      `${SUPABASE_URL}/rest/v1/arthic_user_data?user_id=eq.${encodeURIComponent(session.user.id)}&select=profile,shortlist,plan,statuses,prefs,essay,saved_scholarships,applications,costs`,
      { headers: restHeaders(session.access_token) },
    );
  } catch {
    throw new Error("Cannot reach the server.");
  }
  if (response.status === 401) {
    clearSession();
    throw new AuthError("Your session has ended. Log in again.");
  }
  if (!response.ok) throw new Error("Could not load your saved work.");
  const rows = (await response.json()) as CloudRecord[];
  return rows[0] ?? null;
}

export async function saveCloudData(payload: CloudPayload): Promise<void> {
  const session = await getSession();
  if (!session) throw new AuthError("Your session has ended. Log in again.");
  let response: Response;
  try {
    response = await fetch(`${SUPABASE_URL}/rest/v1/arthic_user_data?on_conflict=user_id`, {
      method: "POST",
      headers: restHeaders(session.access_token, {
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates,return=minimal",
      }),
      body: JSON.stringify({
        user_id: session.user.id,
        ...payload,
        updated_at: new Date().toISOString(),
      }),
    });
  } catch {
    throw new Error("Cannot reach the server.");
  }
  if (response.status === 401) {
    clearSession();
    throw new AuthError("Your session has ended. Log in again.");
  }
  if (!response.ok) throw new Error("Could not save your work.");
}
