"use client";

import Link from "next/link";

const FEATURES = [
  {
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#FF4438" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polygon points="23 7 16 12 23 17 23 7" />
        <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
      </svg>
    ),
    title: "Video Calls",
    description: "Practice speaking with other learners through free, one-on-one video conversations.",
  },
  {
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#00B3BD" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
        <line x1="8" y1="7" x2="16" y2="7" />
        <line x1="8" y1="11" x2="14" y2="11" />
      </svg>
    ),
    title: "Smart Articles",
    description: "660+ articles matched to your CEFR level. Read, learn vocabulary, and improve comprehension.",
  },
  {
    icon: (
      <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#22C55E" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    ),
    title: "Track Progress",
    description: "Vocabulary bank, adaptive placement tests, and detailed stats to measure your growth.",
  },
];

export default function HomePage() {
  return (
    <div>
      {/* Hero Section */}
      <section style={{ backgroundColor: "#FFFFFF" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32">
          <div className="max-w-3xl mx-auto text-center">
            <h1
              className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight"
              style={{ color: "#313140", lineHeight: 1.15 }}
            >
              Practice English with{" "}
              <span style={{ color: "#FF4438" }}>Real People</span>
            </h1>
            <p
              className="mt-6 text-lg sm:text-xl max-w-2xl mx-auto"
              style={{ color: "#515164", lineHeight: 1.7 }}
            >
              Join thousands of learners worldwide. Free video calls, smart articles,
              and adaptive placement tests.
            </p>
            <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/signup"
                className="inline-flex items-center justify-center px-8 py-4 text-white text-lg font-semibold rounded-xl transition-colors"
                style={{ backgroundColor: "#FF4438" }}
                onMouseEnter={(e: React.MouseEvent<HTMLAnchorElement>) => {
                  (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "#E63D32";
                }}
                onMouseLeave={(e: React.MouseEvent<HTMLAnchorElement>) => {
                  (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "#FF4438";
                }}
              >
                Get Started Free
              </Link>
              <Link
                href="/placement-test"
                className="inline-flex items-center justify-center px-8 py-4 text-lg font-semibold rounded-xl transition-colors"
                style={{
                  color: "#00B3BD",
                  border: "2px solid #00B3BD",
                  backgroundColor: "transparent",
                }}
                onMouseEnter={(e: React.MouseEvent<HTMLAnchorElement>) => {
                  (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "#00B3BD";
                  (e.currentTarget as HTMLAnchorElement).style.color = "#FFFFFF";
                }}
                onMouseLeave={(e: React.MouseEvent<HTMLAnchorElement>) => {
                  (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "transparent";
                  (e.currentTarget as HTMLAnchorElement).style.color = "#00B3BD";
                }}
              >
                Take Placement Test
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Cards */}
      <section style={{ backgroundColor: "#F5F6F9" }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-28">
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-8">
            {FEATURES.map((feature) => (
              <div
                key={feature.title}
                className="bg-white p-8 rounded-2xl transition-shadow hover:shadow-lg"
                style={{ border: "1px solid #E5E8ED" }}
              >
                <div className="mb-5 w-14 h-14 rounded-xl flex items-center justify-center" style={{ backgroundColor: "#F5F6F9" }}>
                  {feature.icon}
                </div>
                <h3 className="text-xl font-semibold" style={{ color: "#313140" }}>
                  {feature.title}
                </h3>
                <p className="mt-3 text-base" style={{ color: "#515164", lineHeight: 1.7 }}>
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section style={{ backgroundColor: "#FFFFFF" }}>
        <div className="max-w-3xl mx-auto px-4 py-20 lg:py-28 text-center">
          <h2 className="text-3xl lg:text-4xl font-bold" style={{ color: "#313140" }}>
            Ready to start speaking?
          </h2>
          <p className="mt-4 text-lg" style={{ color: "#515164" }}>
            It only takes 5 minutes to find your level and start talking.
          </p>
          <Link
            href="/signup"
            className="inline-flex items-center justify-center mt-8 px-10 py-4 text-white text-lg font-semibold rounded-xl transition-colors"
            style={{ backgroundColor: "#FF4438" }}
            onMouseEnter={(e: React.MouseEvent<HTMLAnchorElement>) => {
              (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "#E63D32";
            }}
            onMouseLeave={(e: React.MouseEvent<HTMLAnchorElement>) => {
              (e.currentTarget as HTMLAnchorElement).style.backgroundColor = "#FF4438";
            }}
          >
            Create free account
          </Link>
        </div>
      </section>
    </div>
  );
}
