import type { VercelRequest, VercelResponse } from "@vercel/node";
import { ensureStudentWorkspaceSchema } from "../_student-schema.js";
import { isSupabaseAuthConfigured } from "./_supabase-auth.js";
import { isWorkspaceOpen, planDetails } from "./_workspace.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "method not allowed" });
  }

  res.setHeader("Cache-Control", "no-store");
  const open = isWorkspaceOpen();
  // Prepare the account and progress tables before the first sign-in lands.
  if (open && process.env.POSTGRES_URL) {
    try {
      await ensureStudentWorkspaceSchema();
    } catch (error) {
      console.error("student workspace schema check failed", (error as { code?: unknown })?.code ?? "unknown");
    }
  }
  return res.status(200).json({
    available: open,
    phase: "identity-foundation",
    identityProvider: "supabase",
    identityVerificationConfigured: isSupabaseAuthConfigured(),
    // The switch is a deployment flag, so the closed state is the default and
    // the saved-session endpoints answer the same question the same way.
    accountsOpen: open,
    signInEnabled: open,
    reason: open
      ? "Accounts are open. Sign in with the link we email you."
      : "Student accounts remain closed while sign-up, account recovery, age-appropriate consent and student privacy controls are prepared.",
    plan: planDetails(),
  });
}
