/**
 * The signed-in student's access token, kept in this browser only. The token
 * goes to our own API in an Authorization header; no Supabase key is stored
 * here, and nothing is written to the page.
 */

const TOKEN_KEY = "arthic.student.token";

function storage(): Storage | null {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

/**
 * The Supabase email link generator can return students to the site root.
 * Move a token or error hash to the sign-in page so sign-in finishes there.
 */
export function forwardSigninFromHome(): boolean {
  if (typeof window === "undefined") return false;
  const path = window.location.pathname;
  if (path !== "/" && path !== "/index.html") return false;
  const hash = window.location.hash;
  if (hash.length < 2) return false;
  const params = new URLSearchParams(hash.slice(1));
  if (!params.get("access_token") && !params.get("error") && !params.get("error_description")) return false;
  window.location.replace("/signin.html" + window.location.search + hash);
  return true;
}

export function readStudentToken(): string | null {
  return storage()?.getItem(TOKEN_KEY) ?? null;
}

export function clearStudentToken(): void {
  storage()?.removeItem(TOKEN_KEY);
}

/** Reads the link that came back from the email, then clears it from the bar. */
export function takeTokenFromHash(): "none" | "saved" | "failed" {
  const hash = window.location.hash;
  if (hash.length < 2) return "none";

  const params = new URLSearchParams(hash.slice(1));
  const token = params.get("access_token");
  if (!token && !params.get("error") && !params.get("error_description")) return "none";

  window.history.replaceState(null, "", window.location.pathname + window.location.search);
  if (!token) return "failed";
  storage()?.setItem(TOKEN_KEY, token);
  return "saved";
}

export type SaveSessionResult =
  | { ok: true }
  | { ok: false; code: string; error: string };

/**
 * Sends only the options the student picked. The server works out the score and
 * refuses a question it cannot find, so the page cannot claim a result.
 */
export async function saveCompletedSession(input: {
  examCode: string;
  subjectCode: string;
  answers: { questionId: string; selectedOption: string }[];
}): Promise<SaveSessionResult> {
  const token = readStudentToken();
  if (!token) {
    return { ok: false, code: "signed-out", error: "Sign in to save this session." };
  }

  try {
    const response = await fetch("/api/student/sessions", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: "Bearer " + token,
      },
      credentials: "same-origin",
      body: JSON.stringify(input),
    });

    if (response.status === 401 || response.status === 403) {
      clearStudentToken();
      return {
        ok: false,
        code: "signed-out",
        error: "Your sign-in has ended. Sign in again to save this session.",
      };
    }

    const payload = await response.json().catch(() => null) as { code?: unknown; error?: unknown } | null;
    if (!response.ok) {
      return {
        ok: false,
        code: typeof payload?.code === "string" ? payload.code : "unavailable",
        error: typeof payload?.error === "string"
          ? payload.error
          : "This session could not be saved. Try again shortly.",
      };
    }
    return { ok: true };
  } catch {
    return {
      ok: false,
      code: "offline",
      error: "This session could not be saved. Check your connection and try again.",
    };
  }
}
