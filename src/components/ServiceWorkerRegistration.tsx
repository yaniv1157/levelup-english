"use client";

import { useEffect } from "react";

export const ServiceWorkerRegistration = () => {
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    // Register service worker in production only
    if (process.env.NODE_ENV !== "production") {
      return;
    }

    const registerServiceWorker = async () => {
      try {
        const registration = await navigator.serviceWorker.register(
          "/sw.js",
          { scope: "/" }
        );

        console.log("SW registered:", registration.scope);

        // Check for updates periodically (every 60 minutes)
        const checkForUpdates = () => {
          registration.update().catch((error) => {
            console.warn("SW update check failed:", error);
          });
        };

        const updateInterval = setInterval(checkForUpdates, 60 * 60 * 1000);

        // Handle new service worker available
        registration.addEventListener("updatefound", () => {
          const newWorker = registration.installing;
          if (!newWorker) return;

          newWorker.addEventListener("statechange", () => {
            if (
              newWorker.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              // New version available — activate it
              newWorker.postMessage({ type: "SKIP_WAITING" });
            }
          });
        });

        // Refresh page when new SW takes control
        let refreshing = false;
        navigator.serviceWorker.addEventListener("controllerchange", () => {
          if (!refreshing) {
            refreshing = true;
            window.location.reload();
          }
        });

        return () => {
          clearInterval(updateInterval);
        };
      } catch (error) {
        console.error("SW registration failed:", error);
      }
    };

    registerServiceWorker();
  }, []);

  return null;
};
