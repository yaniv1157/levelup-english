"use client";

import { useCallback } from "react";
import { useTextToSpeech } from "@/hooks/useTextToSpeech";

interface PronunciationButtonProps {
  /** The text to speak when clicked */
  text: string;
  /** Size variant */
  size?: "sm" | "md" | "lg";
  /** Optional label for accessibility */
  label?: string;
  /** Optional additional class names */
  className?: string;
}

const SIZE_CLASSES: Record<string, string> = {
  sm: "w-6 h-6 p-1",
  md: "w-8 h-8 p-1.5",
  lg: "w-10 h-10 p-2",
};

const ICON_SIZES: Record<string, string> = {
  sm: "w-4 h-4",
  md: "w-5 h-5",
  lg: "w-6 h-6",
};

export function PronunciationButton({
  text,
  size = "sm",
  label,
  className = "",
}: PronunciationButtonProps) {
  const { speak, stop, isPlaying, isSupported } = useTextToSpeech();

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (isPlaying) {
        stop();
      } else {
        speak(text);
      }
    },
    [isPlaying, speak, stop, text]
  );

  if (!isSupported) return null;

  const sizeClass = SIZE_CLASSES[size] ?? SIZE_CLASSES.sm;
  const iconSize = ICON_SIZES[size] ?? ICON_SIZES.sm;

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex items-center justify-center rounded-full text-muted hover:text-primary hover:bg-primary/10 transition-all duration-200 hover:scale-110 shrink-0 ${
        isPlaying ? "animate-pulse text-primary bg-primary/10" : ""
      } ${sizeClass} ${className}`}
      title={label ?? `Pronounce "${text}"`}
      aria-label={label ?? `Pronounce ${text}`}
    >
      {isPlaying ? (
        /* Speaker with waves (playing) */
        <svg
          className={iconSize}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15.536 8.464a5 5 0 010 7.072M17.95 6.05a8 8 0 010 11.9M6.5 8.5H4a1 1 0 00-1 1v5a1 1 0 001 1h2.5l4.5 4V4.5l-4.5 4z"
          />
        </svg>
      ) : (
        /* Speaker icon (idle) */
        <svg
          className={iconSize}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M15.536 8.464a5 5 0 010 7.072M6.5 8.5H4a1 1 0 00-1 1v5a1 1 0 001 1h2.5l4.5 4V4.5l-4.5 4z"
          />
        </svg>
      )}
    </button>
  );
}
