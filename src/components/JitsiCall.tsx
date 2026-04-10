"use client";

import { useEffect, useRef, useState } from "react";

interface JitsiCallProps {
  roomName: string;
  userName: string;
  onCallEnd: () => void;
}

declare global {
  interface Window {
    JitsiMeetExternalAPI: new (
      domain: string,
      options: Record<string, unknown>
    ) => JitsiMeetExternalAPIInstance;
  }
}

interface JitsiMeetExternalAPIInstance {
  addEventListener: (event: string, callback: () => void) => void;
  dispose: () => void;
}

export function JitsiCall({ roomName, userName, onCallEnd }: JitsiCallProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const apiRef = useRef<JitsiMeetExternalAPIInstance | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const disposeCalledRef = useRef(false);

  useEffect(() => {
    let cancelled = false;

    const loadJitsi = async () => {
      // Load script if not already present
      if (!window.JitsiMeetExternalAPI) {
        const script = document.createElement("script");
        script.src = "https://meet.jit.si/external_api.js";
        script.async = true;

        await new Promise<void>((resolve, reject) => {
          script.onload = () => resolve();
          script.onerror = () => reject(new Error("Failed to load Jitsi API"));
          document.head.appendChild(script);
        });
      }

      if (cancelled || !containerRef.current) return;

      try {
        const api = new window.JitsiMeetExternalAPI("meet.jit.si", {
          roomName,
          parentNode: containerRef.current,
          userInfo: {
            displayName: userName,
          },
          configOverwrite: {
            startWithAudioMuted: false,
            startWithVideoMuted: false,
            prejoinPageEnabled: false,
            disableDeepLinking: true,
          },
          interfaceConfigOverwrite: {
            SHOW_JITSI_WATERMARK: false,
            SHOW_BRAND_WATERMARK: false,
            TOOLBAR_BUTTONS: [
              "microphone",
              "camera",
              "hangup",
              "chat",
              "fullscreen",
            ],
          },
          width: "100%",
          height: "100%",
        });

        apiRef.current = api;

        api.addEventListener("videoConferenceJoined", () => {
          if (!cancelled) setLoading(false);
        });

        api.addEventListener("videoConferenceLeft", () => {
          if (!cancelled && !disposeCalledRef.current) {
            onCallEnd();
          }
        });

        // Fallback: hide loading after 5 seconds even if event doesn't fire
        setTimeout(() => {
          if (!cancelled) setLoading(false);
        }, 5000);
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to initialize video call"
          );
          setLoading(false);
        }
      }
    };

    loadJitsi();

    return () => {
      cancelled = true;
      disposeCalledRef.current = true;
      if (apiRef.current) {
        apiRef.current.dispose();
        apiRef.current = null;
      }
    };
  }, [roomName, userName, onCallEnd]);

  if (error) {
    return (
      <div className="flex items-center justify-center h-full bg-gray-900 rounded-xl">
        <div className="text-center p-8">
          <div className="text-4xl mb-4">&#9888;&#65039;</div>
          <h3 className="text-lg font-semibold text-white mb-2">
            Connection Error
          </h3>
          <p className="text-base text-gray-400">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-full min-h-[400px] rounded-xl overflow-hidden bg-gray-900">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center z-10 bg-gray-900">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-base text-gray-300">Connecting to video call...</p>
          </div>
        </div>
      )}
      <div ref={containerRef} className="w-full h-full" />
    </div>
  );
}
