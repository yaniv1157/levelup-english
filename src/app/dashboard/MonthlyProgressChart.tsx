"use client";

import type { WeeklyCallCount } from "@/lib/analytics";

interface Props {
  data: WeeklyCallCount[];
}

export function MonthlyProgressChart({ data }: Props) {
  const maxCount = Math.max(...data.map((d) => d.count), 1);
  const totalCalls = data.reduce((sum, d) => sum + d.count, 0);

  // Determine trend
  const lastTwo = data.slice(-2);
  const trend = lastTwo.length === 2
    ? lastTwo[1].count > lastTwo[0].count
      ? "up"
      : lastTwo[1].count < lastTwo[0].count
        ? "down"
        : "flat"
    : "flat";

  const trendColor = trend === "up" ? "#22C55E" : trend === "down" ? "#EF4444" : "#515164";
  const trendIcon = trend === "up" ? "↑" : trend === "down" ? "↓" : "→";
  const trendLabel = trend === "up" ? "Improving" : trend === "down" ? "Declining" : "Steady";

  if (totalCalls === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10">
        <span className="text-4xl mb-3">📈</span>
        <p className="text-lg" style={{ color: "#515164" }}>
          No data for the last 4 weeks
        </p>
      </div>
    );
  }

  // CSS-based area chart using SVG
  const chartWidth = 400;
  const chartHeight = 160;
  const padding = 20;
  const usableWidth = chartWidth - padding * 2;
  const usableHeight = chartHeight - padding;

  const points = data.map((d, i) => ({
    x: padding + (i / (data.length - 1)) * usableWidth,
    y: chartHeight - padding - (d.count / maxCount) * usableHeight,
  }));

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${chartHeight - padding} L ${points[0].x} ${chartHeight - padding} Z`;

  return (
    <div>
      <div className="flex items-center gap-2 mb-4">
        <span
          className="text-base font-semibold"
          style={{ color: trendColor }}
        >
          {trendIcon} {trendLabel}
        </span>
      </div>
      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight + 30}`}
          className="w-full"
          style={{ height: "auto" }}
        >
          {/* Grid lines */}
          {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
            const y = chartHeight - padding - ratio * usableHeight;
            return (
              <line
                key={ratio}
                x1={padding}
                y1={y}
                x2={chartWidth - padding}
                y2={y}
                stroke="#E5E8ED"
                strokeWidth="1"
                strokeDasharray="4,4"
              />
            );
          })}

          {/* Area fill */}
          <path
            d={areaPath}
            fill="url(#areaGradient)"
          />

          {/* Gradient definition */}
          <defs>
            <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00B3BD" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#00B3BD" stopOpacity="0.05" />
            </linearGradient>
          </defs>

          {/* Line */}
          <path
            d={linePath}
            fill="none"
            stroke="#00B3BD"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Data points */}
          {points.map((p, i) => (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r="6" fill="white" stroke="#00B3BD" strokeWidth="3" />
              <text
                x={p.x}
                y={p.y - 12}
                textAnchor="middle"
                fill="#313140"
                fontSize="14"
                fontWeight="600"
              >
                {data[i].count}
              </text>
            </g>
          ))}

          {/* X-axis labels */}
          {data.map((d, i) => (
            <text
              key={i}
              x={points[i].x}
              y={chartHeight + 15}
              textAnchor="middle"
              fill="#515164"
              fontSize="13"
            >
              {d.weekLabel}
            </text>
          ))}
        </svg>
      </div>
    </div>
  );
}
