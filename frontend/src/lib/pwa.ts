/**
 * Install prompt and offline status for the practice app.
 * The service worker caches the practice page and one 10-question set per
 * exam track, so practice still starts when the connection drops.
 */
interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

let deferredPrompt: InstallPromptEvent | null = null;

function installButtons(): HTMLButtonElement[] {
  return Array.from(document.querySelectorAll<HTMLButtonElement>("[data-install-app]"));
}

function setInstallStatus(message: string): void {
  document.querySelectorAll<HTMLElement>("[data-install-status]").forEach((node) => {
    node.textContent = message;
  });
}

function showInstallButtons(visible: boolean): void {
  installButtons().forEach((button) => {
    button.hidden = !visible;
  });
}

function updateOfflineStatus(): void {
  const online = typeof navigator === "undefined" ? true : navigator.onLine !== false;
  const standalone = typeof window.matchMedia === "function" &&
    window.matchMedia("(display-mode: standalone)").matches;
  document.querySelectorAll<HTMLElement>("[data-offline-status]").forEach((node) => {
    if (!online) {
      node.textContent = "You are offline. Practice uses the saved questions in this browser.";
      node.dataset.state = "offline";
    } else if (standalone) {
      node.textContent = "Installed. Offline practice is ready.";
      node.dataset.state = "online";
    } else {
      node.textContent = "Offline practice is ready: 10 questions for each exam are saved in this browser.";
      node.dataset.state = "online";
    }
  });
}

export function initPwa(): void {
  if (typeof window === "undefined") return;

  if ("serviceWorker" in navigator && import.meta.env.PROD) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Offline mode is an extra; the site keeps working without it.
      });
    });
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredPrompt = event as InstallPromptEvent;
    showInstallButtons(true);
  });

  window.addEventListener("appinstalled", () => {
    deferredPrompt = null;
    showInstallButtons(false);
    setInstallStatus("Arthic is installed on this device.");
    updateOfflineStatus();
  });

  document.addEventListener("click", (event) => {
    const target = event.target as HTMLElement | null;
    const button = target?.closest<HTMLButtonElement>("[data-install-app]");
    if (!button) return;
    if (!deferredPrompt) {
      setInstallStatus("Use your browser menu and choose Add to Home Screen or Install app.");
      return;
    }
    const prompt = deferredPrompt;
    deferredPrompt = null;
    void prompt.prompt().then(() => prompt.userChoice).then((choice) => {
      if (choice.outcome === "accepted") {
        showInstallButtons(false);
        setInstallStatus("Arthic is installing on this device.");
      } else {
        setInstallStatus("Install cancelled. You can install later from your browser menu.");
      }
    }).catch(() => {
      setInstallStatus("Use your browser menu and choose Add to Home Screen or Install app.");
    });
  });

  window.addEventListener("online", updateOfflineStatus);
  window.addEventListener("offline", updateOfflineStatus);
  updateOfflineStatus();
}
