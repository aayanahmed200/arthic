import type { VercelRequest, VercelResponse } from "@vercel/node";
import { isSupabaseAuthConfigured } from "./_supabase-auth.js";
import { isWorkspaceOpen } from "./_workspace.js";

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "method not allowed" });
  }

  res.setHeader("Cache-Control", "no-store");
  return res.status(200).json({
    available: false,
    phase: "identity-foundation",
    identityProvider: "supabase",
    identityVerificationConfigured: isSupabaseAuthConfigured(),
    // The switch is a deployment flag, so the closed state is the default and
    // the saved-session endpoints answer the same question the same way.
    accountsOpen: isWorkspaceOpen(),
    signInEnabled: false,
    reason: isWorkspaceOpen()
      ? "Accounts are open on the server. The sign-in page is still being built."
      : "Student accounts remain closed while sign-up, account recovery, age-appropriate consent and student privacy controls are prepared.",
  });
}
