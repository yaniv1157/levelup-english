"use client";

import type { CefrLevel } from "@/types/database";

const CEFR_CONFIG: Record<CefrLevel, { bg: string; text: string; label: string }> = {
  A1: { bg: "bg-cefr-a1/15", text: "text-cefr-a1", label: "Beginner" },
  A2: { bg: "bg-cefr-a2/15", text: "text-cefr-a2", label: "Elementary" },
  B1: { bg: "bg-cefr-b1/15", text: "text-cefr-b1", label: "Intermediate" },
  B2: { bg: "bg-cefr-b2/15", text: "text-cefr-b2", label: "Upper Inter." },
  C1: { bg: "bg-cefr-c1/15", text: "text-cefr-c1", label: "Advanced" },
  C2: { bg: "bg-cefr-c2/15", text: "text-cefr-c2", label: "Proficient" },
};

interface CefrBadgeProps {
  level: CefrLevel;
  showLabel?: boolean;
  size?: "sm" | "md" | "lg";
}

export function CefrBadge({ level, showLabel = false, size = "md" }: CefrBadgeProps) {
  const config = CEFR_CONFIG[level];
  const sizeClasses = {
    sm: "px-2 py-0.5 text-xs",
    md: "px-3 py-1 text-sm",
    lg: "px-4 py-1.5 text-base",
  };

  return (
    <span
      className={`inline-flex items-center gap-1 font-semibold rounded-full ${config.bg} ${config.text} ${sizeClasses[size]}`}
    >
      {level}
      {showLabel && <span className="font-normal">{config.label}</span>}
    </span>
  );
}
