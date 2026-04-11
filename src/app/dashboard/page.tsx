import { createClient } from "@/lib/supabase-server";
import { getDashboardData, getNewWordsThisWeek } from "@/lib/analytics";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import type { CefrLevel } from "@/types/database";
import { WeeklyActivityChart } from "./WeeklyActivityChart";
import { MonthlyProgressChart } from "./MonthlyProgressChart";
import { VocabularyGrowthChart } from "./VocabularyGrowthChart";
import { TopicDistributionChart } from "./TopicDistributionChart";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Track your English learning progress",
};

const CEFR_COLORS: Record<CefrLevel, string> = {
  A1: "#22c55e",
  A2: "#84cc16",
  B1: "#eab308",
  B2: "#f97316",
  C1: "#ef4444",
  C2: "#a855f7",
};

const CEFR_NUMERIC: Record<CefrLevel, number> = {
  A1: 1, A2: 2, B1: 3, B2: 4, C1: 5, C2: 6,
};

const BADGE_ICONS: Record<string, string> = {
  phone: "📞",
  "phone-forwarded": "📱",
  trophy: "🏆",
  "book-open": "📖",
  library: "📚",
  star: "⭐",
  flame: "🔥",
  zap: "⚡",
};

const ACTIVITY_ICONS: Record<string, string> = {
  call: "📞",
  review: "⭐",
  vocabulary: "📝",
};

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const data = await getDashboardData(user.id);

  if (!data) {
    redirect("/login");
  }

  const newWordsThisWeek = await getNewWordsThisWeek(user.id);

  const memberSinceFormatted = new Date(data.memberSince).toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  // CEFR progress message
  let cefrProgressMessage = "";
  if (data.placementHistory.length >= 2) {
    const first = data.placementHistory[0];
    const last = data.placementHistory[data.placementHistory.length - 1];
    const firstNum = CEFR_NUMERIC[first.cefrResult];
    const lastNum = CEFR_NUMERIC[last.cefrResult];
    if (lastNum > firstNum) {
      cefrProgressMessage = `Your level improved from ${first.cefrResult} to ${last.cefrResult}!`;
    } else if (lastNum === firstNum) {
      cefrProgressMessage = `You're consistently at ${last.cefrResult}. Keep practicing!`;
    } else {
      cefrProgressMessage = `Currently at ${last.cefrResult}. Keep going!`;
    }
  } else if (data.placementHistory.length === 1) {
    cefrProgressMessage = `You started at ${data.placementHistory[0].cefrResult}. Take more tests to track progress!`;
  }

  const statCards = [
    {
      label: "Calls Completed",
      value: data.stats.totalCalls.toString(),
      icon: "📞",
      color: "#FF4438",
    },
    {
      label: "Minutes Practiced",
      value: data.stats.totalMinutes.toString(),
      icon: "⏱️",
      color: "#00B3BD",
    },
    {
      label: "Average Rating",
      value: data.stats.averageRating > 0 ? data.stats.averageRating.toFixed(1) : "—",
      icon: "⭐",
      color: "#EAB308",
    },
    {
      label: "Words Saved",
      value: data.stats.vocabularyCount.toString(),
      icon: "📚",
      color: "#A855F7",
    },
  ];

  const earnedBadges = data.streaks.badges.filter((b) => b.earned);
  const unearnedBadges = data.streaks.badges.filter((b) => !b.earned);

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#F5F6F9" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* ── Header Section ───────────────────────────────────────── */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2 flex-wrap">
            <h1 className="text-3xl font-bold" style={{ color: "#313140" }}>
              {data.displayName}
            </h1>
            {data.cefrLevel && (
              <span
                className="inline-block px-3 py-1 rounded-full text-base font-bold text-white"
                style={{ backgroundColor: CEFR_COLORS[data.cefrLevel] }}
              >
                {data.cefrLevel}
              </span>
            )}
          </div>
          <p className="text-lg" style={{ color: "#515164" }}>
            Member since {memberSinceFormatted}
          </p>
          <h2 className="text-2xl font-semibold mt-4" style={{ color: "#313140" }}>
            Your Learning Journey
          </h2>
        </div>

        {/* ── Stats Cards ──────────────────────────────────────────── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map((card) => (
            <div
              key={card.label}
              className="bg-white rounded-xl p-5 transition-shadow hover:shadow-md"
              style={{ border: "1px solid #E5E8ED" }}
            >
              <div className="flex items-center justify-between mb-3">
                <span className="text-2xl">{card.icon}</span>
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: card.color }}
                />
              </div>
              <div className="text-3xl font-bold" style={{ color: "#313140" }}>
                {card.value}
              </div>
              <div className="text-base mt-1" style={{ color: "#515164" }}>
                {card.label}
              </div>
            </div>
          ))}
        </div>

        {/* ── Row 1: Weekly Activity + Monthly Progress ─────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <div
            className="bg-white rounded-xl p-6"
            style={{ border: "1px solid #E5E8ED" }}
          >
            <h3 className="text-xl font-semibold mb-5" style={{ color: "#313140" }}>
              Weekly Activity
            </h3>
            <WeeklyActivityChart data={data.weeklyActivity} />
          </div>

          <div
            className="bg-white rounded-xl p-6"
            style={{ border: "1px solid #E5E8ED" }}
          >
            <h3 className="text-xl font-semibold mb-5" style={{ color: "#313140" }}>
              Monthly Progress
            </h3>
            <MonthlyProgressChart data={data.monthlyProgress} />
          </div>
        </div>

        {/* ── Row 2: CEFR Timeline + Topic Distribution ─────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* CEFR Progress Timeline */}
          <div
            className="bg-white rounded-xl p-6"
            style={{ border: "1px solid #E5E8ED" }}
          >
            <h3 className="text-xl font-semibold mb-2" style={{ color: "#313140" }}>
              CEFR Progress Timeline
            </h3>
            {cefrProgressMessage && (
              <p className="text-base mb-5" style={{ color: "#00B3BD", fontWeight: 600 }}>
                {cefrProgressMessage}
              </p>
            )}
            {data.placementHistory.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10">
                <span className="text-4xl mb-3">📝</span>
                <p className="text-lg" style={{ color: "#515164" }}>
                  No placement tests yet
                </p>
                <a
                  href="/placement-test"
                  className="mt-3 px-5 py-2.5 rounded-lg text-white text-base font-medium transition-colors"
                  style={{ backgroundColor: "#FF4438" }}
                >
                  Take Your First Test
                </a>
              </div>
            ) : (
              <div className="relative">
                {/* Timeline line */}
                <div
                  className="absolute left-5 top-0 bottom-0 w-0.5"
                  style={{ backgroundColor: "#E5E8ED" }}
                />
                <div className="space-y-6">
                  {data.placementHistory.map((test, index) => {
                    const dateFormatted = new Date(test.takenAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    });
                    return (
                      <div key={index} className="flex items-start gap-4 relative">
                        {/* Timeline dot */}
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center text-white text-base font-bold shrink-0 z-10"
                          style={{ backgroundColor: CEFR_COLORS[test.cefrResult] }}
                        >
                          {test.cefrResult}
                        </div>
                        <div className="pt-1">
                          <p className="text-base font-medium" style={{ color: "#313140" }}>
                            Level {test.cefrResult} — Score: {test.score}%
                          </p>
                          <p className="text-base" style={{ color: "#515164" }}>
                            {dateFormatted}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Topic Distribution */}
          <div
            className="bg-white rounded-xl p-6"
            style={{ border: "1px solid #E5E8ED" }}
          >
            <h3 className="text-xl font-semibold mb-5" style={{ color: "#313140" }}>
              Topic Distribution
            </h3>
            <TopicDistributionChart data={data.topicDistribution} />
          </div>
        </div>

        {/* ── Row 3: Vocabulary Growth + Streaks ────────────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* Vocabulary Growth */}
          <div
            className="bg-white rounded-xl p-6"
            style={{ border: "1px solid #E5E8ED" }}
          >
            <div className="flex items-center justify-between mb-5">
              <h3 className="text-xl font-semibold" style={{ color: "#313140" }}>
                Vocabulary Growth
              </h3>
              <span
                className="px-3 py-1 rounded-full text-base font-semibold"
                style={{ backgroundColor: "#F0F9FF", color: "#00B3BD" }}
              >
                +{newWordsThisWeek} this week
              </span>
            </div>
            <VocabularyGrowthChart data={data.vocabularyGrowth} />
          </div>

          {/* Streaks & Achievements */}
          <div
            className="bg-white rounded-xl p-6"
            style={{ border: "1px solid #E5E8ED" }}
          >
            <h3 className="text-xl font-semibold mb-5" style={{ color: "#313140" }}>
              Streaks & Achievements
            </h3>

            {/* Streak counters */}
            <div className="flex gap-6 mb-6">
              <div className="flex-1 rounded-xl p-4" style={{ backgroundColor: "#FFF0EF" }}>
                <div className="text-3xl mb-1">🔥</div>
                <div className="text-2xl font-bold" style={{ color: "#FF4438" }}>
                  {data.streaks.currentStreak}
                </div>
                <div className="text-base" style={{ color: "#515164" }}>
                  Current Streak
                </div>
              </div>
              <div className="flex-1 rounded-xl p-4" style={{ backgroundColor: "#F0FDFA" }}>
                <div className="text-3xl mb-1">🏆</div>
                <div className="text-2xl font-bold" style={{ color: "#00B3BD" }}>
                  {data.streaks.longestStreak}
                </div>
                <div className="text-base" style={{ color: "#515164" }}>
                  Longest Streak
                </div>
              </div>
            </div>

            {/* Badges */}
            <div className="space-y-3">
              {earnedBadges.map((badge) => (
                <div
                  key={badge.id}
                  className="flex items-center gap-3 p-3 rounded-lg"
                  style={{ backgroundColor: "#F5F6F9" }}
                >
                  <span className="text-2xl">{BADGE_ICONS[badge.icon] ?? "🎖️"}</span>
                  <div>
                    <p className="text-base font-medium" style={{ color: "#313140" }}>
                      {badge.label}
                    </p>
                    <p className="text-base" style={{ color: "#515164" }}>
                      {badge.description}
                    </p>
                  </div>
                  <span
                    className="ml-auto text-base font-semibold"
                    style={{ color: "#22C55E" }}
                  >
                    Earned
                  </span>
                </div>
              ))}
              {unearnedBadges.map((badge) => (
                <div
                  key={badge.id}
                  className="flex items-center gap-3 p-3 rounded-lg opacity-50"
                  style={{ backgroundColor: "#F5F6F9" }}
                >
                  <span className="text-2xl grayscale">{BADGE_ICONS[badge.icon] ?? "🎖️"}</span>
                  <div>
                    <p className="text-base font-medium" style={{ color: "#313140" }}>
                      {badge.label}
                    </p>
                    <p className="text-base" style={{ color: "#515164" }}>
                      {badge.description}
                    </p>
                  </div>
                  <span
                    className="ml-auto text-base font-medium"
                    style={{ color: "#515164" }}
                  >
                    Locked
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Recent Activity Feed ──────────────────────────────────── */}
        <div
          className="bg-white rounded-xl p-6"
          style={{ border: "1px solid #E5E8ED" }}
        >
          <h3 className="text-xl font-semibold mb-5" style={{ color: "#313140" }}>
            Recent Activity
          </h3>
          {data.activityFeed.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10">
              <span className="text-4xl mb-3">📭</span>
              <p className="text-lg" style={{ color: "#515164" }}>
                No activity yet. Start a conversation to begin tracking!
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {data.activityFeed.map((item, index) => (
                <div
                  key={index}
                  className="flex items-center gap-4 p-3 rounded-lg transition-colors"
                  style={{ backgroundColor: index % 2 === 0 ? "#FFFFFF" : "#F5F6F9" }}
                >
                  <span className="text-2xl shrink-0">
                    {ACTIVITY_ICONS[item.type] ?? "📌"}
                  </span>
                  <p className="text-base flex-1" style={{ color: "#313140" }}>
                    {item.description}
                  </p>
                  <span className="text-base shrink-0" style={{ color: "#515164" }}>
                    {item.timeAgo}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
