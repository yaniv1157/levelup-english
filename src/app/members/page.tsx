"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { createClient } from "@/lib/supabase-browser";
import type { Profile, CefrLevel } from "@/types/database";
import { MemberCard } from "@/components/MemberCard";
import { MemberCardSkeleton } from "@/components/ui/LoadingSkeleton";
import { usePresence } from "@/hooks/usePresence";

const CEFR_LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];
const PAGE_SIZE = 20;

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
    let cancelled = false;

    const doFetch = async () => {
      setLoading(true);

      const supabase = createClient();
      let query = supabase
        .from("profiles")
        .select("*")
        .order("is_online", { ascending: false })
        .order("rating_avg", { ascending: false })
        .range(0, PAGE_SIZE - 1);

      if (selectedLevel) {
        query = query.eq("cefr_level", selectedLevel);
      }

      if (onlineOnly) {
        query = query.eq("is_online", true);
      }

      if (searchQuery.trim()) {
        query = query.ilike("display_name", `%${searchQuery.trim()}%`);
      }

      if (currentUserId) {
        query = query.neq("user_id", currentUserId);
      }

      const { data, error } = await query;

      if (cancelled) return;

      if (error) {
        console.error("Failed to fetch profiles:", error);
        setLoading(false);
        return;
      }

      const fetched = data ?? [];
      setHasMore(fetched.length === PAGE_SIZE);
      setProfiles(fetched);
      setLoading(false);
    };

    doFetch();

    return () => {
      cancelled = true;
    };
  }, [selectedLevel, onlineOnly, searchQuery, currentUserId]);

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
    <div className="min-h-screen bg-[#F5F6F9]">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        {/* Page header */}
        <div className="mb-6 text-center">
          <h1 className="text-3xl font-bold text-[#313140] mb-1">
            Find Practice Partners
          </h1>
          <p className="text-base text-[#515164]">
            Connect with English learners at your level
          </p>
        </div>

        {/* Search bar */}
        <div className="mb-5">
          <div className="relative">
            <svg
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-[#515164]"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
              />
            </svg>
            <input
              type="text"
              placeholder="Search by name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-11 pr-4 py-3 rounded-xl border border-[#E5E8ED] bg-white text-[#313140] text-base placeholder:text-[#515164]/60 focus:outline-none focus:ring-2 focus:ring-[#FF4438]/20 focus:border-[#FF4438] transition-colors"
            />
          </div>
        </div>

        {/* Filter bar */}
        <div className="flex flex-col sm:flex-row sm:items-center gap-4 mb-6">
          {/* CEFR filter chips */}
          <div className="flex gap-2 overflow-x-auto pb-1 sm:pb-0 scrollbar-hide">
            <button
              type="button"
              onClick={() => setSelectedLevel(null)}
              className={`shrink-0 h-9 px-4 rounded-[27px] text-sm font-medium border transition-colors ${
                selectedLevel === null
                  ? "bg-[#FF4438] text-white border-[#FF4438]"
                  : "text-[#515164] border-[#E5E8ED] bg-white hover:border-[#FF4438]/40"
              }`}
            >
              All Levels
            </button>
            {CEFR_LEVELS.map((level) => (
              <button
                key={level}
                type="button"
                onClick={() => setSelectedLevel(level)}
                className={`shrink-0 h-9 px-4 rounded-[27px] text-sm font-medium border transition-colors ${
                  selectedLevel === level
                    ? "bg-[#FF4438] text-white border-[#FF4438]"
                    : "text-[#515164] border-[#E5E8ED] bg-white hover:border-[#FF4438]/40"
                }`}
              >
                {level}
              </button>
            ))}
          </div>

          {/* Online toggle */}
          <div className="flex items-center gap-2.5 sm:ml-auto">
            <span className="text-sm font-medium text-[#515164]">Online Now</span>
            <button
              type="button"
              role="switch"
              aria-checked={onlineOnly}
              aria-label="Filter online members only"
              title="Toggle online filter"
              onClick={() => setOnlineOnly((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#FF4438]/20 ${
                onlineOnly ? "bg-[#22C55E]" : "bg-[#E5E8ED]"
              }`}
            >
              <span
                className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transform transition-transform duration-200 mt-0.5 ${
                  onlineOnly ? "translate-x-[22px]" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>
        </div>

        {/* Members list — single column */}
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }, (_, i) => (
              <MemberCardSkeleton key={i} />
            ))}
          </div>
        ) : profiles.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="w-24 h-24 rounded-full bg-white border border-[#E5E8ED] flex items-center justify-center mb-5">
              <svg className="w-10 h-10 text-[#515164]/40" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-[#313140] mb-2">
              No members found{selectedLevel ? ` at ${selectedLevel} level` : ""}
            </h2>
            <p className="text-base text-[#515164] max-w-md">
              {onlineOnly
                ? "No one is online right now. Try turning off the online filter."
                : "Try adjusting your filters or check back later."}
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-3">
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
              <div className="space-y-3 mt-3">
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
