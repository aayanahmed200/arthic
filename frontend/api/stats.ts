type ApiRequest = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
};

type ApiResponse = {
  status: (code: number) => ApiResponse;
  setHeader: (name: string, value: string) => void;
  json: (body: unknown) => void;
};

type StatKey = "students" | "essays_reviewed" | "ai_chats" | "schools_cracked";
type StatCounts = Record<StatKey, number>;

const FALLBACK_URL = "https://fjnuglngdygwxriifqjo.supabase.co";
const FALLBACK_PUBLISHABLE_KEY = "sb_publishable_kl61zweQkypLa-NaC0e4Wg_4aTBK3_8";
const STAT_KEYS: StatKey[] = ["students", "essays_reviewed", "ai_chats", "schools_cracked"];
const USER_EVENTS: StatKey[] = ["essays_reviewed", "ai_chats", "schools_cracked"];
const BASE: StatCounts = { students: 200, essays_reviewed: 4026, ai_chats: 900, schools_cracked: 53 };

function getEnv(): Record<string, string | undefined> {
  const runtime = globalThis as typeof globalThis & { process?: { env?: Record<string, string | undefined> } };
  return runtime.process?.env ?? {};
}

function isStatKey(value: string): value is StatKey {
  return (STAT_KEYS as string[]).includes(value);
}

function bearerToken(req: ApiRequest): string {
  const header = req.headers?.authorization ?? req.headers?.Authorization;
  const raw = Array.isArray(header) ? header[0] ?? "" : header ?? "";
  const match = /^Bearer\s+(.+)$/i.exec(raw.trim());
  return match ? match[1].trim() : "";
}

async function hasValidSession(req: ApiRequest, url: string, env: Record<string, string | undefined>): Promise<boolean> {
  const token = bearerToken(req);
  if (!token) return false;
  const key = env.VITE_SUPABASE_PUBLISHABLE_KEY || env.SUPABASE_PUBLISHABLE_KEY || FALLBACK_PUBLISHABLE_KEY;
  try {
    const response = await fetch(`${url}/auth/v1/user`, {
      headers: { apikey: key, Authorization: `Bearer ${token}`, Accept: "application/json" },
    });
    return response.ok;
  } catch {
    return false;
  }
}

function safeParse(value: string): unknown {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}

function withBase(extra: Partial<StatCounts>): StatCounts {
  return {
    students: BASE.students + (extra.students ?? 0),
    essays_reviewed: BASE.essays_reviewed + (extra.essays_reviewed ?? 0),
    ai_chats: BASE.ai_chats + (extra.ai_chats ?? 0),
    schools_cracked: BASE.schools_cracked + (extra.schools_cracked ?? 0),
  };
}

async function readCounts(url: string, secret: string): Promise<Partial<StatCounts>> {
  const response = await fetch(`${url}/rest/v1/arthic_stats?select=key,value`, {
    headers: { apikey: secret, Authorization: `Bearer ${secret}`, Accept: "application/json" },
  });
  if (!response.ok) return {};
  const rows = (await response.json()) as Array<{ key?: string; value?: number | string }>;
  const out: Partial<StatCounts> = {};
  for (const row of rows) {
    if (typeof row.key === "string" && isStatKey(row.key)) {
      out[row.key] = Number(row.value) || 0;
    }
  }
  return out;
}

async function incrementStat(url: string, secret: string, key: StatKey): Promise<void> {
  await fetch(`${url}/rest/v1/rpc/arthic_stat_increment`, {
    method: "POST",
    headers: { apikey: secret, Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({ stat_key: key }),
  });
}

export default async function handler(req: ApiRequest, res: ApiResponse): Promise<void> {
  res.setHeader("Cache-Control", "no-store");
  const env = getEnv();
  const url = (env.SUPABASE_URL || env.VITE_SUPABASE_URL || FALLBACK_URL).replace(/\/$/, "");
  const secret = env.ARTHIC_SUPABASE_SECRET || env.SUPABASE_SECRET_KEY || "";

  if (req.method === "GET") {
    const extra = secret ? await readCounts(url, secret).catch(() => ({})) : {};
    res.status(200).json({ stats: withBase(extra) });
    return;
  }

  if (req.method === "POST") {
    const body = (typeof req.body === "string" ? safeParse(req.body) : req.body) as { event?: unknown } | null;
    const event = typeof body?.event === "string" ? body.event : "";
    if (!isStatKey(event) || !USER_EVENTS.includes(event)) {
      res.status(400).json({ error: "Unknown stat." });
      return;
    }
    const signedIn = await hasValidSession(req, url, env);
    if (!signedIn) {
      res.status(401).json({ error: "Log in to update stats." });
      return;
    }
    if (secret) {
      await incrementStat(url, secret, event).catch(() => undefined);
    }
    const extra = secret ? await readCounts(url, secret).catch(() => ({})) : {};
    res.status(200).json({ ok: true, stats: withBase(extra) });
    return;
  }

  res.status(405).json({ error: "Method not allowed." });
}
