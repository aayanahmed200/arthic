/**
 * Shared Postgres access for every /api serverless function (waitlist
 * signups, job applications). Reads its connection string from the
 * POSTGRES_URL env var — set this to a Supabase (or any Postgres)
 * connection string in the Vercel project's environment variables and
 * every function below picks it up automatically.
 *
 * This used to go through @vercel/postgres. Worth spelling out why it
 * doesn't anymore, so nobody swaps it back in without knowing what broke:
 *
 * @vercel/postgres wraps @neondatabase/serverless, whose driver tunnels
 * the Postgres wire protocol over a WebSocket proxy that — by default —
 * assumes the target is a Neon database and routes through Neon's own
 * proxy infrastructure. Pointed at a non-Neon host (Supabase's pooler,
 * here), it can fail before ever opening a real connection: the error
 * that surfaces still has genuine Postgres error shape (a real
 * "password authentication failed", code 28P01), which reads exactly
 * like a wrong password — but Supabase's own server-side logs showed
 * zero login attempts, ever, from this app, rejected or otherwise. The
 * failure was happening client-side, before any packet reached Supabase.
 *
 * `pg` (node-postgres) makes a plain, real TCP+TLS connection to
 * whatever host you give it — no proxy assumptions, no vendor coupling.
 * That's what Supabase's own docs recommend pairing with the
 * Transaction pooler for serverless functions in the first place.
 *
 * For Supabase specifically: Project Settings > Database > Connect >
 * "Transaction pooler" — not the direct connection string (that one
 * needs IPv6, which Vercel's functions don't have without a paid
 * add-on).
 */
import { rootCertificates } from "node:tls";
import { Client } from "pg";
import { SUPABASE_ROOT_CA } from "./_supabase-ca.js";

/**
 * The public roots, plus Supabase's own CA for a direct database host, plus
 * anything an operator adds in POSTGRES_CA (\n escapes allowed) when the CA
 * rotates. Passing a list keeps verification on: only the trust anchors grow.
 */
function trustedAuthorities(): string[] {
  const extra = process.env.POSTGRES_CA?.trim();
  return [SUPABASE_ROOT_CA, ...(extra ? [extra.replace(/\\n/g, "\n")] : []), ...rootCertificates];
}

type SqlValue = string | number | boolean | null | undefined;

let client: Client | null = null;
let connecting: Promise<Client> | null = null;

function resetClient() {
  const dying = client;
  client = null;
  connecting = null;
  if (dying) {
    dying.end().catch(() => {});
  }
}

async function getClient(): Promise<Client> {
  if (!connecting) {
    const connectionString = process.env.POSTGRES_URL;
    if (!connectionString) {
      return Promise.reject(new Error("POSTGRES_URL is not set"));
    }
    const next = new Client({
      connectionString,
      // A host that never answers must fail, not hang. Without this the driver
      // waits forever, and a build step or a request stalls with it.
      connectionTimeoutMillis: 10000,
      // Always verify the database certificate. A deployment with an
      // invalid/untrusted certificate should fail closed rather than
      // silently accepting a possible man-in-the-middle connection.
      ssl: { ca: trustedAuthorities(), rejectUnauthorized: true },
    });
    connecting = next
      .connect()
      .then(() => {
        client = next;
        return next;
      })
      .catch((err) => {
        connecting = null;
        throw err;
      });
  }
  return connecting;
}

// Same call shape as before (`await sql\`INSERT ...\``) — every route
// keeps working unchanged. Converts the tagged template into a
// standard $1, $2, ... parameterized query, which is what actually
// keeps this safe from SQL injection (values never get string-interpolated
// into the query text).
export async function sql(strings: TemplateStringsArray, ...values: SqlValue[]) {
  const c = await getClient();
  const text = strings.reduce((acc, part, i) => acc + part + (i < values.length ? `$${i + 1}` : ""), "");
  try {
    return await c.query(text, values);
  } catch (err) {
    // the underlying connection can go stale between invocations on a
    // warm lambda instance — drop it so the *next* call reconnects
    // instead of reusing a dead client for the rest of this instance's
    // lifetime.
    resetClient();
    throw err;
  }
}

/**
 * True when a query failed because the database could not be reached or used,
 * rather than because of the data in it. Callers answer these with 503 — "try
 * again shortly" — instead of a 500 that reads like a bug in their own input.
 */
export function isUnavailableError(error: unknown): boolean {
  const err = error as { code?: unknown; message?: unknown } | null;
  const code = String(err?.code ?? "");
  if (["ECONNREFUSED", "ENOTFOUND", "ETIMEDOUT", "EHOSTUNREACH", "EAI_AGAIN", "ENETUNREACH",
       "28P01", "28000", "3D000", "57P03", "53300"].includes(code)) return true;
  const message = String(err?.message ?? "");
  return /connect|timeout|terminating connection|does not exist|permission denied/i.test(message);
}

/**
 * True when the role may read and write the tables but not create them.
 * Supabase hands out such roles, and `CREATE TABLE IF NOT EXISTS` still asks
 * for CREATE privilege even when the table is already there. Setup is then a
 * no-op we can live with, because the tables exist; the real query that
 * follows reports anything genuinely wrong.
 */
export function isPermissionError(error: unknown): boolean {
  const err = error as { code?: unknown; message?: unknown } | null;
  return String(err?.code ?? "") === "42501" || /permission denied/i.test(String(err?.message ?? ""));
}

let ensured: Promise<void> | null = null;

export function ensureTables(): Promise<void> {
  if (!ensured) {
    ensured = (async () => {
      await sql`
        CREATE TABLE IF NOT EXISTS applications (
          id SERIAL PRIMARY KEY,
          role TEXT NOT NULL,
          name TEXT NOT NULL,
          email TEXT NOT NULL,
          link TEXT,
          message TEXT,
          availability TEXT,
          start_window TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `;
      // applications predates the availability/start_window columns —
      // ADD COLUMN IF NOT EXISTS backfills them on a table that already
      // exists, since CREATE TABLE IF NOT EXISTS above is a no-op there.
      await sql`ALTER TABLE applications ADD COLUMN IF NOT EXISTS availability TEXT;`;
      await sql`ALTER TABLE applications ADD COLUMN IF NOT EXISTS start_window TEXT;`;
      await sql`
        CREATE TABLE IF NOT EXISTS subscribers (
          id SERIAL PRIMARY KEY,
          email TEXT UNIQUE NOT NULL,
          created_at TIMESTAMPTZ NOT NULL DEFAULT now()
        );
      `;
      await sql`ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS exam TEXT;`;
      await sql`ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS exam_date TEXT;`;
      await sql`ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS unsubscribe_token TEXT;`;
      await sql`ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS study_emails BOOLEAN NOT NULL DEFAULT FALSE;`;
      await sql`ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS unsubscribed_at TIMESTAMPTZ;`;
      await sql`ALTER TABLE subscribers ADD COLUMN IF NOT EXISTS last_study_email_on TEXT;`;
      // Public waitlist emails and job applications are server-only. The app
      // connects as the table owner through Postgres; enabling RLS with no
      // policies stops Supabase's anon and authenticated keys from selecting
      // these rows through the public REST endpoint.
      await sql`ALTER TABLE applications ENABLE ROW LEVEL SECURITY;`;
      await sql`ALTER TABLE subscribers ENABLE ROW LEVEL SECURITY;`;
    })().catch((err) => {
      if (isPermissionError(err)) {
        console.warn("storage already has the tables but the role cannot create them; continuing");
        return;
      }
      ensured = null; // let the next request retry table creation
      throw err;
    });
  }
  return ensured;
}
