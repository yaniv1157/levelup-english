"use client";

import { useState, useCallback, useRef, useEffect } from "react";

interface UseTextToSpeechReturn {
  /** Call to speak the given text */
  speak: (text: string) => void;
  /** Stop any current speech */
  stop: () => void;
  /** Whether audio is currently playing */
  isPlaying: boolean;
  /** Whether the speech synthesis is supported */
  isSupported: boolean;
  /** Error message if something went wrong */
  error: string | null;
}

/**
 * Hook for text-to-speech pronunciation using the Web Speech API.
 * Falls back gracefully when the API is not available (e.g., SSR).
 *
 * @param rate - Speech rate (0.1 to 10, default 0.9 for clarity)
 * @param pitch - Speech pitch (0 to 2, default 1)
 */
export function useTextToSpeech(
  rate = 0.9,
  pitch = 1
): UseTextToSpeechReturn {
  const [isPlaying, setIsPlaying] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  const isSupported =
    typeof window !== "undefined" && "speechSynthesis" in window;

  const stop = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setIsPlaying(false);
    utteranceRef.current = null;
  }, [isSupported]);

  const speak = useCallback(
    (text: string) => {
      if (!isSupported) {
        setError("Speech synthesis is not supported in this browser.");
        return;
      }

      // Stop any current speech first
      window.speechSynthesis.cancel();
      setError(null);

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = "en-US";
      utterance.rate = rate;
      utterance.pitch = pitch;

      // Try to pick a good English voice
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(
        (v) =>
          v.lang.startsWith("en") &&
          (v.name.includes("Samantha") ||
            v.name.includes("Google") ||
            v.name.includes("Natural") ||
            v.name.includes("Enhanced"))
      );
      const fallbackVoice = voices.find((v) => v.lang.startsWith("en"));

      if (preferredVoice) {
        utterance.voice = preferredVoice;
      } else if (fallbackVoice) {
        utterance.voice = fallbackVoice;
      }

      utterance.onstart = () => setIsPlaying(true);
      utterance.onend = () => {
        setIsPlaying(false);
        utteranceRef.current = null;
      };
      utterance.onerror = (event) => {
        // "interrupted" and "cancelled" are normal when we call stop/cancel
        if (event.error === "interrupted" || event.error === "canceled") {
          setIsPlaying(false);
          return;
        }
        setError(`Speech error: ${event.error}`);
        setIsPlaying(false);
        utteranceRef.current = null;
      };

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [isSupported, rate, pitch]
  );

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (isSupported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [isSupported]);

  return { speak, stop, isPlaying, isSupported, error };
}
