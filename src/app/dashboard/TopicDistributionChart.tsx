"use client";

import type { TopicCount } from "@/lib/analytics";

interface Props {
  data: TopicCount[];
}

const TOPIC_COLORS = [
  "#FF4438",
  "#00B3BD",
  "#A855F7",
  "#EAB308",
  "#22C55E",
  "#F97316",
  "#3B82F6",
  "#EC4899",
  "#14B8A6",
  "#8B5CF6",
  "#F43F5E",
];

export function TopicDistributionChart({ data }: Props) {
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10">
        <span className="text-4xl mb-3">💬</span>
        <p className="text-lg" style={{ color: "#515164" }}>
          No topic data yet. Start conversations with articles!
        </p>
      </div>
    );
  }

  const maxCount = Math.max(...data.map((d) => d.count), 1);
  const total = data.reduce((sum, d) => sum + d.count, 0);

  return (
    <div className="space-y-3">
      {data.map((item, index) => {
        const barWidth = (item.count / maxCount) * 100;
        const percentage = total > 0 ? Math.round((item.count / total) * 100) : 0;
        const color = TOPIC_COLORS[index % TOPIC_COLORS.length];

        return (
          <div key={item.topic} className="flex items-center gap-3">
            <span
              className="text-base w-24 shrink-0 font-medium truncate"
              style={{ color: "#313140" }}
            >
              {item.label}
            </span>
            <div
              className="flex-1 h-7 rounded-md overflow-hidden"
              style={{ backgroundColor: "#F5F6F9" }}
            >
              <div
                className="h-full rounded-md"
                style={{
                  width: `${barWidth}%`,
                  backgroundColor: color,
                  minWidth: item.count > 0 ? "4px" : "0",
                  transition: "width 0.5s ease",
                }}
              />
            </div>
            <span
              className="text-base shrink-0 w-16 text-right font-medium"
              style={{ color: "#515164" }}
            >
              {item.count} ({percentage}%)
            </span>
          </div>
        );
      })}
    </div>
  );
}
