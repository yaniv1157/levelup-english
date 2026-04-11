"use client";

export default function OfflinePage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] px-6 text-center">
      {/* Offline icon */}
      <div className="mb-6">
        <svg
          width="80"
          height="80"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#FF4438"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="1" y1="1" x2="23" y2="23" />
          <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55" />
          <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39" />
          <path d="M10.71 5.05A16 16 0 0 1 22.56 9" />
          <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88" />
          <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
          <line x1="12" y1="20" x2="12.01" y2="20" />
        </svg>
      </div>

      <h1
        className="text-2xl font-bold mb-3"
        style={{ color: "#313140" }}
      >
        You&apos;re Offline
      </h1>

      <p
        className="text-lg mb-8 max-w-md"
        style={{ color: "#515164" }}
      >
        It looks like you&apos;ve lost your internet connection.
        Check your connection and try again.
      </p>

      <button
        type="button"
        onClick={() => {
          if (typeof window !== "undefined") {
            window.location.reload();
          }
        }}
        className="px-6 py-3 rounded-lg text-white font-semibold text-lg transition-colors cursor-pointer"
        style={{
          backgroundColor: "#FF4438",
        }}
        onMouseOver={(e) => {
          (e.target as HTMLElement).style.backgroundColor = "#E63D32";
        }}
        onMouseOut={(e) => {
          (e.target as HTMLElement).style.backgroundColor = "#FF4438";
        }}
      >
        Try Again
      </button>
    </div>
  );
}
