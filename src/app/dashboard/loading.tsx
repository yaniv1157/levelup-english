function Skeleton({ className = "", style = {} }: { className?: string; style?: React.CSSProperties }) {
  return (
    <div
      className={`animate-pulse rounded-lg ${className}`}
      style={{ backgroundColor: "#E5E8ED", ...style }}
    />
  );
}

export default function DashboardLoading() {
  return (
    <div style={{ minHeight: "100vh", backgroundColor: "#F5F6F9" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header skeleton */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Skeleton style={{ width: "200px", height: "36px" }} />
            <Skeleton style={{ width: "48px", height: "28px", borderRadius: "9999px" }} />
          </div>
          <Skeleton style={{ width: "180px", height: "24px" }} className="mt-2" />
          <Skeleton style={{ width: "240px", height: "32px" }} className="mt-4" />
        </div>

        {/* Stats cards skeleton */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="bg-white rounded-xl p-5"
              style={{ border: "1px solid #E5E8ED" }}
            >
              <Skeleton style={{ width: "32px", height: "32px" }} className="mb-3" />
              <Skeleton style={{ width: "80px", height: "36px" }} className="mb-2" />
              <Skeleton style={{ width: "120px", height: "20px" }} />
            </div>
          ))}
        </div>

        {/* Charts skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="bg-white rounded-xl p-6"
              style={{ border: "1px solid #E5E8ED" }}
            >
              <Skeleton style={{ width: "160px", height: "28px" }} className="mb-5" />
              <Skeleton style={{ width: "100%", height: "200px" }} />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="bg-white rounded-xl p-6"
              style={{ border: "1px solid #E5E8ED" }}
            >
              <Skeleton style={{ width: "180px", height: "28px" }} className="mb-5" />
              <Skeleton style={{ width: "100%", height: "200px" }} />
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="bg-white rounded-xl p-6"
              style={{ border: "1px solid #E5E8ED" }}
            >
              <Skeleton style={{ width: "200px", height: "28px" }} className="mb-5" />
              <Skeleton style={{ width: "100%", height: "200px" }} />
            </div>
          ))}
        </div>

        {/* Activity feed skeleton */}
        <div
          className="bg-white rounded-xl p-6"
          style={{ border: "1px solid #E5E8ED" }}
        >
          <Skeleton style={{ width: "160px", height: "28px" }} className="mb-5" />
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex items-center gap-4 p-3">
                <Skeleton style={{ width: "32px", height: "32px", borderRadius: "9999px" }} />
                <Skeleton style={{ width: "60%", height: "20px" }} />
                <Skeleton style={{ width: "60px", height: "20px" }} className="ml-auto" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
