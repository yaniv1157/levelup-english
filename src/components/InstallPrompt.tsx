"use client";

import { useState, useEffect, useCallback } from "react";

interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{
    outcome: "accepted" | "dismissed";
    platform: string;
  }>;
  prompt(): Promise<void>;
}

export const InstallPrompt = () => {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Check if already installed as PWA
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    if (isStandalone) {
      setIsInstalled(true);
      return;
    }

    // Check if user previously dismissed the prompt
    const dismissed = localStorage.getItem("pwa-install-dismissed");
    if (dismissed) {
      const dismissedAt = parseInt(dismissed, 10);
      const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
      if (Date.now() - dismissedAt < sevenDaysMs) {
        return;
      }
    }

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
      setIsVisible(true);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setIsVisible(false);
      setDeferredPrompt(null);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const handleInstall = useCallback(async () => {
    if (!deferredPrompt) return;

    try {
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;

      if (choiceResult.outcome === "accepted") {
        setIsInstalled(true);
      }
    } catch (error) {
      console.error("Install prompt error:", error);
    } finally {
      setIsVisible(false);
      setDeferredPrompt(null);
    }
  }, [deferredPrompt]);

  const handleDismiss = useCallback(() => {
    setIsVisible(false);
    setDeferredPrompt(null);
    localStorage.setItem("pwa-install-dismissed", Date.now().toString());
  }, []);

  if (!isVisible || isInstalled) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-50 p-4"
      style={{
        background: "linear-gradient(to top, rgba(0,0,0,0.15), transparent)",
      }}
    >
      <div
        className="max-w-lg mx-auto rounded-2xl p-4 flex items-center gap-4 shadow-lg"
        style={{
          backgroundColor: "#ffffff",
          border: "1px solid #E5E8ED",
        }}
      >
        {/* App icon */}
        <div
          className="flex-shrink-0 w-12 h-12 rounded-xl flex items-center justify-center"
          style={{ backgroundColor: "#FF4438" }}
        >
          <span className="text-white font-bold text-lg">LU</span>
        </div>

        {/* Text */}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-base" style={{ color: "#313140" }}>
            Install LevelUp
          </p>
          <p className="text-sm" style={{ color: "#515164" }}>
            Add to your home screen for quick access
          </p>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 flex-shrink-0">
          <button
            onClick={handleDismiss}
            className="px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer"
            style={{ color: "#515164" }}
            aria-label="Dismiss install prompt"
          >
            Later
          </button>
          <button
            onClick={handleInstall}
            className="px-4 py-2 rounded-lg text-sm font-semibold text-white transition-colors cursor-pointer"
            style={{ backgroundColor: "#FF4438" }}
            onMouseOver={(e) => {
              (e.target as HTMLElement).style.backgroundColor = "#E63D32";
            }}
            onMouseOut={(e) => {
              (e.target as HTMLElement).style.backgroundColor = "#FF4438";
            }}
            aria-label="Install LevelUp app"
          >
            Install
          </button>
        </div>
      </div>
    </div>
  );
};
