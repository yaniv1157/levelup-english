"use client";

export function MemberCardSkeleton() {
  return (
    <div className="bg-white rounded-xl border border-[#E5E8ED] p-5 animate-pulse flex items-center gap-5 min-h-[100px]">
      {/* Avatar */}
      <div className="w-20 h-20 rounded-full bg-gray-200 shrink-0" />

      {/* Center info */}
      <div className="flex-1 min-w-0 space-y-2.5">
        <div className="flex items-center gap-2.5">
          <div className="h-5 bg-gray-200 rounded w-36" />
          <div className="h-5 bg-gray-200 rounded-full w-10" />
        </div>
        <div className="flex items-center gap-3">
          <div className="flex gap-0.5">
            {Array.from({ length: 5 }, (_, i) => (
              <div key={i} className="w-4 h-4 bg-gray-200 rounded" />
            ))}
          </div>
          <div className="h-4 bg-gray-200 rounded w-20" />
          <div className="h-4 bg-gray-200 rounded w-16" />
        </div>
        <div className="flex gap-1.5">
          <div className="h-6 bg-gray-200 rounded-full w-16" />
          <div className="h-6 bg-gray-200 rounded-full w-14" />
          <div className="h-6 bg-gray-200 rounded-full w-20" />
        </div>
      </div>

      {/* Buttons */}
      <div className="flex flex-col gap-2 shrink-0">
        <div className="h-9 bg-gray-200 rounded-lg w-20" />
        <div className="h-9 bg-gray-200 rounded-lg w-20" />
      </div>
    </div>
  );
}
