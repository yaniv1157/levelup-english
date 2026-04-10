"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase-browser";
import type { Profile, CefrLevel } from "@/types/database";
import { MemberCard } from "@/components/MemberCard";
import { MemberCardSkeleton } from "@/components/ui/LoadingSkeleton";
import { usePresence } from "@/hooks/usePresence";

const CEFR_LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
const PAGE_SIZE = 20;

const CEFR_TAB_COLORS: Record<CefrLevel, string> = {
  A1: "bg-cefr-a1 text-white",
  A2: "bg-cefr-a2 text-white",
  B1: "bg-cefr-b1 text-white",
  B2: "bg-cefr-b2 text-white",
  C1: "bg-cefr-c1 text-white",
  C2: "bg-cefr-c2 text-white",
};

const CEFR_TAB_INACTIVE: Record<CefrLevel, string> = {
  A1: "text-cefr-a1 border-cefr-a1 hover:bg-cefr-a1/10",
  A2: "text-cefr-a2 border-cefr-a2 hover:bg-cefr-a2/10",
  B1: "text-cefr-b1 border-cefr-b1 hover:bg-cefr-b1/10",
  B2: "text-cefr-b2 border-cefr-b2 hover:bg-cefr-b2/10",
  C1: "text-cefr-c1 border-cefr-c1 hover:bg-cefr-c1/10",
  C2: "text-cefr-c2 border-cefr-c2 hover:bg-cefr-c2/10",
};

export default function MembersPage() {
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [selectedLevel, setSelectedLevel] = useState<CefrLevel | null>(null);
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentCefrLevel, setCurrentCefrLevel] = useState<CefrLevel | null>(null);
  const observerRef = useRef<IntersectionObserver | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);

  const { onlineUserIds } = usePresence(currentUserId, currentCefrLevel);

  // Get current user on mount
  useEffect(() => {
    const supabase = createClient();
    supabase.auth.getUser().then(({ data }) => {
      const userId = data?.user?.id ?? null;
      setCurrentUserId(userId);

      if (userId) {
        supabase
          .from("profiles")
          .select("cefr_level")
          .eq("user_id", userId)
          .single()
          .then(({ data: profileData }) => {
            const profile = profileData as { cefr_level: CefrLevel | null } | null;
            setCurrentCefrLevel(profile?.cefr_level ?? null);
          });
      }
    });
  }, []);

  const fetchProfiles = useCallback(
    async (offset: number, append: boolean) => {
      if (append) {
        setLoadingMore(true);
      } else {
        setLoading(true);
      }

      const supabase = createClient();
      let query = supabase
        .from("profiles")
        .select("*")
        .order("is_online", { ascending: false })
        .order("rating_avg", { ascending: false })
        .range(offset, offset + PAGE_SIZE - 1);

      if (selectedLevel) {
        query = query.eq("cefr_level", selectedLevel);
      }

      if (onlineOnly) {
        query = query.eq("is_online", true);
      }

      if (searchQuery.trim()) {
        query = query.ilike("display_name", `%${searchQuery.trim()}%`);
      }

      // Exclude current user from results
      if (currentUserId) {
        query = query.neq("user_id", currentUserId);
      }

      const { data, error } = await query;

      if (error) {
        console.error("Failed to fetch profiles:", error);
        if (append) setLoadingMore(false);
        else setLoading(false);
        return;
      }

      const fetched = data ?? [];
      setHasMore(fetched.length === PAGE_SIZE);

      if (append) {
        setProfiles((prev) => [...prev, ...fetched]);
      } else {
        setProfiles(fetched);
      }

      if (append) setLoadingMore(false);
      else setLoading(false);
    },
    [selectedLevel, onlineOnly, searchQuery, currentUserId]
  );

  // Fetch on filter change
  useEffect(() => {
    fetchProfiles(0, false);
  }, [fetchProfiles]);

  // Infinite scroll observer
  useEffect(() => {
    if (observerRef.current) {
      observerRef.current.disconnect();
    }

    observerRef.current = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting && hasMore && !loading && !loadingMore) {
          fetchProfiles(profiles.length, true);
        }
      },
      { rootMargin: "200px" }
    );

    if (sentinelRef.current) {
      observerRef.current.observe(sentinelRef.current);
    }

    return () => {
      observerRef.current?.disconnect();
    };
  }, [hasMore, loading, loadingMore, profiles.length, fetchProfiles]);

  // Merge real-time presence with DB state
  const isUserOnline = (userId: string): boolean => {
    return onlineUserIds.includes(userId);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground mb-2">Members</h1>
          <p className="text-base text-muted">
            Find conversation partners at your level
          </p>
        </div>

        {/* Search bar */}
        <div className="mb-6">
          <input
            type="text"
            placeholder="Search by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full max-w-md px-4 py-3 rounded-xl border border-border bg-card text-foreground text-base placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
          />
        </div>

        {/* Filters row */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-8">
          {/* CEFR filter tabs */}
          <div className="flex gap-2 overflow-x-auto pb-2 sm:pb-0 scrollbar-hide">
            <button
              type="button"
              onClick={() => setSelectedLevel(null)}
              className={`shrink-0 px-4 py-2 rounded-full text-base font-medium border transition-colors ${
                selectedLevel === null
                  ? "bg-foreground text-background border-foreground"
                  : "text-muted border-border hover:bg-card-hover"
              }`}
            >
              All
            </button>
            {CEFR_LEVELS.map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setSelectedLevel(level)}
                className={`shrink-0 px-4 py-2 rounded-full text-base font-medium border transition-colors ${
                  selectedLevel === level
                    ? CEFR_TAB_COLORS[level]
                    : CEFR_TAB_INACTIVE[level]
                }`}
              >
                {level}
              </button>
            ))}
          </div>

          {/* Online toggle */}
          <div className="flex items-center gap-3 sm:ml-auto">
            <span className="text-base text-muted">Online now</span>
            <button
              type="button"
              role="switch"
              aria-checked={onlineOnly ? "true" : "false"}
              aria-label="Filter online members only"
              title="Toggle online filter"
              onClick={() => setOnlineOnly((prev) => !prev)}
              className={`relative inline-flex h-7 w-12 shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary/30 ${
                onlineOnly ? "bg-primary" : "bg-gray-300"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow transform transition-transform duration-200 mt-1 ${
                  onlineOnly ? "translate-x-6 ml-0.5" : "translate-x-1"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Members grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }, (_, i) => (
              <MemberCardSkeleton key={i} />
            ))}
          </div>
        ) : profiles.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="text-5xl mb-4">
              {onlineOnly ? "\uD83D\uDD34" : "\uD83D\uDC65"}
            </div>
            <h2 className="text-xl font-semibold text-foreground mb-2">
              No members found{selectedLevel ? ` at ${selectedLevel} level` : ""}
            </h2>
            <p className="text-base text-muted max-w-md">
              {onlineOnly
                ? "No one is online right now. Try turning off the online filter."
                : "Try adjusting your filters or check back later."}
            </p>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {profiles.map((profile) => (
                <MemberCard
                  key={profile.id}
                  profile={profile}
                  isOnline={isUserOnline(profile.user_id)}
                />
              ))}
            </div>

            {/* Loading more skeleton */}
            {loadingMore && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mt-6">
                {Array.from({ length: 3 }, (_, i) => (
                  <MemberCardSkeleton key={`loading-more-${i}`} />
                ))}
              </div>
            )}

            {/* Infinite scroll sentinel */}
            <div ref={sentinelRef} className="h-4" />
          </>
        )}
      </div>
    </div>
  );
}
