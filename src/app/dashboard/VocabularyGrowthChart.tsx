"use client";

import type { VocabularyGrowthPoint } from "@/lib/analytics";

interface Props {
  data: VocabularyGrowthPoint[];
}

export function VocabularyGrowthChart({ data }: Props) {
  const lastValue = data[data.length - 1]?.cumulative ?? 0;

  if (lastValue === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-10">
        <span className="text-4xl mb-3">📝</span>
        <p className="text-lg" style={{ color: "#515164" }}>
          No vocabulary words saved yet
        </p>
        <a
          href="/vocabulary"
          className="mt-3 px-5 py-2.5 rounded-lg text-white text-base font-medium"
          style={{ backgroundColor: "#00B3BD" }}
        >
          Start Building Your Vocabulary
        </a>
      </div>
    );
  }

  const maxVal = Math.max(...data.map((d) => d.cumulative), 1);
  const minVal = Math.min(...data.map((d) => d.cumulative));
  const range = maxVal - minVal || 1;

  const chartWidth = 400;
  const chartHeight = 160;
  const padding = 20;
  const usableWidth = chartWidth - padding * 2;
  const usableHeight = chartHeight - padding;

  const points = data.map((d, i) => ({
    x: padding + (i / (data.length - 1)) * usableWidth,
    y: chartHeight - padding - ((d.cumulative - minVal) / range) * usableHeight,
  }));

  const linePath = points.map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`).join(" ");
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${chartHeight - padding} L ${points[0].x} ${chartHeight - padding} Z`;

  // Show labels for day 1, 10, 20, 30
  const labelIndices = [0, 9, 19, 29].filter((i) => i < data.length);

  return (
    <div>
      <div className="w-full overflow-hidden">
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight + 30}`}
          className="w-full"
          style={{ height: "auto" }}
        >
          {/* Area fill */}
          <defs>
            <linearGradient id="vocabGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#A855F7" stopOpacity="0.3" />
              <stop offset="100%" stopColor="#A855F7" stopOpacity="0.05" />
            </linearGradient>
          </defs>

          <path d={areaPath} fill="url(#vocabGradient)" />

          {/* Line */}
          <path
            d={linePath}
            fill="none"
            stroke="#A855F7"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* End point */}
          <circle
            cx={points[points.length - 1].x}
            cy={points[points.length - 1].y}
            r="5"
            fill="white"
            stroke="#A855F7"
            strokeWidth="3"
          />
          <text
            x={points[points.length - 1].x}
            y={points[points.length - 1].y - 10}
            textAnchor="middle"
            fill="#313140"
            fontSize="14"
            fontWeight="700"
          >
            {lastValue}
          </text>

          {/* X-axis labels */}
          {labelIndices.map((i) => {
            const dateLabel = new Date(data[i].date).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            });
            return (
              <text
                key={i}
                x={points[i].x}
                y={chartHeight + 15}
                textAnchor="middle"
                fill="#515164"
                fontSize="12"
              >
                {dateLabel}
              </text>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
