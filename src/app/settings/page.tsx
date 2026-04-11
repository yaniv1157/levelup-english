"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import type { Profile, ArticleTopic } from "@/types/database";

const LANGUAGES = [
  "English",
  "Spanish",
  "French",
  "German",
  "Portuguese",
  "Chinese",
  "Japanese",
  "Korean",
  "Arabic",
  "Hebrew",
  "Russian",
  "Italian",
  "Turkish",
  "Hindi",
  "Dutch",
  "Polish",
  "Swedish",
  "Thai",
  "Vietnamese",
];

const TOPICS: { value: ArticleTopic; label: string }[] = [
  { value: "small_talk", label: "Small Talk" },
  { value: "daily_life", label: "Daily Life" },
  { value: "work_life", label: "Work & Career" },
  { value: "technology", label: "Technology" },
  { value: "health", label: "Health" },
  { value: "travel", label: "Travel" },
  { value: "business", label: "Business" },
  { value: "culture", label: "Culture" },
  { value: "sports", label: "Sports" },
  { value: "science", label: "Science" },
  { value: "food", label: "Food" },
];

const DAYS = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
] as const;

const DAY_LABELS: Record<string, string> = {
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
  sunday: "Sunday",
};

const TIME_SLOTS = ["morning", "afternoon", "evening"] as const;

const TIME_LABELS: Record<string, string> = {
  morning: "Morning",
  afternoon: "Afternoon",
  evening: "Evening",
};

const COMMON_TIMEZONES = [
  "UTC",
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Sao_Paulo",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Moscow",
  "Asia/Jerusalem",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Shanghai",
  "Asia/Tokyo",
  "Asia/Seoul",
  "Australia/Sydney",
  "Pacific/Auckland",
];

export default function SettingsPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const [savedToast, setSavedToast] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [placementTestExpired, setPlacementTestExpired] = useState(false);

  // Form state
  const [displayName, setDisplayName] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");
  const [bio, setBio] = useState("");
  const [nativeLanguage, setNativeLanguage] = useState("");
  const [timezone, setTimezone] = useState("");
  const [availableHours, setAvailableHours] = useState<
    Record<string, string[]>
  >({});
  const [weeklyCallsTarget, setWeeklyCallsTarget] = useState(3);
  const [preferredTopics, setPreferredTopics] = useState<ArticleTopic[]>([]);

  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialLoadDoneRef = useRef(false);

  // Load profile
  useEffect(() => {
    const loadProfile = async () => {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.push("/login");
        return;
      }

      setUserId(user.id);

      const { data: profileData } = await supabase
        .from("profiles")
        .select("*")
        .eq("user_id", user.id)
        .single();

      if (profileData) {
        const p = profileData as Profile;
        setProfile(p);
        setDisplayName(p.display_name ?? "");
        setAvatarUrl(p.avatar_url ?? "");
        setBio(p.bio ?? "");
        setNativeLanguage(p.native_language ?? "");
        setTimezone(
          p.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone
        );
        setAvailableHours(
          (p.available_hours as Record<string, string[]>) ?? {}
        );
        setWeeklyCallsTarget(p.weekly_calls_target ?? 3);
        setPreferredTopics(p.preferred_topics ?? []);
      } else {
        // Auto-detect timezone for new profiles
        setTimezone(Intl.DateTimeFormat().resolvedOptions().timeZone);
      }

      // Check placement test age
      const { data: testData } = await supabase
        .from("placement_tests")
        .select("taken_at")
        .eq("user_id", user.id)
        .order("taken_at", { ascending: false })
        .limit(1)
        .single();

      if (testData) {
        const testRow = testData as unknown as { taken_at: string };
        const takenAt = new Date(testRow.taken_at);
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        setPlacementTestExpired(takenAt < thirtyDaysAgo);
      } else {
        setPlacementTestExpired(true);
      }

      setLoading(false);
      // Mark initial load as done after a short delay to prevent auto-save trigger
      setTimeout(() => {
        initialLoadDoneRef.current = true;
      }, 500);
    };

    loadProfile();
  }, [router]);

  // Auto-save with debounce
  const saveProfile = useCallback(async () => {
    if (!userId || !initialLoadDoneRef.current) return;

    const supabase = createClient();
    const updates = {
      display_name: displayName.trim() || null,
      avatar_url: avatarUrl.trim() || null,
      bio: bio.trim() || null,
      native_language: nativeLanguage || null,
      timezone: timezone || null,
      available_hours: availableHours,
      weekly_calls_target: weeklyCallsTarget,
      preferred_topics: preferredTopics,
      updated_at: new Date().toISOString(),
    };

    const { error } = await supabase
      .from("profiles")
      .update(updates as never)
      .eq("user_id", userId);

    if (!error) {
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 2000);
    } else {
      console.error("Failed to save profile:", error);
    }
  }, [
    userId,
    displayName,
    avatarUrl,
    bio,
    nativeLanguage,
    timezone,
    availableHours,
    weeklyCallsTarget,
    preferredTopics,
  ]);

  // Debounced auto-save
  useEffect(() => {
    if (!initialLoadDoneRef.current) return;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    saveTimeoutRef.current = setTimeout(() => {
      saveProfile();
    }, 1000);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [saveProfile]);

  // Toggle available hour slot
  const toggleHourSlot = (day: string, slot: string) => {
    setAvailableHours((prev) => {
      const dayHours = prev[day] ?? [];
      const updated = dayHours.includes(slot)
        ? dayHours.filter((h) => h !== slot)
        : [...dayHours, slot];

      if (updated.length === 0) {
        const newHours = { ...prev };
        delete newHours[day];
        return newHours;
      }

      return { ...prev, [day]: updated };
    });
  };

  // Toggle topic
  const toggleTopic = (topic: ArticleTopic) => {
    setPreferredTopics((prev) =>
      prev.includes(topic) ? prev.filter((t) => t !== topic) : [...prev, topic]
    );
  };

  // Delete account
  const handleDeleteAccount = async () => {
    if (!userId) return;

    const supabase = createClient();

    // Delete profile
    await supabase.from("profiles").delete().eq("user_id", userId);

    // Sign out
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-foreground mb-2">Settings</h1>
        <p className="text-base text-muted mb-8">
          Manage your profile and preferences
        </p>

        {/* Saved toast */}
        {savedToast && (
          <div className="fixed top-20 right-4 z-50 bg-success text-white px-4 py-2 rounded-lg text-base font-medium shadow-lg animate-fade-in">
            Saved &#10003;
          </div>
        )}

        {/* Profile section */}
        <div className="bg-card rounded-xl border border-border p-6 mb-6">
          <h2 className="text-lg font-semibold text-foreground mb-5">
            Profile
          </h2>

          {/* Display name */}
          <div className="mb-5">
            <label
              htmlFor="displayName"
              className="block text-base font-medium text-foreground mb-1.5"
            >
              Display Name
            </label>
            <input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              className="w-full border border-border rounded-lg px-4 py-3 text-base text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
            />
          </div>

          {/* Avatar URL */}
          <div className="mb-5">
            <label
              htmlFor="avatarUrl"
              className="block text-base font-medium text-foreground mb-1.5"
            >
              Avatar URL
            </label>
            <div className="flex items-center gap-4">
              <input
                id="avatarUrl"
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://example.com/avatar.jpg"
                className="flex-1 border border-border rounded-lg px-4 py-3 text-base text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
              />
              {avatarUrl && (
                <img
                  src={avatarUrl}
                  alt="Preview"
                  className="w-12 h-12 rounded-full object-cover border border-border shrink-0"
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              )}
            </div>
          </div>

          {/* Bio */}
          <div className="mb-5">
            <label
              htmlFor="bio"
              className="block text-base font-medium text-foreground mb-1.5"
            >
              Bio
            </label>
            <textarea
              id="bio"
              value={bio}
              onChange={(e) => {
                if (e.target.value.length <= 150) setBio(e.target.value);
              }}
              placeholder="Tell others about yourself..."
              rows={3}
              className="w-full border border-border rounded-lg px-4 py-3 text-base text-foreground placeholder:text-muted focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors resize-none"
            />
            <p className="text-sm text-muted mt-1 text-right">
              {bio.length}/150
            </p>
          </div>

          {/* Native language */}
          <div className="mb-5">
            <label
              htmlFor="nativeLanguage"
              className="block text-base font-medium text-foreground mb-1.5"
            >
              Native Language
            </label>
            <select
              id="nativeLanguage"
              value={nativeLanguage}
              onChange={(e) => setNativeLanguage(e.target.value)}
              className="w-full border border-border rounded-lg px-4 py-3 text-base text-foreground bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
            >
              <option value="">Select language</option>
              {LANGUAGES.map((lang) => (
                <option key={lang} value={lang}>
                  {lang}
                </option>
              ))}
            </select>
          </div>

          {/* Timezone */}
          <div>
            <label
              htmlFor="timezone"
              className="block text-base font-medium text-foreground mb-1.5"
            >
              Timezone
            </label>
            <select
              id="timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full border border-border rounded-lg px-4 py-3 text-base text-foreground bg-white focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
            >
              <option value="">Select timezone</option>
              {COMMON_TIMEZONES.map((tz) => (
                <option key={tz} value={tz}>
                  {tz.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Availability section */}
        <div className="bg-card rounded-xl border border-border p-6 mb-6">
          <h2 className="text-lg font-semibold text-foreground mb-5">
            Availability
          </h2>

          {/* Available hours grid */}
          <div className="mb-6">
            <label className="block text-base font-medium text-foreground mb-3">
              Available Hours
            </label>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="text-left text-sm font-medium text-muted pb-2 pr-3">
                      Day
                    </th>
                    {TIME_SLOTS.map((slot) => (
                      <th
                        key={slot}
                        className="text-center text-sm font-medium text-muted pb-2 px-2"
                      >
                        {TIME_LABELS[slot]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DAYS.map((day) => (
                    <tr key={day}>
                      <td className="text-base text-foreground py-2 pr-3 font-medium">
                        {DAY_LABELS[day]}
                      </td>
                      {TIME_SLOTS.map((slot) => {
                        const isChecked = (
                          availableHours[day] ?? []
                        ).includes(slot);
                        return (
                          <td key={slot} className="text-center py-2 px-2">
                            <button
                              type="button"
                              onClick={() => toggleHourSlot(day, slot)}
                              className={`w-8 h-8 rounded-lg border-2 transition-all ${
                                isChecked
                                  ? "bg-primary border-primary text-white"
                                  : "border-border hover:border-primary/50 bg-white"
                              }`}
                              aria-label={`${DAY_LABELS[day]} ${TIME_LABELS[slot]}`}
                            >
                              {isChecked && (
                                <svg
                                  className="w-4 h-4 mx-auto"
                                  fill="none"
                                  stroke="currentColor"
                                  viewBox="0 0 24 24"
                                >
                                  <path
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    strokeWidth={3}
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                              )}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Weekly calls target */}
          <div>
            <label
              htmlFor="weeklyTarget"
              className="block text-base font-medium text-foreground mb-1.5"
            >
              Weekly Calls Target
            </label>
            <div className="flex items-center gap-4">
              <input
                id="weeklyTarget"
                type="range"
                min={1}
                max={7}
                value={weeklyCallsTarget}
                onChange={(e) =>
                  setWeeklyCallsTarget(parseInt(e.target.value, 10))
                }
                className="flex-1 accent-primary"
              />
              <span className="text-lg font-semibold text-primary w-8 text-center">
                {weeklyCallsTarget}
              </span>
            </div>
            <p className="text-sm text-muted mt-1">
              {weeklyCallsTarget} {weeklyCallsTarget === 1 ? "call" : "calls"}{" "}
              per week
            </p>
          </div>
        </div>

        {/* Topics section */}
        <div className="bg-card rounded-xl border border-border p-6 mb-6">
          <h2 className="text-lg font-semibold text-foreground mb-5">
            Preferred Topics
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {TOPICS.map((topic) => {
              const isSelected = preferredTopics.includes(topic.value);
              return (
                <button
                  key={topic.value}
                  type="button"
                  onClick={() => toggleTopic(topic.value)}
                  className={`py-3 px-4 rounded-lg border-2 text-base font-medium transition-all ${
                    isSelected
                      ? "border-primary bg-primary/5 text-primary"
                      : "border-border text-muted hover:border-primary/50"
                  }`}
                >
                  {topic.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Account section */}
        <div className="bg-card rounded-xl border border-border p-6">
          <h2 className="text-lg font-semibold text-foreground mb-5">
            Account
          </h2>

          {/* Retake placement test */}
          {placementTestExpired && (
            <div className="mb-5 p-4 rounded-lg bg-accent/10 border border-accent/20">
              <p className="text-base text-foreground mb-3">
                Your placement test is older than 30 days. Consider retaking it
                for a more accurate level.
              </p>
              <a
                href="/placement-test"
                className="inline-block py-2.5 px-5 rounded-lg bg-accent text-white text-base font-medium hover:opacity-90 transition-opacity"
              >
                Retake Placement Test
              </a>
            </div>
          )}

          {/* Delete account */}
          <div className="pt-5 border-t border-border">
            {!showDeleteConfirm ? (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="py-3 px-5 rounded-lg border-2 border-error text-error text-base font-medium hover:bg-error/5 transition-colors"
              >
                Delete Account
              </button>
            ) : (
              <div className="p-4 rounded-lg bg-error/5 border border-error/20">
                <p className="text-base text-foreground mb-4">
                  Are you sure? This action cannot be undone. Your profile and
                  all data will be permanently deleted.
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    className="py-2.5 px-5 rounded-lg border border-border text-base font-medium text-foreground hover:bg-gray-50 transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    className="py-2.5 px-5 rounded-lg bg-error text-white text-base font-medium hover:opacity-90 transition-opacity"
                  >
                    Yes, Delete My Account
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
