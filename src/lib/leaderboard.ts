import { createClient } from "@/lib/supabase-browser";
import type { CefrLevel, Profile, Conversation, Review } from "@/types/database";

export type LeaderboardCategory = "speakers" | "helpful" | "streak" | "rising";
export type LeaderboardPeriod = "weekly" | "monthly";

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  displayName: string;
  avatarUrl: string | null;
  cefrLevel: CefrLevel | null;
  metricValue: number;
  metricLabel: string;
}

function periodStartDate(period: LeaderboardPeriod): string {
  const now = new Date();
  if (period === "weekly") {
    now.setDate(now.getDate() - 7);
  } else {
    now.setDate(now.getDate() - 30);
  }
  return now.toISOString();
}

/**
 * Top Speakers — ranked by number of completed conversations in the period.
 */
export async function getTopSpeakers(
  period: LeaderboardPeriod,
  limit = 10
): Promise<LeaderboardEntry[]> {
  const supabase = createClient();
  const since = periodStartDate(period);

  const { data: conversations } = await supabase
    .from("conversations")
    .select("*")
    .eq("status", "completed")
    .gte("created_at", since) as { data: Conversation[] | null };

  if (!conversations || conversations.length === 0) {
    return buildFallbackFromProfiles("total_calls", "calls", limit);
  }

  // Count calls per user (both as caller and callee)
  const callCounts = new Map<string, number>();
  for (const conv of conversations) {
    callCounts.set(conv.caller_id, (callCounts.get(conv.caller_id) ?? 0) + 1);
    callCounts.set(conv.callee_id, (callCounts.get(conv.callee_id) ?? 0) + 1);
  }

  const sorted = [...callCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);

  const userIds = sorted.map(([id]) => id);
  const profileMap = await fetchProfileMap(userIds);

  return sorted.map(([userId, count], index) => {
    const profile = profileMap.get(userId);
    return {
      rank: index + 1,
      userId,
      displayName: profile?.display_name ?? "Unknown",
      avatarUrl: profile?.avatar_url ?? null,
      cefrLevel: profile?.cefr_level ?? null,
      metricValue: count,
      metricLabel: "calls",
    };
  });
}

/**
 * Most Helpful — ranked by average review rating (min 1 review).
 */
export async function getMostHelpful(
  period: LeaderboardPeriod,
  limit = 10
): Promise<LeaderboardEntry[]> {
  const supabase = createClient();
  const since = periodStartDate(period);

  const { data: reviews } = await supabase
    .from("reviews")
    .select("*")
    .gte("created_at", since) as { data: Review[] | null };

  if (!reviews || reviews.length === 0) {
    return buildFallbackFromProfiles("rating_avg", "avg rating", limit);
  }

  // Aggregate ratings per reviewee
  const ratingMap = new Map<string, { total: number; count: number }>();
  for (const review of reviews) {
    const existing = ratingMap.get(review.reviewee_id) ?? { total: 0, count: 0 };
    existing.total += review.rating;
    existing.count += 1;
    ratingMap.set(review.reviewee_id, existing);
  }

  const sorted = [...ratingMap.entries()]
    .map(([userId, stats]) => ({
      userId,
      avg: stats.total / stats.count,
    }))
    .sort((a, b) => b.avg - a.avg)
    .slice(0, limit);

  const userIds = sorted.map((s) => s.userId);
  const profileMap = await fetchProfileMap(userIds);

  return sorted.map((entry, index) => {
    const profile = profileMap.get(entry.userId);
    return {
      rank: index + 1,
      userId: entry.userId,
      displayName: profile?.display_name ?? "Unknown",
      avatarUrl: profile?.avatar_url ?? null,
      cefrLevel: profile?.cefr_level ?? null,
      metricValue: Math.round(entry.avg * 10) / 10,
      metricLabel: "avg rating",
    };
  });
}

/**
 * Streak Champions — ranked by total_calls as a proxy for streak
 * (real streak data would come from a dedicated table/column).
 */
export async function getStreakChampions(
  _period: LeaderboardPeriod,
  limit = 10
): Promise<LeaderboardEntry[]> {
  return buildFallbackFromProfiles("total_calls", "day streak", limit);
}

/**
 * Rising Stars — newest members with the most calls.
 */
export async function getRisingStars(
  period: LeaderboardPeriod,
  limit = 10
): Promise<LeaderboardEntry[]> {
  const supabase = createClient();
  const since = periodStartDate(period);

  const { data: profiles } = await supabase
    .from("profiles")
    .select("*")
    .gte("created_at", since)
    .order("total_calls", { ascending: false })
    .limit(limit) as { data: Profile[] | null };

  if (!profiles || profiles.length === 0) {
    return buildFallbackFromProfiles("total_calls", "calls", limit);
  }

  return profiles.map((profile, index) => ({
    rank: index + 1,
    userId: profile.user_id,
    displayName: profile.display_name ?? "Unknown",
    avatarUrl: profile.avatar_url ?? null,
    cefrLevel: profile.cefr_level ?? null,
    metricValue: profile.total_calls ?? 0,
    metricLabel: "calls",
  }));
}

/**
 * Get current user's rank in a given category.
 */
export async function getUserRank(
  userId: string,
  category: LeaderboardCategory,
  period: LeaderboardPeriod
): Promise<LeaderboardEntry | null> {
  const fetchFn = CATEGORY_FETCHERS[category];
  // Fetch a larger list to find the user
  const entries = await fetchFn(period, 50);
  const userEntry = entries.find((e) => e.userId === userId);

  if (userEntry) return userEntry;

  // User not in top 50 — build a fallback entry
  const supabase = createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .single() as { data: Profile | null };

  if (!profile) return null;

  return {
    rank: 0, // unknown rank
    userId: profile.user_id,
    displayName: profile.display_name ?? "Unknown",
    avatarUrl: profile.avatar_url ?? null,
    cefrLevel: profile.cefr_level ?? null,
    metricValue: category === "helpful"
      ? (profile.rating_avg ?? 0)
      : (profile.total_calls ?? 0),
    metricLabel: category === "helpful" ? "avg rating" : "calls",
  };
}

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

async function fetchProfileMap(
  userIds: string[]
): Promise<Map<string, { display_name: string | null; avatar_url: string | null; cefr_level: CefrLevel | null }>> {
  if (userIds.length === 0) return new Map();

  const supabase = createClient();
  const { data } = await supabase
    .from("profiles")
    .select("*")
    .in("user_id", userIds) as { data: Profile[] | null };

  const map = new Map<string, { display_name: string | null; avatar_url: string | null; cefr_level: CefrLevel | null }>();
  for (const profile of data ?? []) {
    map.set(profile.user_id, {
      display_name: profile.display_name,
      avatar_url: profile.avatar_url,
      cefr_level: profile.cefr_level,
    });
  }
  return map;
}

async function buildFallbackFromProfiles(
  orderBy: "total_calls" | "rating_avg",
  metricLabel: string,
  limit: number
): Promise<LeaderboardEntry[]> {
  const supabase = createClient();
  const { data: profiles } = await supabase
    .from("profiles")
    .select("*")
    .order(orderBy, { ascending: false })
    .limit(limit) as { data: Profile[] | null };

  if (!profiles) return [];

  return profiles.map((profile, index) => ({
    rank: index + 1,
    userId: profile.user_id,
    displayName: profile.display_name ?? "Unknown",
    avatarUrl: profile.avatar_url ?? null,
    cefrLevel: profile.cefr_level ?? null,
    metricValue: orderBy === "rating_avg"
      ? Math.round((profile.rating_avg ?? 0) * 10) / 10
      : (profile.total_calls ?? 0),
    metricLabel,
  }));
}
