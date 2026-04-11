import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
import type { Profile, Review } from "@/types/database";
import { CefrBadge } from "@/components/ui/CefrBadge";
import { StarRating } from "@/components/ui/StarRating";

const TOPIC_LABELS: Record<string, string> = {
  small_talk: "Small Talk",
  daily_life: "Daily Life",
  work_life: "Work & Career",
  technology: "Tech",
  health: "Health",
  travel: "Travel",
  business: "Business",
  culture: "Culture",
  sports: "Sports",
  science: "Science",
  food: "Food",
};

const DAY_LABELS: Record<string, string> = {
  monday: "Mon",
  tuesday: "Tue",
  wednesday: "Wed",
  thursday: "Thu",
  friday: "Fri",
  saturday: "Sat",
  sunday: "Sun",
};

const TIME_LABELS: Record<string, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
};

const DAYS_ORDER = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];
const TIME_SLOTS = ["morning", "afternoon", "evening"];

function getInitials(name: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (
    parts[0].charAt(0) + parts[parts.length - 1].charAt(0)
  ).toUpperCase();
}

function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

interface ReviewWithReviewer extends Review {
  reviewer_profile?: { display_name: string | null; avatar_url: string | null } | null;
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  // Fetch profile
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", id)
    .single();

  if (error || !profile) {
    notFound();
  }

  const typedProfile = profile as Profile;

  // Check if viewing own profile
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const isOwnProfile = user?.id === typedProfile.user_id;

  // Fetch recent reviews
  const { data: reviewsData } = await supabase
    .from("reviews")
    .select("*")
    .eq("reviewee_id", typedProfile.user_id)
    .order("created_at", { ascending: false })
    .limit(20);

  const reviews: ReviewWithReviewer[] = reviewsData ?? [];

  // Fetch reviewer profiles
  const reviewerIds = reviews.map((r) => r.reviewer_id);
  if (reviewerIds.length > 0) {
    const { data: reviewerProfiles } = await supabase
      .from("profiles")
      .select("user_id, display_name, avatar_url")
      .in("user_id", reviewerIds);

    if (reviewerProfiles) {
      for (const review of reviews) {
        const reviewerProfile = reviewerProfiles.find(
          (p: { user_id: string }) => p.user_id === review.reviewer_id
        );
        review.reviewer_profile = reviewerProfile ?? null;
      }
    }
  }

  const availableHours = (typedProfile.available_hours ?? {}) as Record<string, string[]>;
  const topicTags = typedProfile.preferred_topics ?? [];

  return (
    <div className="min-h-screen bg-[#F5F6F9]">
      <div className="max-w-[800px] mx-auto px-4 sm:px-6 py-10">
        {/* Top profile card */}
        <div className="bg-white rounded-xl border border-[#E5E8ED] p-8 mb-6 text-center">
          {/* Avatar */}
          <div className="flex justify-center mb-4">
            {typedProfile.avatar_url ? (
              <img
                src={typedProfile.avatar_url}
                alt={typedProfile.display_name ?? "Member"}
                className="w-[120px] h-[120px] rounded-full object-cover border-4 border-[#F5F6F9]"
              />
            ) : (
              <div className="w-[120px] h-[120px] rounded-full bg-secondary flex items-center justify-center text-white text-3xl font-semibold border-4 border-[#F5F6F9]">
                {getInitials(typedProfile.display_name)}
              </div>
            )}
          </div>

          {/* Name */}
          <h1 className="text-2xl font-bold text-[#313140] mb-2">
            {typedProfile.display_name ?? "Anonymous"}
          </h1>

          {/* CEFR badge + rating */}
          <div className="flex items-center justify-center gap-3 mb-3">
            {typedProfile.cefr_level && (
              <CefrBadge level={typedProfile.cefr_level} showLabel size="md" />
            )}
            <StarRating rating={typedProfile.rating_avg} size="md" />
          </div>

          {/* Total calls */}
          <p className="text-sm text-[#515164] mb-5">
            {typedProfile.total_calls} {typedProfile.total_calls === 1 ? "call" : "calls"} completed
          </p>

          {/* Action buttons — only on other people's profiles */}
          {!isOwnProfile && (
            <div className="flex justify-center gap-3">
              <Link
                href={`/chat/${typedProfile.id}`}
                className="px-8 py-2.5 rounded-lg border border-[#E5E8ED] text-[#313140] font-medium text-base hover:border-[#FF4438] hover:text-[#FF4438] transition-colors"
              >
                Chat
              </Link>
              <Link
                href={`/members`}
                className="px-8 py-2.5 rounded-lg bg-[#FF4438] text-white font-medium text-base hover:bg-[#E63D32] transition-colors"
              >
                Call
              </Link>
            </div>
          )}

          {isOwnProfile && (
            <Link
              href="/settings"
              className="inline-block px-6 py-2.5 rounded-lg border border-[#E5E8ED] text-[#515164] font-medium text-sm hover:border-[#FF4438] hover:text-[#FF4438] transition-colors"
            >
              Edit Profile
            </Link>
          )}
        </div>

        {/* Bio section */}
        {typedProfile.bio && (
          <div className="bg-white rounded-xl border border-[#E5E8ED] p-6 mb-6">
            <h2 className="text-lg font-semibold text-[#313140] mb-3">About</h2>
            <p className="text-base text-[#515164] leading-relaxed">{typedProfile.bio}</p>
          </div>
        )}

        {/* Topics */}
        {topicTags.length > 0 && (
          <div className="bg-white rounded-xl border border-[#E5E8ED] p-6 mb-6">
            <h2 className="text-lg font-semibold text-[#313140] mb-3">Interests</h2>
            <div className="flex flex-wrap gap-2">
              {topicTags.map((topic) => (
                <span
                  key={topic}
                  className="inline-block px-3.5 py-1.5 rounded-full bg-[#FF4438]/8 text-[#FF4438] text-sm font-medium"
                >
                  {TOPIC_LABELS[topic] ?? topic}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Available hours */}
        {Object.keys(availableHours).length > 0 && (
          <div className="bg-white rounded-xl border border-[#E5E8ED] p-6 mb-6">
            <h2 className="text-lg font-semibold text-[#313140] mb-4">Available Hours</h2>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="text-left text-sm font-medium text-[#515164] pb-3 pr-4 w-20">
                      <span className="sr-only">Day</span>
                    </th>
                    {TIME_SLOTS.map((slot) => (
                      <th
                        key={slot}
                        className="text-center text-sm font-medium text-[#515164] pb-3 px-3"
                      >
                        {TIME_LABELS[slot]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DAYS_ORDER.map((day) => (
                    <tr key={day} className="border-t border-[#F5F6F9]">
                      <td className="text-sm font-medium text-[#313140] py-3 pr-4">
                        {DAY_LABELS[day]}
                      </td>
                      {TIME_SLOTS.map((slot) => {
                        const isAvailable = (availableHours[day] ?? []).includes(slot);
                        return (
                          <td key={slot} className="text-center py-3 px-3">
                            {isAvailable ? (
                              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-[#22C55E]/10 text-[#22C55E]">
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                                </svg>
                              </span>
                            ) : (
                              <span className="inline-flex items-center justify-center w-7 h-7 rounded-full text-[#E5E8ED]">
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 12H4" />
                                </svg>
                              </span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Reviews section */}
        <div className="bg-white rounded-xl border border-[#E5E8ED] p-6">
          <h2 className="text-lg font-semibold text-[#313140] mb-4">
            Reviews ({reviews.length})
          </h2>

          {reviews.length === 0 ? (
            <p className="text-base text-[#515164] text-center py-8">
              No reviews yet
            </p>
          ) : (
            <div className="space-y-4">
              {reviews.map((review) => (
                <div
                  key={review.id}
                  className="p-4 rounded-lg bg-[#F5F6F9] border border-[#E5E8ED]/60"
                >
                  <div className="flex items-center gap-3 mb-2">
                    {/* Reviewer avatar */}
                    {review.reviewer_profile?.avatar_url ? (
                      <img
                        src={review.reviewer_profile.avatar_url}
                        alt={review.reviewer_profile.display_name ?? "Reviewer"}
                        className="w-9 h-9 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-9 h-9 rounded-full bg-[#00B3BD] flex items-center justify-center text-white text-xs font-semibold">
                        {getInitials(review.reviewer_profile?.display_name ?? null)}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[#313140] truncate">
                        {review.reviewer_profile?.display_name ?? "Anonymous"}
                      </p>
                      <p className="text-xs text-[#515164]">
                        {formatDate(review.created_at)}
                      </p>
                    </div>
                    <StarRating rating={review.rating} size="sm" />
                  </div>
                  {review.comment && (
                    <p className="text-sm text-[#515164] leading-relaxed pl-12">
                      {review.comment}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
