"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Profile } from "@/types/database";
import { CefrBadge } from "@/components/ui/CefrBadge";
import { StarRating } from "@/components/ui/StarRating";
import { OnlineDot } from "@/components/ui/OnlineDot";
import { createClient } from "@/lib/supabase-browser";

interface MemberCardProps {
  profile: Profile;
  isOnline: boolean;
}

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

function getInitials(name: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
}

function getLanguageInfo(language: string | null) {
  if (!language) return null;
  const key = language.toLowerCase();
  return LANGUAGE_FLAGS[key] ?? { flag: "\uD83C\uDF10", name: language };
}

const TOPIC_LABELS: Record<string, string> = {
  technology: "Tech",
  health: "Health",
  travel: "Travel",
  business: "Business",
  culture: "Culture",
  sports: "Sports",
  science: "Science",
  food: "Food",
};

export function MemberCard({ profile, isOnline }: MemberCardProps) {
  const router = useRouter();
  const languageInfo = getLanguageInfo(profile.native_language);
  const topicTags = (profile.preferred_topics ?? []).slice(0, 3);

  const handleCall = async () => {
    const supabase = createClient();
    const { data: authData } = await supabase.auth.getUser();
    const callerId = authData?.user?.id;

    if (!callerId) {
      router.push("/login");
      return;
    }

    const { data: conversation, error } = await supabase
      .from("conversations")
      .insert({
        caller_id: callerId,
        callee_id: profile.user_id,
        type: "video",
        status: "pending",
      } as never)
      .select()
      .single() as { data: { id: string } | null; error: unknown };

    if (error || !conversation) {
      console.error("Failed to create conversation:", error);
      return;
    }

    router.push(`/call/${conversation.id}`);
  };

  return (
    <div className="bg-card rounded-xl border border-border p-6 hover:shadow-md transition-shadow duration-200">
      {/* Avatar + info */}
      <div className="flex items-start gap-4 mb-4">
        <div className="relative shrink-0">
          {profile.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={profile.display_name ?? "Member"}
              className="w-16 h-16 rounded-full object-cover"
            />
          ) : (
            <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center text-white text-lg font-semibold">
              {getInitials(profile.display_name)}
            </div>
          )}
          <div className="absolute -top-0.5 -right-0.5">
            <OnlineDot isOnline={isOnline} size="md" />
          </div>
        </div>

        <div className="min-w-0 flex-1">
          <h3 className="text-lg font-semibold text-foreground truncate">
            {profile.display_name ?? "Anonymous"}
          </h3>
          {languageInfo && (
            <p className="text-base text-muted mt-0.5">
              {languageInfo.flag} {languageInfo.name}
            </p>
          )}
        </div>
      </div>

      {/* CEFR badge + rating */}
      <div className="flex items-center gap-3 mb-3">
        {profile.cefr_level && (
          <CefrBadge level={profile.cefr_level} showLabel size="md" />
        )}
        <StarRating rating={profile.rating_avg} size="sm" />
      </div>

      {/* Total calls */}
      <p className="text-base text-muted mb-3">
        {profile.total_calls} {profile.total_calls === 1 ? "call" : "calls"} completed
      </p>

      {/* Topic tags */}
      {topicTags.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-4">
          {topicTags.map((topic) => (
            <span
              key={topic}
              className="inline-block px-2.5 py-0.5 rounded-full bg-secondary/10 text-secondary text-sm font-medium"
            >
              {TOPIC_LABELS[topic] ?? topic}
            </span>
          ))}
        </div>
      )}

      {/* Action buttons */}
      <div className="flex gap-3 mt-auto">
        <Link
          href={`/chat/${profile.id}`}
          className="flex-1 text-center py-2.5 px-4 rounded-lg border border-primary text-primary font-medium text-base hover:bg-primary/5 transition-colors"
        >
          Chat
        </Link>
        <button
          type="button"
          onClick={handleCall}
          className="flex-1 py-2.5 px-4 rounded-lg bg-primary text-white font-medium text-base hover:bg-primary-hover transition-colors"
        >
          Call
        </button>
      </div>
    </div>
  );
}
