import { notFound } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
import type { Profile, Review } from "@/types/database";

const LANGUAGE_FLAGS: Record<string, { flag: string; name: string }> = {
  english: { flag: "\uD83C\uDDEC\uD83C\uDDE7", name: "English" },
  spanish: { flag: "\uD83C\uDDEA\uD83C\uDDF8", name: "Spanish" },
  french: { flag: "\uD83C\uDDEB\uD83C\uDDF7", name: "French" },
  german: { flag: "\uD83C\uDDE9\uD83C\uDDEA", name: "German" },
  portuguese: { flag: "\uD83C\uDDE7\uD83C\uDDF7", name: "Portuguese" },
  chinese: { flag: "\uD83C\uDDE8\uD83C\uDDF3", name: "Chinese" },
  japanese: { flag: "\uD83C\uDDEF\uD83C\uDDF5", name: "Japanese" },
  korean: { flag: "\uD83C\uDDF0\uD83C\uDDF7", name: "Korean" },
  arabic: { flag: "\uD83C\uDDF8\uD83C\uDDE6", name: "Arabic" },
  hebrew: { flag: "\uD83C\uDDEE\uD83C\uDDF1", name: "Hebrew" },
  russian: { flag: "\uD83C\uDDF7\uD83C\uDDFA", name: "Russian" },
  italian: { flag: "\uD83C\uDDEE\uD83C\uDDF9", name: "Italian" },
  turkish: { flag: "\uD83C\uDDF9\uD83C\uDDF7", name: "Turkish" },
  hindi: { flag: "\uD83C\uDDEE\uD83C\uDDF3", name: "Hindi" },
};

const CEFR_COLORS: Record<string, string> = {
  A1: "bg-cefr-a1/15 text-cefr-a1",
  A2: "bg-cefr-a2/15 text-cefr-a2",
  B1: "bg-cefr-b1/15 text-cefr-b1",
  B2: "bg-cefr-b2/15 text-cefr-b2",
  C1: "bg-cefr-c1/15 text-cefr-c1",
  C2: "bg-cefr-c2/15 text-cefr-c2",
};

const TOPIC_LABELS: Record<string, string> = {
  technology: "Technology",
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

const HOUR_LABELS: Record<string, string> = {
  morning: "Morning (6-12)",
  afternoon: "Afternoon (12-18)",
  evening: "Evening (18-24)",
};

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
    .limit(10);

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

  const languageKey = typedProfile.native_language?.toLowerCase() ?? "";
  const languageInfo = LANGUAGE_FLAGS[languageKey] ?? null;

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-3xl mx-auto px-4 py-8">
        {/* Profile card */}
        <div className="bg-card rounded-xl border border-border p-8 mb-6">
          <div className="flex flex-col sm:flex-row items-start gap-6">
            {/* Avatar */}
            <div className="shrink-0">
              {typedProfile.avatar_url ? (
                <img
                  src={typedProfile.avatar_url}
                  alt={typedProfile.display_name ?? "Member"}
                  className="w-24 h-24 rounded-full object-cover"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-secondary flex items-center justify-center text-white text-2xl font-bold">
                  {getInitials(typedProfile.display_name)}
                </div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold text-foreground mb-1">
                {typedProfile.display_name ?? "Anonymous"}
              </h1>

              <div className="flex flex-wrap items-center gap-3 mb-3">
                {languageInfo && (
                  <span className="text-base text-muted">
                    {languageInfo.flag} {languageInfo.name}
                  </span>
                )}
                {typedProfile.cefr_level && (
                  <span
                    className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${CEFR_COLORS[typedProfile.cefr_level]}`}
                  >
                    {typedProfile.cefr_level}
                  </span>
                )}
              </div>

              {/* Stats row */}
              <div className="flex items-center gap-6 text-base">
                <div className="flex items-center gap-1">
                  <svg
                    className="w-5 h-5 text-accent"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                  <span className="font-semibold text-foreground">
                    {typedProfile.rating_avg.toFixed(1)}
                  </span>
                </div>
                <span className="text-muted">
                  {typedProfile.total_calls}{" "}
                  {typedProfile.total_calls === 1 ? "call" : "calls"}
                </span>
              </div>
            </div>
          </div>

          {/* Bio */}
          {typedProfile.bio && (
            <div className="mt-6 pt-6 border-t border-border">
              <h3 className="text-base font-semibold text-foreground mb-2">
                About
              </h3>
              <p className="text-base text-muted leading-relaxed">
                {typedProfile.bio}
              </p>
            </div>
          )}

          {/* Available hours */}
          {typedProfile.available_hours &&
            Object.keys(typedProfile.available_hours).length > 0 && (
              <div className="mt-6 pt-6 border-t border-border">
                <h3 className="text-base font-semibold text-foreground mb-3">
                  Available Hours
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {Object.entries(typedProfile.available_hours).map(
                    ([day, hours]) => {
                      const hoursArray = hours as string[];
                      if (!hoursArray || hoursArray.length === 0) return null;
                      return (
                        <div key={day} className="flex gap-2 text-base">
                          <span className="font-medium text-foreground w-10">
                            {DAY_LABELS[day] ?? day}
                          </span>
                          <span className="text-muted">
                            {hoursArray
                              .map((h: string) => HOUR_LABELS[h] ?? h)
                              .join(", ")}
                          </span>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>
            )}

          {/* Preferred topics */}
          {typedProfile.preferred_topics &&
            typedProfile.preferred_topics.length > 0 && (
              <div className="mt-6 pt-6 border-t border-border">
                <h3 className="text-base font-semibold text-foreground mb-3">
                  Interests
                </h3>
                <div className="flex flex-wrap gap-2">
                  {typedProfile.preferred_topics.map((topic) => (
                    <span
                      key={topic}
                      className="inline-block px-3 py-1.5 rounded-full bg-secondary/10 text-secondary text-base font-medium"
                    >
                      {TOPIC_LABELS[topic] ?? topic}
                    </span>
                  ))}
                </div>
              </div>
            )}

          {/* Action buttons (if viewing someone else) */}
          {!isOwnProfile && (
            <div className="mt-6 pt-6 border-t border-border flex gap-3">
              <Link
                href={`/chat/${typedProfile.id}`}
                className="flex-1 text-center py-3 px-4 rounded-lg border border-primary text-primary font-medium text-base hover:bg-primary/5 transition-colors"
              >
                Chat
              </Link>
              <Link
                href={`/members`}
                className="flex-1 text-center py-3 px-4 rounded-lg bg-primary text-white font-medium text-base hover:bg-primary-hover transition-colors"
              >
                Call
              </Link>
            </div>
          )}

          {isOwnProfile && (
            <div className="mt-6 pt-6 border-t border-border">
              <Link
                href="/settings"
                className="inline-block py-3 px-6 rounded-lg border border-border text-base font-medium text-foreground hover:bg-gray-50 transition-colors"
              >
                Edit Profile
              </Link>
            </div>
          )}
        </div>

        {/* Reviews section */}
        <div className="bg-card rounded-xl border border-border p-8">
          <h2 className="text-xl font-bold text-foreground mb-6">
            Recent Reviews
          </h2>

          {reviews.length === 0 ? (
            <p className="text-base text-muted text-center py-8">
              No reviews yet
            </p>
          ) : (
            <div className="space-y-4">
              {reviews.map((review, index) => (
                <div
                  key={review.id}
                  className={`flex gap-4 pb-4 ${
                    index < reviews.length - 1 ? "border-b border-border" : ""
                  }`}
                >
                  {/* Reviewer avatar */}
                  <div className="shrink-0">
                    {review.reviewer_profile?.avatar_url ? (
                      <img
                        src={review.reviewer_profile.avatar_url}
                        alt=""
                        className="w-10 h-10 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-10 h-10 rounded-full bg-secondary/20 flex items-center justify-center text-secondary text-sm font-semibold">
                        {getInitials(
                          review.reviewer_profile?.display_name ?? null
                        )}
                      </div>
                    )}
                  </div>

                  {/* Review content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-base font-medium text-foreground">
                        {review.reviewer_profile?.display_name ?? "Anonymous"}
                      </span>
                      <span className="text-sm text-muted">
                        {formatDate(review.created_at)}
                      </span>
                    </div>

                    {/* Stars */}
                    <div className="flex items-center gap-0.5 mb-2">
                      {Array.from({ length: 5 }, (_, i) => (
                        <svg
                          key={i}
                          className={`w-4 h-4 ${
                            i < review.rating
                              ? "text-accent"
                              : "text-gray-300"
                          }`}
                          fill="currentColor"
                          viewBox="0 0 20 20"
                        >
                          <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                        </svg>
                      ))}
                    </div>

                    {review.comment && (
                      <p className="text-base text-muted">{review.comment}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
