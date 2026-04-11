import { createClient } from "@/lib/supabase-server";
import type {
  CefrLevel,
  ArticleTopic,
  Profile,
  Conversation,
  Review,
  PlacementTest,
  Article,
  VocabularyBankEntry,
} from "@/types/database";

// ── Types ──────────────────────────────────────────────────────────────────

export interface UserStats {
  totalCalls: number;
  totalMinutes: number;
  averageRating: number;
  vocabularyCount: number;
}

export interface DailyCallCount {
  day: string;
  date: string;
  count: number;
}

export interface WeeklyCallCount {
  weekLabel: string;
  count: number;
}

export interface PlacementTestEntry {
  cefrResult: CefrLevel;
  takenAt: string;
  score: number;
}

export interface TopicCount {
  topic: ArticleTopic;
  label: string;
  count: number;
}

export interface VocabularyGrowthPoint {
  date: string;
  cumulative: number;
}

export interface ActivityFeedItem {
  type: "call" | "review" | "vocabulary";
  description: string;
  timeAgo: string;
  timestamp: string;
}

export interface StreaksAndAchievements {
  currentStreak: number;
  longestStreak: number;
  badges: Badge[];
}

export interface Badge {
  id: string;
  label: string;
  icon: string;
  earned: boolean;
  description: string;
}

export interface DashboardData {
  displayName: string;
  cefrLevel: CefrLevel | null;
  memberSince: string;
  stats: UserStats;
  weeklyActivity: DailyCallCount[];
  monthlyProgress: WeeklyCallCount[];
  placementHistory: PlacementTestEntry[];
  topicDistribution: TopicCount[];
  vocabularyGrowth: VocabularyGrowthPoint[];
  activityFeed: ActivityFeedItem[];
  streaks: StreaksAndAchievements;
}

// ── Topic labels ───────────────────────────────────────────────────────────

const TOPIC_LABELS: Record<ArticleTopic, string> = {
  technology: "Technology",
  health: "Health",
  travel: "Travel",
  business: "Business",
  culture: "Culture",
  sports: "Sports",
  science: "Science",
  food: "Food",
  small_talk: "Small Talk",
  work_life: "Work Life",
  daily_life: "Daily Life",
};

// ── Helper: time ago ───────────────────────────────────────────────────────

function timeAgo(dateString: string): string {
  const now = new Date();
  const date = new Date(dateString);
  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMinutes / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMinutes < 1) return "just now";
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 30) return `${diffDays}d ago`;
  const diffMonths = Math.floor(diffDays / 30);
  return `${diffMonths}mo ago`;
}

function getDayName(date: Date): string {
  return date.toLocaleDateString("en-US", { weekday: "short" });
}

// ── Data fetching functions ────────────────────────────────────────────────

export async function getUserStats(userId: string): Promise<UserStats> {
  const supabase = await createClient();

  // Total completed calls (as caller or callee)
  const { count: callerCount } = await supabase
    .from("conversations")
    .select("id", { count: "exact", head: true })
    .eq("caller_id", userId)
    .eq("status", "completed");

  const { count: calleeCount } = await supabase
    .from("conversations")
    .select("id", { count: "exact", head: true })
    .eq("callee_id", userId)
    .eq("status", "completed");

  const totalCalls = (callerCount ?? 0) + (calleeCount ?? 0);

  // Total conversation minutes
  const { data: callerConvosRaw } = await supabase
    .from("conversations")
    .select("*")
    .eq("caller_id", userId)
    .eq("status", "completed");

  const { data: calleeConvosRaw } = await supabase
    .from("conversations")
    .select("*")
    .eq("callee_id", userId)
    .eq("status", "completed");

  const callerConvos = (callerConvosRaw ?? []) as Conversation[];
  const calleeConvos = (calleeConvosRaw ?? []) as Conversation[];
  const allConvos = [...callerConvos, ...calleeConvos];
  const totalSeconds = allConvos.reduce((sum, c) => sum + (c.duration_seconds ?? 0), 0);
  const totalMinutes = Math.round(totalSeconds / 60);

  // Average rating received
  const { data: reviewsRaw } = await supabase
    .from("reviews")
    .select("*")
    .eq("reviewee_id", userId);

  const reviews = (reviewsRaw ?? []) as Review[];
  const ratings = reviews.map((r) => r.rating);
  const averageRating = ratings.length > 0
    ? Math.round((ratings.reduce((a, b) => a + b, 0) / ratings.length) * 10) / 10
    : 0;

  // Vocabulary count
  const { count: vocabCount } = await supabase
    .from("vocabulary_bank")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  return {
    totalCalls,
    totalMinutes,
    averageRating,
    vocabularyCount: vocabCount ?? 0,
  };
}

export async function getWeeklyActivity(userId: string): Promise<DailyCallCount[]> {
  const supabase = await createClient();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const { data: callerRaw } = await supabase
    .from("conversations")
    .select("*")
    .eq("caller_id", userId)
    .eq("status", "completed")
    .gte("started_at", sevenDaysAgo);

  const { data: calleeRaw } = await supabase
    .from("conversations")
    .select("*")
    .eq("callee_id", userId)
    .eq("status", "completed")
    .gte("started_at", sevenDaysAgo);

  const allCalls = [
    ...((callerRaw ?? []) as Conversation[]),
    ...((calleeRaw ?? []) as Conversation[]),
  ];

  const dailyCalls: DailyCallCount[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const dayStr = date.toISOString().split("T")[0];
    const dayName = getDayName(date);
    const count = allCalls.filter((c) => c.started_at?.startsWith(dayStr)).length;
    dailyCalls.push({ day: dayName, date: dayStr, count });
  }

  return dailyCalls;
}

export async function getMonthlyProgress(userId: string): Promise<WeeklyCallCount[]> {
  const supabase = await createClient();
  const fourWeeksAgo = new Date(Date.now() - 28 * 24 * 60 * 60 * 1000).toISOString();

  const { data: callerRaw } = await supabase
    .from("conversations")
    .select("*")
    .eq("caller_id", userId)
    .eq("status", "completed")
    .gte("started_at", fourWeeksAgo);

  const { data: calleeRaw } = await supabase
    .from("conversations")
    .select("*")
    .eq("callee_id", userId)
    .eq("status", "completed")
    .gte("started_at", fourWeeksAgo);

  const allCalls = [
    ...((callerRaw ?? []) as Conversation[]),
    ...((calleeRaw ?? []) as Conversation[]),
  ];

  const weeks: WeeklyCallCount[] = [];
  for (let w = 3; w >= 0; w--) {
    const weekStart = new Date(Date.now() - (w + 1) * 7 * 24 * 60 * 60 * 1000);
    const weekEnd = new Date(Date.now() - w * 7 * 24 * 60 * 60 * 1000);
    const weekStartStr = weekStart.toISOString();
    const weekEndStr = weekEnd.toISOString();

    const count = allCalls.filter((c) => {
      const t = c.started_at ?? "";
      return t >= weekStartStr && t < weekEndStr;
    }).length;

    const label = `Week ${4 - w}`;
    weeks.push({ weekLabel: label, count });
  }

  return weeks;
}

export async function getPlacementHistory(userId: string): Promise<PlacementTestEntry[]> {
  const supabase = await createClient();

  const { data: raw } = await supabase
    .from("placement_tests")
    .select("*")
    .eq("user_id", userId)
    .order("taken_at", { ascending: true });

  const data = (raw ?? []) as PlacementTest[];

  return data.map((entry) => ({
    cefrResult: entry.cefr_result,
    takenAt: entry.taken_at,
    score: entry.score,
  }));
}

export async function getTopicDistribution(userId: string): Promise<TopicCount[]> {
  const supabase = await createClient();

  // Get all conversations with article_id for this user
  const { data: callerRaw } = await supabase
    .from("conversations")
    .select("*")
    .eq("caller_id", userId)
    .eq("status", "completed")
    .not("article_id", "is", null);

  const { data: calleeRaw } = await supabase
    .from("conversations")
    .select("*")
    .eq("callee_id", userId)
    .eq("status", "completed")
    .not("article_id", "is", null);

  const callerConvos = (callerRaw ?? []) as Conversation[];
  const calleeConvos = (calleeRaw ?? []) as Conversation[];

  const articleIds = [
    ...callerConvos.map((c) => c.article_id),
    ...calleeConvos.map((c) => c.article_id),
  ].filter(Boolean) as string[];

  if (articleIds.length === 0) return [];

  // Get unique article IDs and fetch their topics
  const uniqueIds = [...new Set(articleIds)];
  const { data: articlesRaw } = await supabase
    .from("articles")
    .select("*")
    .in("id", uniqueIds);

  const articles = (articlesRaw ?? []) as Article[];

  // Count topics (accounting for duplicates in articleIds)
  const articleTopicMap = new Map<string, ArticleTopic>();
  for (const article of articles) {
    articleTopicMap.set(article.id, article.topic);
  }

  const topicCounts: Partial<Record<ArticleTopic, number>> = {};
  for (const articleId of articleIds) {
    const topic = articleTopicMap.get(articleId);
    if (topic) {
      topicCounts[topic] = (topicCounts[topic] ?? 0) + 1;
    }
  }

  return Object.entries(topicCounts)
    .sort(([, a], [, b]) => b - a)
    .map(([topic, count]) => ({
      topic: topic as ArticleTopic,
      label: TOPIC_LABELS[topic as ArticleTopic] ?? topic,
      count,
    }));
}

export async function getVocabularyGrowth(userId: string): Promise<VocabularyGrowthPoint[]> {
  const supabase = await createClient();
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();

  // Get all vocab entries to calculate cumulative before the 30-day window
  const { count: beforeCount } = await supabase
    .from("vocabulary_bank")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .lt("created_at", thirtyDaysAgo);

  // Get vocab entries within the 30-day window
  const { data: recentRaw } = await supabase
    .from("vocabulary_bank")
    .select("*")
    .eq("user_id", userId)
    .gte("created_at", thirtyDaysAgo)
    .order("created_at", { ascending: true });

  const entries = (recentRaw ?? []) as VocabularyBankEntry[];
  const baseline = beforeCount ?? 0;

  const points: VocabularyGrowthPoint[] = [];
  let cumulative = baseline;

  for (let i = 29; i >= 0; i--) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const dayStr = date.toISOString().split("T")[0];
    const dayEntries = entries.filter((e) => e.created_at.startsWith(dayStr));
    cumulative += dayEntries.length;
    points.push({ date: dayStr, cumulative });
  }

  return points;
}

export async function getActivityFeed(userId: string): Promise<ActivityFeedItem[]> {
  const supabase = await createClient();
  const items: ActivityFeedItem[] = [];

  // Recent calls
  const { data: callerRaw } = await supabase
    .from("conversations")
    .select("*")
    .eq("caller_id", userId)
    .eq("status", "completed")
    .order("started_at", { ascending: false })
    .limit(5);

  const { data: calleeRaw } = await supabase
    .from("conversations")
    .select("*")
    .eq("callee_id", userId)
    .eq("status", "completed")
    .order("started_at", { ascending: false })
    .limit(5);

  const callerCalls = (callerRaw ?? []) as Conversation[];
  const calleeCalls = (calleeRaw ?? []) as Conversation[];

  for (const call of [...callerCalls, ...calleeCalls]) {
    const mins = Math.round((call.duration_seconds ?? 0) / 60);
    items.push({
      type: "call",
      description: `Completed a ${mins}-minute conversation`,
      timeAgo: timeAgo(call.started_at ?? ""),
      timestamp: call.started_at ?? "",
    });
  }

  // Recent reviews received
  const { data: reviewsRaw } = await supabase
    .from("reviews")
    .select("*")
    .eq("reviewee_id", userId)
    .order("created_at", { ascending: false })
    .limit(5);

  const reviews = (reviewsRaw ?? []) as Review[];
  for (const review of reviews) {
    items.push({
      type: "review",
      description: `Received a ${review.rating}-star rating`,
      timeAgo: timeAgo(review.created_at),
      timestamp: review.created_at,
    });
  }

  // Recent vocabulary additions
  const { data: vocabRaw } = await supabase
    .from("vocabulary_bank")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(5);

  const vocab = (vocabRaw ?? []) as VocabularyBankEntry[];
  for (const entry of vocab) {
    items.push({
      type: "vocabulary",
      description: `Added "${entry.word}" to vocabulary`,
      timeAgo: timeAgo(entry.created_at),
      timestamp: entry.created_at,
    });
  }

  // Sort by timestamp descending and take top 10
  items.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  return items.slice(0, 10);
}

export async function getStreaksAndAchievements(userId: string): Promise<StreaksAndAchievements> {
  const supabase = await createClient();

  // Get all completed call dates
  const { data: callerRaw } = await supabase
    .from("conversations")
    .select("*")
    .eq("caller_id", userId)
    .eq("status", "completed")
    .order("started_at", { ascending: true });

  const { data: calleeRaw } = await supabase
    .from("conversations")
    .select("*")
    .eq("callee_id", userId)
    .eq("status", "completed")
    .order("started_at", { ascending: true });

  const callerCalls = (callerRaw ?? []) as Conversation[];
  const calleeCalls = (calleeRaw ?? []) as Conversation[];

  const allDates = [...callerCalls, ...calleeCalls]
    .map((c) => c.started_at?.split("T")[0] ?? "")
    .filter(Boolean);

  const uniqueDays = [...new Set(allDates)].sort();

  // Calculate streaks
  let currentStreak = 0;
  let longestStreak = 0;
  let tempStreak = 0;

  const today = new Date().toISOString().split("T")[0];
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  for (let i = 0; i < uniqueDays.length; i++) {
    if (i === 0) {
      tempStreak = 1;
    } else {
      const prevDate = new Date(uniqueDays[i - 1]);
      const currDate = new Date(uniqueDays[i]);
      const diffDays = Math.round((currDate.getTime() - prevDate.getTime()) / (24 * 60 * 60 * 1000));

      if (diffDays === 1) {
        tempStreak++;
      } else {
        tempStreak = 1;
      }
    }
    longestStreak = Math.max(longestStreak, tempStreak);
  }

  // Current streak: check if the last activity day is today or yesterday
  const lastDay = uniqueDays[uniqueDays.length - 1];
  if (lastDay === today || lastDay === yesterday) {
    currentStreak = 1;
    for (let i = uniqueDays.length - 2; i >= 0; i--) {
      const currDate = new Date(uniqueDays[i + 1]);
      const prevDate = new Date(uniqueDays[i]);
      const diffDays = Math.round((currDate.getTime() - prevDate.getTime()) / (24 * 60 * 60 * 1000));
      if (diffDays === 1) {
        currentStreak++;
      } else {
        break;
      }
    }
  }

  // Fetch stats for badges
  const totalCalls = allDates.length;

  const { count: vocabCount } = await supabase
    .from("vocabulary_bank")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  const { data: reviewsRaw } = await supabase
    .from("reviews")
    .select("*")
    .eq("reviewee_id", userId);

  const reviews = (reviewsRaw ?? []) as Review[];
  const hasFiveStar = reviews.some((r) => r.rating === 5);
  const vocabulary = vocabCount ?? 0;

  const badges: Badge[] = [
    {
      id: "first_call",
      label: "First Call",
      icon: "phone",
      earned: totalCalls >= 1,
      description: "Complete your first conversation",
    },
    {
      id: "ten_calls",
      label: "10 Calls",
      icon: "phone-forwarded",
      earned: totalCalls >= 10,
      description: "Complete 10 conversations",
    },
    {
      id: "twenty_five_calls",
      label: "25 Calls",
      icon: "trophy",
      earned: totalCalls >= 25,
      description: "Complete 25 conversations",
    },
    {
      id: "fifty_words",
      label: "50 Words",
      icon: "book-open",
      earned: vocabulary >= 50,
      description: "Save 50 words to your vocabulary",
    },
    {
      id: "hundred_words",
      label: "100 Words",
      icon: "library",
      earned: vocabulary >= 100,
      description: "Save 100 words to your vocabulary",
    },
    {
      id: "five_star",
      label: "5-Star Rating",
      icon: "star",
      earned: hasFiveStar,
      description: "Receive a 5-star rating",
    },
    {
      id: "week_streak",
      label: "7-Day Streak",
      icon: "flame",
      earned: longestStreak >= 7,
      description: "Practice 7 days in a row",
    },
    {
      id: "month_streak",
      label: "30-Day Streak",
      icon: "zap",
      earned: longestStreak >= 30,
      description: "Practice 30 days in a row",
    },
  ];

  return { currentStreak, longestStreak, badges };
}

export async function getNewWordsThisWeek(userId: string): Promise<number> {
  const supabase = await createClient();
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  const { count } = await supabase
    .from("vocabulary_bank")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .gte("created_at", oneWeekAgo);

  return count ?? 0;
}

export async function getDashboardData(userId: string): Promise<DashboardData | null> {
  const supabase = await createClient();

  // Get profile
  const { data: profileRaw } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .single();

  const profile = profileRaw as Profile | null;

  if (!profile) return null;

  // Fetch all data in parallel
  const [
    stats,
    weeklyActivity,
    monthlyProgress,
    placementHistory,
    topicDistribution,
    vocabularyGrowth,
    activityFeed,
    streaks,
  ] = await Promise.all([
    getUserStats(userId),
    getWeeklyActivity(userId),
    getMonthlyProgress(userId),
    getPlacementHistory(userId),
    getTopicDistribution(userId),
    getVocabularyGrowth(userId),
    getActivityFeed(userId),
    getStreaksAndAchievements(userId),
  ]);

  return {
    displayName: profile.display_name ?? "User",
    cefrLevel: profile.cefr_level,
    memberSince: profile.created_at,
    stats,
    weeklyActivity,
    monthlyProgress,
    placementHistory,
    topicDistribution,
    vocabularyGrowth,
    activityFeed,
    streaks,
  };
}
