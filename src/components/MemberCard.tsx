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
    <div
      className="bg-white rounded-xl border border-[#E5E8ED] p-5 hover:shadow-[0_6px_16px_rgba(0,0,0,0.08)] transition-shadow duration-200 flex items-center gap-5 min-h-[100px]"
    >
      {/* Avatar with online dot */}
      <Link href={`/profile/${profile.id}`} className="relative shrink-0">
        {profile.avatar_url ? (
          <img
            src={profile.avatar_url}
            alt={profile.display_name ?? "Member"}
            className="w-20 h-20 rounded-full object-cover"
          />
        ) : (
          <div className="w-20 h-20 rounded-full bg-secondary flex items-center justify-center text-white text-xl font-semibold">
            {getInitials(profile.display_name)}
          </div>
        )}
        {isOnline && (
          <span className="absolute bottom-0.5 right-0.5 w-4 h-4 rounded-full bg-green-500 border-[2.5px] border-white" />
        )}
      </Link>

      {/* Center info */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <Link
            href={`/profile/${profile.id}`}
            className="text-lg font-semibold text-[#313140] hover:text-[#FF4438] transition-colors truncate"
          >
            {profile.display_name ?? "Anonymous"}
          </Link>
          {profile.cefr_level && (
            <CefrBadge level={profile.cefr_level} size="sm" />
          )}
        </div>

        <div className="flex items-center gap-3 mt-1">
          <StarRating rating={profile.rating_avg} size="sm" />
          {languageInfo && (
            <span className="text-sm text-[#515164]">
              {languageInfo.flag} {languageInfo.name}
            </span>
          )}
          <span className="text-sm text-[#515164]">
            {profile.total_calls} {profile.total_calls === 1 ? "call" : "calls"}
          </span>
        </div>

        {/* Topic tags */}
        {topicTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-2">
            {topicTags.map((topic) => (
              <span
                key={topic}
                className="inline-block px-2.5 py-0.5 rounded-full bg-[#F5F6F9] text-[#515164] text-sm font-medium"
              >
                {TOPIC_LABELS[topic] ?? topic}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex flex-col gap-2 shrink-0">
        <Link
          href={`/chat/${profile.id}`}
          className="text-center py-2 px-5 rounded-lg border border-[#E5E8ED] text-[#313140] font-medium text-sm hover:border-[#FF4438] hover:text-[#FF4438] transition-colors"
        >
          Chat
        </Link>
        <button
          type="button"
          onClick={handleCall}
          className="py-2 px-5 rounded-lg bg-[#FF4438] text-white font-medium text-sm hover:bg-[#E63D32] transition-colors"
        >
          Call
        </button>
      </div>
    </div>
  );
}
