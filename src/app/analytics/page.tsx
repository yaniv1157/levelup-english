import { createClient } from "@/lib/supabase-server";
import type { CefrLevel, ArticleTopic, Profile, Conversation, Article } from "@/types/database";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Dashboard | LevelUp",
  description: "Platform analytics overview",
};

const CEFR_COLORS: Record<CefrLevel, string> = {
  A1: "#22c55e",
  A2: "#84cc16",
  B1: "#eab308",
  B2: "#f97316",
  C1: "#ef4444",
  C2: "#a855f7",
};

const CEFR_LEVELS: CefrLevel[] = ["A1", "A2", "B1", "B2", "C1", "C2"];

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

export default async function AnalyticsPage() {
  const supabase = await createClient();

  // Fetch all data in parallel
  const profilesResult = await supabase.from("profiles").select("id", { count: "exact", head: true });
  const onlineResult = await supabase.from("profiles").select("id", { count: "exact", head: true }).eq("is_online", true);
  const callsResult = await supabase.from("conversations").select("id", { count: "exact", head: true }).eq("status", "completed");
  const messagesCountResult = await supabase.from("messages").select("id", { count: "exact", head: true });
  const cefrResult = await supabase.from("profiles").select("*");
  const recentCallsResult = await supabase
    .from("conversations")
    .select("*")
    .eq("status", "completed")
    .gte("started_at", new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
    .order("started_at", { ascending: true });
  const articlesResult = await supabase.from("articles").select("*");
  const recentSignupsResult = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(10);

  const totalUsers = profilesResult.count ?? 0;
  const onlineNow = onlineResult.count ?? 0;
  const totalCalls = callsResult.count ?? 0;
  const totalMessages = messagesCountResult.count ?? 0;

  // Cast data to proper types
  const allProfiles = (cefrResult.data ?? []) as Profile[];
  const recentCalls = (recentCallsResult.data ?? []) as Conversation[];
  const allArticles = (articlesResult.data ?? []) as Article[];
  const recentSignups = (recentSignupsResult.data ?? []) as Profile[];

  // CEFR distribution
  const cefrCounts: Record<CefrLevel, number> = { A1: 0, A2: 0, B1: 0, B2: 0, C1: 0, C2: 0 };
  for (const profile of allProfiles) {
    const level = profile.cefr_level;
    if (level && level in cefrCounts) {
      cefrCounts[level]++;
    }
  }
  const maxCefrCount = Math.max(...Object.values(cefrCounts), 1);

  // Recent calls per day (last 7 days)
  const dailyCalls: { day: string; count: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const dayStr = date.toISOString().split("T")[0];
    const dayName = getDayName(date);
    const count = recentCalls.filter((c) => c.started_at?.startsWith(dayStr)).length;
    dailyCalls.push({ day: dayName, count });
  }
  const maxDailyCount = Math.max(...dailyCalls.map((d) => d.count), 1);

  // Top topics
  const topicCounts: Partial<Record<ArticleTopic, number>> = {};
  for (const article of allArticles) {
    const topic = article.topic;
    topicCounts[topic] = (topicCounts[topic] ?? 0) + 1;
  }
  const sortedTopics = Object.entries(topicCounts)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 8);
  const maxTopicCount = Math.max(...sortedTopics.map(([, c]) => c), 1);

  const statCards = [
    { label: "Total Users", value: totalUsers, icon: "👥" },
    { label: "Online Now", value: onlineNow, icon: "🟢" },
    { label: "Total Calls", value: totalCalls, icon: "📞" },
    { label: "Total Messages", value: totalMessages, icon: "💬" },
  ];

  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#F5F6F9" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold" style={{ color: "#313140" }}>
            Dashboard
          </h1>
          <p className="text-lg mt-1" style={{ color: "#515164" }}>
            Platform analytics overview
          </p>
        </div>

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {statCards.map((card) => (
            <div
              key={card.label}
              className="bg-white rounded-xl p-5"
              style={{ border: "1px solid #E5E8ED" }}
            >
              <div className="text-2xl mb-2">{card.icon}</div>
              <div className="text-3xl font-bold" style={{ color: "#313140" }}>
                {card.value.toLocaleString()}
              </div>
              <div className="text-base mt-1" style={{ color: "#515164" }}>
                {card.label}
              </div>
            </div>
          ))}
        </div>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {/* CEFR Distribution */}
          <div
            className="bg-white rounded-xl p-6"
            style={{ border: "1px solid #E5E8ED" }}
          >
            <h2 className="text-xl font-semibold mb-5" style={{ color: "#313140" }}>
              CEFR Level Distribution
            </h2>
            <div className="space-y-3">
              {CEFR_LEVELS.map((level) => {
                const count = cefrCounts[level];
                const percentage = totalUsers > 0 ? Math.round((count / totalUsers) * 100) : 0;
                const barWidth = maxCefrCount > 0 ? (count / maxCefrCount) * 100 : 0;
                return (
                  <div key={level} className="flex items-center gap-3">
                    <span
                      className="text-base font-semibold w-8 shrink-0"
                      style={{ color: CEFR_COLORS[level] }}
                    >
                      {level}
                    </span>
                    <div className="flex-1 h-8 rounded-md overflow-hidden" style={{ backgroundColor: "#F5F6F9" }}>
                      <div
                        className="h-full rounded-md transition-all"
                        style={{
                          width: `${barWidth}%`,
                          backgroundColor: CEFR_COLORS[level],
                          minWidth: count > 0 ? "4px" : "0",
                        }}
                      />
                    </div>
                    <span className="text-base shrink-0 w-20 text-right" style={{ color: "#515164" }}>
                      {count} ({percentage}%)
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Recent Activity */}
          <div
            className="bg-white rounded-xl p-6"
            style={{ border: "1px solid #E5E8ED" }}
          >
            <h2 className="text-xl font-semibold mb-5" style={{ color: "#313140" }}>
              Calls — Last 7 Days
            </h2>
            <div className="flex items-end justify-between gap-2" style={{ height: "200px" }}>
              {dailyCalls.map((day, index) => {
                const barHeight = maxDailyCount > 0 ? (day.count / maxDailyCount) * 160 : 0;
                return (
                  <div key={index} className="flex flex-col items-center flex-1 gap-2">
                    <span className="text-base font-medium" style={{ color: "#313140" }}>
                      {day.count}
                    </span>
                    <div className="w-full flex items-end" style={{ height: "160px" }}>
                      <div
                        className="w-full rounded-t-md transition-all"
                        style={{
                          height: `${Math.max(barHeight, day.count > 0 ? 4 : 0)}px`,
                          backgroundColor: "#FF4438",
                        }}
                      />
                    </div>
                    <span className="text-base" style={{ color: "#515164" }}>
                      {day.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Top Topics */}
          <div
            className="bg-white rounded-xl p-6"
            style={{ border: "1px solid #E5E8ED" }}
          >
            <h2 className="text-xl font-semibold mb-5" style={{ color: "#313140" }}>
              Top Article Topics
            </h2>
            {sortedTopics.length === 0 ? (
              <p className="text-base" style={{ color: "#515164" }}>
                No articles yet.
              </p>
            ) : (
              <div className="space-y-3">
                {sortedTopics.map(([topic, count], index) => {
                  const barWidth = (count / maxTopicCount) * 100;
                  return (
                    <div key={topic} className="flex items-center gap-3">
                      <span className="text-base w-6 shrink-0 font-medium" style={{ color: "#515164" }}>
                        {index + 1}.
                      </span>
                      <span className="text-base w-24 shrink-0 font-medium" style={{ color: "#313140" }}>
                        {TOPIC_LABELS[topic as ArticleTopic] ?? topic}
                      </span>
                      <div className="flex-1 h-7 rounded-md overflow-hidden" style={{ backgroundColor: "#F5F6F9" }}>
                        <div
                          className="h-full rounded-md"
                          style={{
                            width: `${barWidth}%`,
                            backgroundColor: "#00B3BD",
                            minWidth: count > 0 ? "4px" : "0",
                          }}
                        />
                      </div>
                      <span className="text-base shrink-0 w-10 text-right font-medium" style={{ color: "#515164" }}>
                        {count}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Recent Signups */}
          <div
            className="bg-white rounded-xl p-6"
            style={{ border: "1px solid #E5E8ED" }}
          >
            <h2 className="text-xl font-semibold mb-5" style={{ color: "#313140" }}>
              Recent Signups
            </h2>
            {recentSignups.length === 0 ? (
              <p className="text-base" style={{ color: "#515164" }}>
                No users yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr style={{ borderBottom: "2px solid #E5E8ED" }}>
                      <th className="text-left text-base font-semibold py-3 pr-4" style={{ color: "#515164" }}>
                        #
                      </th>
                      <th className="text-left text-base font-semibold py-3 pr-4" style={{ color: "#515164" }}>
                        Name
                      </th>
                      <th className="text-left text-base font-semibold py-3 pr-4" style={{ color: "#515164" }}>
                        Level
                      </th>
                      <th className="text-left text-base font-semibold py-3" style={{ color: "#515164" }}>
                        Joined
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentSignups.map((user, index) => (
                      <tr
                        key={index}
                        style={{
                          backgroundColor: index % 2 === 0 ? "#FFFFFF" : "#F5F6F9",
                          borderBottom: "1px solid #E5E8ED",
                        }}
                      >
                        <td className="text-base py-3 pr-4" style={{ color: "#515164" }}>
                          {index + 1}
                        </td>
                        <td className="text-base py-3 pr-4 font-medium" style={{ color: "#313140" }}>
                          {user.display_name ?? "Anonymous"}
                        </td>
                        <td className="py-3 pr-4">
                          {user.cefr_level ? (
                            <span
                              className="inline-block px-2 py-0.5 rounded text-base font-semibold text-white"
                              style={{
                                backgroundColor: CEFR_COLORS[user.cefr_level as CefrLevel] ?? "#515164",
                              }}
                            >
                              {user.cefr_level}
                            </span>
                          ) : (
                            <span className="text-base" style={{ color: "#515164" }}>
                              —
                            </span>
                          )}
                        </td>
                        <td className="text-base py-3" style={{ color: "#515164" }}>
                          {timeAgo(user.created_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
