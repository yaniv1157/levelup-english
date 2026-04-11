"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase-browser";
import type { Profile, ArticleTopic, NotificationPreferences } from "@/types/database";
import { DEFAULT_NOTIFICATION_PREFERENCES } from "@/types/database";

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
  const [notificationPrefs, setNotificationPrefs] = useState<NotificationPreferences>(
    DEFAULT_NOTIFICATION_PREFERENCES,
  );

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
        setNotificationPrefs(
          (p.notification_preferences as NotificationPreferences) ??
            DEFAULT_NOTIFICATION_PREFERENCES,
        );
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
      notification_preferences: notificationPrefs,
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
    notificationPrefs,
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

  // Toggle notification preference
  const toggleNotificationPref = (key: keyof NotificationPreferences) => {
    setNotificationPrefs((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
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
      <div className="min-h-screen bg-[#F5F6F9] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-[#FF4438] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F5F6F9]">
      <div className="max-w-[600px] mx-auto px-4 py-10">
        {/* Page header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-[#313140] mb-1">Settings</h1>
          <p className="text-base text-[#515164]">
            Manage your profile and preferences
          </p>
        </div>

        {/* Saved indicator */}
        {savedToast && (
          <div className="fixed top-20 right-4 z-50 flex items-center gap-2 bg-[#22C55E] text-white px-4 py-2.5 rounded-lg text-sm font-medium shadow-lg animate-fade-in">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
            </svg>
            Saved
          </div>
        )}

        {/* Profile section */}
        <div className="bg-white rounded-xl border border-[#E5E8ED] p-6 mb-5">
          <h2 className="text-lg font-semibold text-[#313140] mb-6">
            Profile
          </h2>

          {/* Avatar preview + URL */}
          <div className="flex items-center gap-5 mb-6">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt="Preview"
                className="w-20 h-20 rounded-full object-cover border-2 border-[#E5E8ED] shrink-0"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = "none";
                }}
              />
            ) : (
              <div className="w-20 h-20 rounded-full bg-[#F5F6F9] border-2 border-[#E5E8ED] flex items-center justify-center text-[#515164]/40 shrink-0">
                <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
            )}
            <div className="flex-1 min-w-0">
              <label
                htmlFor="avatarUrl"
                className="block text-sm font-medium text-[#313140] mb-1.5"
              >
                Avatar URL
              </label>
              <input
                id="avatarUrl"
                type="url"
                value={avatarUrl}
                onChange={(e) => setAvatarUrl(e.target.value)}
                placeholder="https://example.com/avatar.jpg"
                className="w-full h-12 border border-[#E5E8ED] rounded-lg px-4 text-base text-[#313140] placeholder:text-[#515164]/50 focus:outline-none focus:ring-2 focus:ring-[#FF4438]/20 focus:border-[#FF4438] transition-colors"
              />
            </div>
          </div>

          {/* Display name */}
          <div className="mb-5">
            <label
              htmlFor="displayName"
              className="block text-sm font-medium text-[#313140] mb-1.5"
            >
              Display Name
            </label>
            <input
              id="displayName"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Your name"
              className="w-full h-12 border border-[#E5E8ED] rounded-lg px-4 text-base text-[#313140] placeholder:text-[#515164]/50 focus:outline-none focus:ring-2 focus:ring-[#FF4438]/20 focus:border-[#FF4438] transition-colors"
            />
          </div>

          {/* Bio */}
          <div className="mb-5">
            <label
              htmlFor="bio"
              className="block text-sm font-medium text-[#313140] mb-1.5"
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
              className="w-full border border-[#E5E8ED] rounded-lg px-4 py-3 text-base text-[#313140] placeholder:text-[#515164]/50 focus:outline-none focus:ring-2 focus:ring-[#FF4438]/20 focus:border-[#FF4438] transition-colors resize-none"
            />
            <p className="text-xs text-[#515164] mt-1 text-right">
              {bio.length}/150
            </p>
          </div>

          {/* Divider */}
          <div className="border-t border-[#F5F6F9] my-6" />

          {/* Native language */}
          <div className="mb-5">
            <label
              htmlFor="nativeLanguage"
              className="block text-sm font-medium text-[#313140] mb-1.5"
            >
              Native Language
            </label>
            <select
              id="nativeLanguage"
              value={nativeLanguage}
              onChange={(e) => setNativeLanguage(e.target.value)}
              className="w-full h-12 border border-[#E5E8ED] rounded-lg px-4 text-base text-[#313140] bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4438]/20 focus:border-[#FF4438] transition-colors appearance-none"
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
              className="block text-sm font-medium text-[#313140] mb-1.5"
            >
              Timezone
            </label>
            <select
              id="timezone"
              value={timezone}
              onChange={(e) => setTimezone(e.target.value)}
              className="w-full h-12 border border-[#E5E8ED] rounded-lg px-4 text-base text-[#313140] bg-white focus:outline-none focus:ring-2 focus:ring-[#FF4438]/20 focus:border-[#FF4438] transition-colors appearance-none"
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
        <div className="bg-white rounded-xl border border-[#E5E8ED] p-6 mb-5">
          <h2 className="text-lg font-semibold text-[#313140] mb-6">
            Availability
          </h2>

          {/* Available hours grid */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-[#313140] mb-3">
              Available Hours
            </label>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr>
                    <th className="text-left text-xs font-medium text-[#515164] pb-2 pr-3">
                      <span className="sr-only">Day</span>
                    </th>
                    {TIME_SLOTS.map((slot) => (
                      <th
                        key={slot}
                        className="text-center text-xs font-medium text-[#515164] pb-2 px-2"
                      >
                        {TIME_LABELS[slot]}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {DAYS.map((day) => (
                    <tr key={day} className="border-t border-[#F5F6F9]">
                      <td className="text-sm text-[#313140] py-2.5 pr-3 font-medium">
                        {DAY_LABELS[day]}
                      </td>
                      {TIME_SLOTS.map((slot) => {
                        const isChecked = (
                          availableHours[day] ?? []
                        ).includes(slot);
                        return (
                          <td key={slot} className="text-center py-2.5 px-2">
                            <button
                              type="button"
                              onClick={() => toggleHourSlot(day, slot)}
                              className={`w-8 h-8 rounded-lg border-2 transition-all ${
                                isChecked
                                  ? "bg-[#FF4438] border-[#FF4438] text-white"
                                  : "border-[#E5E8ED] hover:border-[#FF4438]/40 bg-white"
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

          {/* Divider */}
          <div className="border-t border-[#F5F6F9] my-6" />

          {/* Weekly calls target */}
          <div>
            <label
              htmlFor="weeklyTarget"
              className="block text-sm font-medium text-[#313140] mb-1.5"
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
                className="flex-1 accent-[#FF4438]"
              />
              <span className="text-lg font-semibold text-[#FF4438] w-8 text-center">
                {weeklyCallsTarget}
              </span>
            </div>
            <p className="text-xs text-[#515164] mt-1">
              {weeklyCallsTarget} {weeklyCallsTarget === 1 ? "call" : "calls"}{" "}
              per week
            </p>
          </div>
        </div>

        {/* Topics section */}
        <div className="bg-white rounded-xl border border-[#E5E8ED] p-6 mb-5">
          <h2 className="text-lg font-semibold text-[#313140] mb-5">
            Preferred Topics
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {TOPICS.map((topic) => {
              const isSelected = preferredTopics.includes(topic.value);
              return (
                <button
                  key={topic.value}
                  type="button"
                  onClick={() => toggleTopic(topic.value)}
                  className={`py-2.5 px-4 rounded-lg border text-sm font-medium transition-all ${
                    isSelected
                      ? "border-[#FF4438] bg-[#FF4438]/5 text-[#FF4438]"
                      : "border-[#E5E8ED] text-[#515164] hover:border-[#FF4438]/40"
                  }`}
                >
                  {topic.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Notification Preferences section */}
        <div className="bg-white rounded-xl border border-[#E5E8ED] p-6 mb-5">
          <h2 className="text-lg font-semibold text-[#313140] mb-2">
            Email Notifications
          </h2>
          <p className="text-base text-[#515164] mb-6">
            Choose which emails you want to receive
          </p>

          <div className="space-y-4">
            {([
              {
                key: "welcome_email" as const,
                label: "Welcome Email",
                description: "Receive a welcome email when you sign up",
              },
              {
                key: "call_notifications" as const,
                label: "Call Request Notifications",
                description: "Get notified when someone wants to practice with you",
              },
              {
                key: "weekly_summary" as const,
                label: "Weekly Progress Summary",
                description: "Receive a summary of your weekly activity every Sunday",
              },
              {
                key: "inactive_reminders" as const,
                label: "Inactive Reminders",
                description: "Get a reminder if you haven't practiced in a while",
              },
            ]).map((item) => (
              <div
                key={item.key}
                className="flex items-center justify-between py-3 border-b border-[#F5F6F9] last:border-b-0"
              >
                <div className="flex-1 pr-4">
                  <p className="text-base font-medium text-[#313140]">
                    {item.label}
                  </p>
                  <p className="text-sm text-[#515164] mt-0.5">
                    {item.description}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notificationPrefs[item.key] ? "true" : "false"}
                  aria-label={`Toggle ${item.label}`}
                  onClick={() => toggleNotificationPref(item.key)}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus:ring-2 focus:ring-[#FF4438]/20 focus:ring-offset-2 ${
                    notificationPrefs[item.key]
                      ? "bg-[#FF4438]"
                      : "bg-[#E5E8ED]"
                  }`}
                >
                  <span
                    className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow-sm ring-0 transition duration-200 ease-in-out ${
                      notificationPrefs[item.key]
                        ? "translate-x-5"
                        : "translate-x-0"
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Account section */}
        <div className="bg-white rounded-xl border border-[#E5E8ED] p-6">
          <h2 className="text-lg font-semibold text-[#313140] mb-5">
            Account
          </h2>

          {/* Retake placement test */}
          {placementTestExpired && (
            <div className="mb-5 p-4 rounded-lg bg-[#00B3BD]/5 border border-[#00B3BD]/15">
              <p className="text-sm text-[#313140] mb-3">
                Your placement test is older than 30 days. Consider retaking it
                for a more accurate level.
              </p>
              <a
                href="/placement-test"
                className="inline-block py-2.5 px-5 rounded-lg bg-[#00B3BD] text-white text-sm font-medium hover:opacity-90 transition-opacity"
              >
                Retake Placement Test
              </a>
            </div>
          )}

          {/* Divider */}
          <div className="border-t border-[#F5F6F9] my-5" />

          {/* Delete account */}
          <div>
            {!showDeleteConfirm ? (
              <button
                type="button"
                onClick={() => setShowDeleteConfirm(true)}
                className="py-2.5 px-5 rounded-lg border border-[#DC2626] text-[#DC2626] text-sm font-medium hover:bg-[#DC2626]/5 transition-colors"
              >
                Delete Account
              </button>
            ) : (
              <div className="p-4 rounded-lg bg-[#DC2626]/5 border border-[#DC2626]/15">
                <p className="text-sm text-[#313140] mb-4">
                  Are you sure? This action cannot be undone. Your profile and
                  all data will be permanently deleted.
                </p>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setShowDeleteConfirm(false)}
                    className="py-2.5 px-5 rounded-lg border border-[#E5E8ED] text-sm font-medium text-[#313140] hover:bg-[#F5F6F9] transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleDeleteAccount}
                    className="py-2.5 px-5 rounded-lg bg-[#DC2626] text-white text-sm font-medium hover:opacity-90 transition-opacity"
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
