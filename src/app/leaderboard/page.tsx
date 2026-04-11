"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import { CefrBadge } from "@/components/ui/CefrBadge";
import type { LeaderboardCategory, LeaderboardPeriod, LeaderboardEntry } from "@/lib/leaderboard";
import {
  getTopSpeakers,
  getMostHelpful,
  getStreakChampions,
  getRisingStars,
  getUserRank,
} from "@/lib/leaderboard";

// ── Category config ─────────────────────────────────────────

const CATEGORIES: {
  key: LeaderboardCategory;
  label: string;
  icon: React.ReactNode;
}[] = [
  {
    key: "speakers",
    label: "Top Speakers",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z" />
        <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
        <line x1="12" y1="19" x2="12" y2="23" />
        <line x1="8" y1="23" x2="16" y2="23" />
      </svg>
    ),
  },
  {
    key: "helpful",
    label: "Most Helpful",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    ),
  },
  {
    key: "streak",
    label: "Streak Champions",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 12c2-2.96 0-7-1-8 0 3.038-1.773 4.741-3 6-1.226 1.26-2 3.24-2 5a6 6 0 1 0 12 0c0-1.532-1.056-3.94-2-5-1.786 3-2.791 3-4 2z" />
      </svg>
    ),
  },
  {
    key: "rising",
    label: "Rising Stars",
    icon: (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <line x1="12" y1="19" x2="12" y2="5" />
        <polyline points="5 12 12 5 19 12" />
      </svg>
    ),
  },
];

const CATEGORY_FETCHERS: Record<
  LeaderboardCategory,
  (period: LeaderboardPeriod, limit?: number) => Promise<LeaderboardEntry[]>
> = {
  speakers: getTopSpeakers,
  helpful: getMostHelpful,
  streak: getStreakChampions,
  rising: getRisingStars,
};

// ── Helpers ─────────────────────────────────────────────────

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

// ── Skeleton Components ─────────────────────────────────────

function PodiumSkeleton() {
  return (
    <div className="flex items-end justify-center gap-4 mb-8 mt-4">
      {/* #2 */}
      <div className="flex flex-col items-center w-28 sm:w-32">
        <div className="w-16 h-16 rounded-full bg-gray-200 animate-pulse mb-2" />
        <div className="h-4 bg-gray-200 rounded w-20 animate-pulse mb-1" />
        <div className="h-4 bg-gray-200 rounded w-12 animate-pulse" />
        <div className="w-full h-20 bg-gray-100 rounded-t-xl mt-3 animate-pulse" />
      </div>
      {/* #1 */}
      <div className="flex flex-col items-center w-32 sm:w-36">
        <div className="w-20 h-20 rounded-full bg-gray-200 animate-pulse mb-2" />
        <div className="h-5 bg-gray-200 rounded w-24 animate-pulse mb-1" />
        <div className="h-4 bg-gray-200 rounded w-14 animate-pulse" />
        <div className="w-full h-28 bg-gray-100 rounded-t-xl mt-3 animate-pulse" />
      </div>
      {/* #3 */}
      <div className="flex flex-col items-center w-28 sm:w-32">
        <div className="w-16 h-16 rounded-full bg-gray-200 animate-pulse mb-2" />
        <div className="h-4 bg-gray-200 rounded w-20 animate-pulse mb-1" />
        <div className="h-4 bg-gray-200 rounded w-12 animate-pulse" />
        <div className="w-full h-16 bg-gray-100 rounded-t-xl mt-3 animate-pulse" />
      </div>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 7 }, (_, i) => (
        <div
          key={i}
          className="bg-white rounded-xl border border-[#E5E8ED] p-4 flex items-center gap-4 animate-pulse"
        >
          <div className="w-8 h-5 bg-gray-200 rounded" />
          <div className="w-10 h-10 rounded-full bg-gray-200" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-gray-200 rounded w-32" />
            <div className="h-3 bg-gray-200 rounded w-16" />
          </div>
          <div className="h-5 bg-gray-200 rounded w-14" />
        </div>
      ))}
    </div>
  );
}

// ── Podium Section ──────────────────────────────────────────

function PodiumCard({
  entry,
  size,
}: {
  entry: LeaderboardEntry;
  size: "large" | "medium";
}) {
  const isFirst = size === "large";
  const avatarSize = isFirst ? "w-20 h-20" : "w-16 h-16";
  const podiumHeight = isFirst ? "h-28" : entry.rank === 2 ? "h-20" : "h-16";
  const podiumColor = isFirst
    ? "bg-gradient-to-t from-[#EAB308] to-[#FDE047]"
    : entry.rank === 2
    ? "bg-gradient-to-t from-[#94A3B8] to-[#CBD5E1]"
    : "bg-gradient-to-t from-[#D97706] to-[#FCD34D]";
  const nameSize = isFirst ? "text-lg" : "text-base";

  return (
    <div className={`flex flex-col items-center ${isFirst ? "w-32 sm:w-36" : "w-28 sm:w-32"}`}>
      {/* Crown for #1 */}
      {isFirst && (
        <svg width="32" height="32" viewBox="0 0 24 24" fill="#EAB308" className="mb-1">
          <path d="M2.5 18.5l2-10 5.5 4 2-6 2 6 5.5-4 2 10h-19z" />
          <circle cx="12" cy="5" r="1.5" />
          <circle cx="4.5" cy="8.5" r="1.5" />
          <circle cx="19.5" cy="8.5" r="1.5" />
        </svg>
      )}

      {/* Avatar */}
      <div className="relative mb-2">
        {entry.avatarUrl ? (
          <img
            src={entry.avatarUrl}
            alt={entry.displayName}
            className={`${avatarSize} rounded-full object-cover border-[3px]`}
            style={{
              borderColor: isFirst ? "#EAB308" : entry.rank === 2 ? "#94A3B8" : "#D97706",
            }}
          />
        ) : (
          <div
            className={`${avatarSize} rounded-full flex items-center justify-center text-white font-semibold border-[3px]`}
            style={{
              backgroundColor: "#00B3BD",
              borderColor: isFirst ? "#EAB308" : entry.rank === 2 ? "#94A3B8" : "#D97706",
              fontSize: isFirst ? "1.25rem" : "1rem",
            }}
          >
            {getInitials(entry.displayName)}
          </div>
        )}
        {/* Rank badge */}
        <span
          className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full flex items-center justify-center text-white text-sm font-bold"
          style={{
            backgroundColor: isFirst ? "#EAB308" : entry.rank === 2 ? "#64748B" : "#D97706",
          }}
        >
          {entry.rank}
        </span>
      </div>

      {/* Name */}
      <p
        className={`${nameSize} font-semibold text-center truncate w-full`}
        style={{ color: "#313140" }}
      >
        {entry.displayName}
      </p>

      {/* CEFR + metric */}
      <div className="flex items-center gap-1.5 mt-1">
        {entry.cefrLevel && <CefrBadge level={entry.cefrLevel} size="sm" />}
      </div>
      <p className="text-base font-bold mt-1" style={{ color: "#FF4438" }}>
        {entry.metricValue} <span className="text-base font-normal" style={{ color: "#515164" }}>{entry.metricLabel}</span>
      </p>

      {/* Podium bar */}
      <div className={`w-full ${podiumHeight} ${podiumColor} rounded-t-xl mt-3`} />
    </div>
  );
}

function PodiumSection({ entries }: { entries: LeaderboardEntry[] }) {
  const first = entries[0];
  const second = entries[1];
  const third = entries[2];

  if (!first) return null;

  return (
    <div className="flex items-end justify-center gap-3 sm:gap-4 mb-8 mt-4">
      {second && <PodiumCard entry={second} size="medium" />}
      <PodiumCard entry={first} size="large" />
      {third && <PodiumCard entry={third} size="medium" />}
    </div>
  );
}

// ── User Rank Card ──────────────────────────────────────────

function UserRankCard({ entry }: { entry: LeaderboardEntry | null }) {
  if (!entry) return null;

  return (
    <div
      className="rounded-xl p-4 mb-6 flex items-center gap-4"
      style={{
        backgroundColor: "#FFF0EF",
        border: "2px solid #FF4438",
      }}
    >
      <span className="text-lg font-bold shrink-0" style={{ color: "#FF4438", minWidth: "32px", textAlign: "center" }}>
        {entry.rank > 0 ? `#${entry.rank}` : "—"}
      </span>

      {entry.avatarUrl ? (
        <img
          src={entry.avatarUrl}
          alt={entry.displayName}
          className="w-11 h-11 rounded-full object-cover shrink-0"
        />
      ) : (
        <div
          className="w-11 h-11 rounded-full flex items-center justify-center text-white text-base font-semibold shrink-0"
          style={{ backgroundColor: "#00B3BD" }}
        >
          {getInitials(entry.displayName)}
        </div>
      )}

      <div className="flex-1 min-w-0">
        <p className="text-base font-semibold truncate" style={{ color: "#313140" }}>
          {entry.displayName} <span className="text-base font-normal" style={{ color: "#515164" }}>(You)</span>
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          {entry.cefrLevel && <CefrBadge level={entry.cefrLevel} size="sm" />}
        </div>
      </div>

      <span className="text-lg font-bold shrink-0" style={{ color: "#FF4438" }}>
        {entry.metricValue} <span className="text-base font-normal" style={{ color: "#515164" }}>{entry.metricLabel}</span>
      </span>
    </div>
  );
}

// ── Leaderboard Row ─────────────────────────────────────────

function LeaderboardRow({ entry }: { entry: LeaderboardEntry }) {
  return (
    <div
      className="bg-white rounded-xl border border-[#E5E8ED] p-4 flex items-center gap-4 hover:shadow-[0_4px_12px_rgba(0,0,0,0.06)] transition-shadow"
    >
      {/* Rank */}
      <span
        className="text-lg font-bold shrink-0"
        style={{ color: "#515164", minWidth: "32px", textAlign: "center" }}
      >
        {entry.rank}
      </span>

      {/* Avatar */}
      {entry.avatarUrl ? (
        <img
          src={entry.avatarUrl}
          alt={entry.displayName}
          className="w-11 h-11 rounded-full object-cover shrink-0"
        />
      ) : (
        <div
          className="w-11 h-11 rounded-full flex items-center justify-center text-white text-base font-semibold shrink-0"
          style={{ backgroundColor: "#00B3BD" }}
        >
          {getInitials(entry.displayName)}
        </div>
      )}

      {/* Name + CEFR */}
      <div className="flex-1 min-w-0">
        <p className="text-base font-semibold truncate" style={{ color: "#313140" }}>
          {entry.displayName}
        </p>
        <div className="flex items-center gap-2 mt-0.5">
          {entry.cefrLevel && <CefrBadge level={entry.cefrLevel} size="sm" />}
        </div>
      </div>

      {/* Metric */}
      <span className="text-lg font-bold shrink-0" style={{ color: "#FF4438" }}>
        {entry.metricValue}{" "}
        <span className="text-base font-normal" style={{ color: "#515164" }}>
          {entry.metricLabel}
        </span>
      </span>
    </div>
  );
}

// ── Main Page ───────────────────────────────────────────────

export default function LeaderboardPage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const initialCategory = (searchParams.get("category") as LeaderboardCategory) || "speakers";
  const initialPeriod = (searchParams.get("period") as LeaderboardPeriod) || "weekly";

  const [category, setCategory] = useState<LeaderboardCategory>(initialCategory);
  const [period, setPeriod] = useState<LeaderboardPeriod>(initialPeriod);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [userEntry, setUserEntry] = useState<LeaderboardEntry | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // Get current user on mount
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data?.user?.id ?? null);
    });
  }, []);

  // Sync URL params
  const updateUrl = useCallback(
    (newCategory: LeaderboardCategory, newPeriod: LeaderboardPeriod) => {
      const params = new URLSearchParams();
      params.set("category", newCategory);
      params.set("period", newPeriod);
      router.replace(`/leaderboard?${params.toString()}`, { scroll: false });
    },
    [router]
  );

  // Fetch leaderboard data
  useEffect(() => {
    let cancelled = false;

    const fetchData = async () => {
      setLoading(true);

      const fetcher = CATEGORY_FETCHERS[category];
      const data = await fetcher(period, 10);

      if (cancelled) return;

      setEntries(data);

      // Fetch current user rank
      if (currentUserId) {
        const rank = await getUserRank(currentUserId, category, period);
        if (!cancelled) {
          setUserEntry(rank);
        }
      }

      setLoading(false);
    };

    fetchData();

    return () => {
      cancelled = true;
    };
  }, [category, period, currentUserId]);

  const handleCategoryChange = (newCategory: LeaderboardCategory) => {
    setCategory(newCategory);
    updateUrl(newCategory, period);
  };

  const handlePeriodChange = (newPeriod: LeaderboardPeriod) => {
    setPeriod(newPeriod);
    updateUrl(category, newPeriod);
  };

  const topThree = entries.slice(0, 3);
  const restEntries = entries.slice(3);

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#F5F6F9" }}>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        {/* Page header */}
        <div className="mb-6 text-center">
          <h1 className="text-3xl font-bold mb-1" style={{ color: "#313140" }}>
            Leaderboard
          </h1>
          <p className="text-base" style={{ color: "#515164" }}>
            See who&apos;s leading the community this {period === "weekly" ? "week" : "month"}
          </p>
        </div>

        {/* Period toggle */}
        <div className="flex justify-center mb-6">
          <div
            className="inline-flex rounded-xl p-1"
            style={{ backgroundColor: "#FFFFFF", border: "1px solid #E5E8ED" }}
          >
            {(["weekly", "monthly"] as const).map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => handlePeriodChange(p)}
                className="px-6 py-2.5 rounded-lg text-base font-medium transition-colors"
                style={{
                  backgroundColor: period === p ? "#FF4438" : "transparent",
                  color: period === p ? "#FFFFFF" : "#515164",
                }}
              >
                {p === "weekly" ? "Weekly" : "Monthly"}
              </button>
            ))}
          </div>
        </div>

        {/* Category tabs */}
        <div className="flex gap-2 overflow-x-auto pb-1 mb-6 scrollbar-hide">
          {CATEGORIES.map((cat) => {
            const isActive = category === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => handleCategoryChange(cat.key)}
                className="shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl text-base font-medium border transition-colors"
                style={{
                  backgroundColor: isActive ? "#FF4438" : "#FFFFFF",
                  color: isActive ? "#FFFFFF" : "#515164",
                  borderColor: isActive ? "#FF4438" : "#E5E8ED",
                }}
              >
                <span style={{ color: isActive ? "#FFFFFF" : "#515164" }}>
                  {cat.icon}
                </span>
                {cat.label}
              </button>
            );
          })}
        </div>

        {/* Content */}
        {loading ? (
          <>
            <PodiumSkeleton />
            <ListSkeleton />
          </>
        ) : entries.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div
              className="w-24 h-24 rounded-full bg-white border border-[#E5E8ED] flex items-center justify-center mb-5"
            >
              <svg
                className="w-10 h-10"
                fill="none"
                stroke="#515164"
                strokeWidth={1.5}
                viewBox="0 0 24 24"
                opacity={0.4}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4-4v-2m16 0l-4-4m4 4l-4 4"
                />
              </svg>
            </div>
            <h2 className="text-xl font-semibold mb-2" style={{ color: "#313140" }}>
              No leaderboard data yet
            </h2>
            <p className="text-base max-w-md" style={{ color: "#515164" }}>
              Start practicing with other members to appear on the leaderboard!
            </p>
          </div>
        ) : (
          <>
            {/* Podium — top 3 */}
            <PodiumSection entries={topThree} />

            {/* Current user rank */}
            {userEntry && <UserRankCard entry={userEntry} />}

            {/* Remaining entries #4-#10 */}
            {restEntries.length > 0 && (
              <div className="space-y-3">
                {restEntries.map((entry) => (
                  <LeaderboardRow key={entry.userId} entry={entry} />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer */}
      <footer className="py-6 text-center">
        <p className="text-base" style={{ color: "#515164" }}>
          &copy; 2026 &middot; All rights reserved
        </p>
      </footer>
    </div>
  );
}
