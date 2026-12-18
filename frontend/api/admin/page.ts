import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireAdmin } from "../_auth.js";
import { checkRateLimit } from "../_rate_limit.js";
import { ADMIN_PAGE_HTML } from "./_page-assets.js";
import { signinEmailStatus } from "../student/_signin.js";

/**
 * GET /api/admin/page — the admin UI itself, behind the admin password.
 *
 * The page used to be static, served straight out of dist/admin/, which meant
 * the console was readable (and its endpoints discoverable) by anyone at
 * /admin. It is now sent by this route only: no credentials, no page.
 *
 * vercel.json rewrites /admin here. Sign-in is HTTP Basic, so the browser's own
 * prompt is the first gate and this check is the second, and both use the same
 * ADMIN_USER / ADMIN_PASSWORD.
 *
 * The limiter throttles password guessing and runs first, so attempts are
 * counted before any is judged. It fails open: this route serves markup and no
 * data, the gate that matters is the credential check below, and an admin
 * should still be able to reach the console when the database is down.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).json({ error: "method not allowed" });
  }

  const wantsStatus = req.method === "GET" && req.query?.view === "signin-email";

  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Robots-Tag", "noindex, nofollow, noarchive");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  // The page is one self-contained document: inline styles and the inline
  // script, and same-origin calls back to /api. Nothing else may load.
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  );

  if (!(await checkRateLimit(req, res, "admin-auth", 12, 60))) return;
  if (!requireAdmin(req, res)) return;

  if (wantsStatus) {
    res.setHeader("Content-Type", "application/json; charset=utf-8");
    return res.status(200).json({ signinEmail: signinEmailStatus() });
  }

  res.setHeader("Content-Type", "text/html; charset=utf-8");
  return res.status(200).send(ADMIN_PAGE_HTML);
}
