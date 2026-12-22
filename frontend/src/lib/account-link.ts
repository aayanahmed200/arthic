import { clearStudentToken, readStudentToken } from "./student-session";

/**
 * Shows a sign-in link in the header when accounts are open. While accounts
 * are closed, no sign-in link is shown, so nobody lands on a dead-end page.
 * When the reader is signed in, the link shows their email.
 */
export function initAccountLink(): void {
  if (document.querySelector(".op-account")) return;

  const headerActions = document.querySelector<HTMLElement>(".op-header .op-actions");
  const mobileNav = document.querySelector<HTMLElement>(".mobile-menu nav");
  if (!headerActions && !mobileNav) return;

  const token = readStudentToken();

  const renderLinks = (): void => {
    const links: HTMLAnchorElement[] = [];
    if (headerActions) {
      const link = document.createElement("a");
      link.className = "op-account";
      link.href = "/signin.html";
      headerActions.insertBefore(link, headerActions.firstChild);
      links.push(link);
    }
    if (mobileNav) {
      const link = document.createElement("a");
      link.className = "op-account op-account--mobile";
      link.href = "/signin.html";
      mobileNav.append(link);
      links.push(link);
    }

    const setLabel = (label: string, title: string): void => {
      links.forEach((link) => {
        link.textContent = label;
        link.title = title;
      });
    };

    if (!token) {
      setLabel("Sign in", "Sign in to sync your progress");
      return;
    }

    setLabel("Your account", "Checking your sign-in");
    fetch("/api/student/me", {
      headers: { Accept: "application/json", Authorization: "Bearer " + token },
      credentials: "same-origin",
    })
      .then(async (response) => {
        if (response.status === 401 || response.status === 403) {
          clearStudentToken();
          setLabel("Sign in", "Sign in to sync your progress");
          return null;
        }
        if (!response.ok) return null;
        return response.json() as Promise<{ identity?: { email?: unknown } }>;
      })
      .then((payload) => {
        const email = typeof payload?.identity?.email === "string" ? payload.identity.email : "";
        if (email) setLabel(email, "Signed in as " + email);
      })
      .catch(() => {
        // Keep the neutral label when the network is down.
      });
  };

  fetch("/api/student/status", { headers: { Accept: "application/json" }, credentials: "same-origin" })
    .then((response) => (response.ok ? response.json() as Promise<{ accountsOpen?: unknown }> : null))
    .then((payload) => {
      if (payload?.accountsOpen === true) renderLinks();
    })
    .catch(() => {
      // If status cannot be read, keep the header clean instead of showing a dead link.
    });
}
