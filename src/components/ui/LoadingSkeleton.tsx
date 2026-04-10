"use client";

export function MemberCardSkeleton() {
  return (
    <div className="bg-card rounded-xl border border-border p-6 animate-pulse">
      {/* Avatar + online dot */}
      <div className="flex items-start gap-4 mb-4">
        <div className="relative">
          <div className="w-16 h-16 rounded-full bg-gray-200" />
          <div className="absolute -top-0.5 -right-0.5 w-3.5 h-3.5 rounded-full bg-gray-200 border-2 border-white" />
        </div>
        <div className="flex-1 space-y-2">
          <div className="h-5 bg-gray-200 rounded w-32" />
          <div className="h-4 bg-gray-200 rounded w-24" />
        </div>
      </div>

      {/* CEFR badge + star rating */}
      <div className="flex items-center gap-3 mb-3">
        <div className="h-6 bg-gray-200 rounded-full w-16" />
        <div className="flex gap-0.5">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="w-5 h-5 bg-gray-200 rounded" />
          ))}
        </div>
      </div>

      {/* Total calls */}
      <div className="h-4 bg-gray-200 rounded w-20 mb-3" />

      {/* Topic tags */}
      <div className="flex gap-2 mb-4">
        <div className="h-6 bg-gray-200 rounded-full w-20" />
        <div className="h-6 bg-gray-200 rounded-full w-16" />
        <div className="h-6 bg-gray-200 rounded-full w-24" />
      </div>

      {/* Buttons */}
      <div className="flex gap-3">
        <div className="h-10 bg-gray-200 rounded-lg flex-1" />
        <div className="h-10 bg-gray-200 rounded-lg flex-1" />
      </div>
    </div>
  );
}
