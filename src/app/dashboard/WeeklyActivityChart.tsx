"use client";

import type { DailyCallCount } from "@/lib/analytics";

interface Props {
  data: DailyCallCount[];
}

export function WeeklyActivityChart({ data }: Props) {
  const maxCount = Math.max(...data.map((d) => d.count), 1);
  const totalCalls = data.reduce((sum, d) => sum + d.count, 0);

  if (totalCalls === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10">
        <span className="text-4xl mb-3">📊</span>
        <p className="text-lg" style={{ color: "#515164" }}>
          No calls this week yet
        </p>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-end justify-between gap-2" style={{ height: "200px" }}>
        {data.map((day, index) => {
          const barHeight = maxCount > 0 ? (day.count / maxCount) * 160 : 0;
          return (
            <div key={index} className="flex flex-col items-center flex-1 gap-2">
              <span className="text-base font-medium" style={{ color: "#313140" }}>
                {day.count > 0 ? day.count : ""}
              </span>
              <div className="w-full flex items-end" style={{ height: "160px" }}>
                <div
                  className="w-full rounded-t-md"
                  style={{
                    height: `${Math.max(barHeight, day.count > 0 ? 8 : 2)}px`,
                    backgroundColor: day.count > 0 ? "#FF4438" : "#E5E8ED",
                    transition: "height 0.5s ease",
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
      <div className="mt-4 text-center">
        <span className="text-base" style={{ color: "#515164" }}>
          Total: <strong style={{ color: "#313140" }}>{totalCalls} calls</strong> this week
        </span>
      </div>
    </div>
  );
}
