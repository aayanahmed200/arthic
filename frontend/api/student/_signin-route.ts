import type { VercelRequest, VercelResponse } from "@vercel/node";
import { checkRateLimit } from "../_rate_limit.js";
import { checkSigninEmail, sendSignInLink, signinRedirect } from "./_signin.js";
import { isWorkspaceOpen } from "./_workspace.js";

function firstHeader(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/**
 * Asks the identity provider to email a sign-in link. The answer never says
 * whether the address already has an account, so this cannot be used to find
 * out who studies here.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "method not allowed" });
  }

  res.setHeader("Cache-Control", "no-store");

  if (!isWorkspaceOpen()) {
    return res.status(503).json({
      code: "closed",
      error: "Student accounts are not open yet.",
    });
  }

  const body = req.body && typeof req.body === "object" && !Array.isArray(req.body)
    ? req.body as Record<string, unknown>
    : {};
  const checked = checkSigninEmail(body.email);
  if (!checked.ok) return res.status(400).json({ code: "invalid-email", error: checked.error });

  if (!(await checkRateLimit(req, res, "student-signin", 5, 300))) return;

  const host = firstHeader(req.headers["x-forwarded-host"]) ?? firstHeader(req.headers.host);
  const redirectTo = signinRedirect(host);
  if (!redirectTo) {
    return res.status(400).json({ code: "bad-host", error: "This site address is not valid." });
  }

  const sent = await sendSignInLink(checked.email, redirectTo);
  if (!sent.ok) return res.status(sent.status).json({ code: sent.code, error: sent.error });

  return res.status(200).json({ sent: true });
}
