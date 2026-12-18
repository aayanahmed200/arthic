import type { VercelRequest, VercelResponse } from "@vercel/node";
import { requireAdmin } from "../_auth.js";
import { checkRateLimit } from "../_rate_limit.js";
import { signinEmailStatus } from "../student/_signin.js";

/**
 * GET /api/admin/status — safe sign-in email status for the admin page.
 *
 * Shows which sender is active and whether each Resend setting is present.
 * It never returns secret values.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "method not allowed" });
  }
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (!(await checkRateLimit(req, res, "admin-auth", 12, 60))) return;
  if (!requireAdmin(req, res)) return;
  return res.status(200).json({ signinEmail: signinEmailStatus() });
}
