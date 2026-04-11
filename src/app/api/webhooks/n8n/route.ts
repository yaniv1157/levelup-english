import { createClient } from "@supabase/supabase-js";
import type { NextRequest } from "next/server";
import { buildWelcomeEmail } from "@/lib/email-templates/welcome-email";
import { buildCallRequestEmail } from "@/lib/email-templates/call-request-email";
import { buildWeeklySummaryEmail } from "@/lib/email-templates/weekly-summary-email";
import { buildInactiveReminderEmail } from "@/lib/email-templates/inactive-reminder-email";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY!;
const N8N_WEBHOOK_SECRET = process.env.N8N_WEBHOOK_SECRET;
const APP_URL = process.env.NEXT_PUBLIC_APP_URL || "https://levelup-english.vercel.app";

// ---------------------------------------------------------------------------
// Shared types
// ---------------------------------------------------------------------------

interface ProfileRow {
  id: string;
  user_id: string;
  display_name: string | null;
  cefr_level: string | null;
  weekly_calls_target: number;
  notification_preferences: {
    welcome_email?: boolean;
    call_notifications?: boolean;
    weekly_summary?: boolean;
    inactive_reminders?: boolean;
  } | null;
  is_online: boolean;
  last_seen_at: string | null;
}

interface ConversationRow {
  caller_id: string;
  callee_id: string;
  status: string;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Service client
// ---------------------------------------------------------------------------

const getServiceClient = () =>
  createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });

// ---------------------------------------------------------------------------
// Auth check
// ---------------------------------------------------------------------------

const isAuthorized = (request: NextRequest): boolean => {
  if (!N8N_WEBHOOK_SECRET) return false;
  const authHeader = request.headers.get("x-n8n-secret");
  return authHeader === N8N_WEBHOOK_SECRET;
};

// ---------------------------------------------------------------------------
// Route handler
// ---------------------------------------------------------------------------

/**
 * POST /api/webhooks/n8n
 *
 * Actions:
 *  - "get_user"                → returns profile by user_id
 *  - "get_user_for_welcome"    → returns user data + welcome email HTML
 *  - "get_call_request_data"   → returns caller/callee data + email HTML
 *  - "get_weekly_summary_data" → returns all users' weekly stats + email HTML
 *  - "get_inactive"            → returns users with no call in last N days
 *  - "get_inactive_with_emails"→ returns inactive users + reminder email HTML
 */
export async function POST(request: NextRequest) {
  if (!isAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);

  if (!body || typeof body !== "object") {
    return Response.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { action } = body as { action?: string };

  switch (action) {
    case "get_user":
      return handleGetUser(body);
    case "get_user_for_welcome":
      return handleGetUserForWelcome(body);
    case "get_call_request_data":
      return handleGetCallRequestData(body);
    case "get_weekly_summary_data":
      return handleGetWeeklySummaryData();
    case "get_inactive":
      return handleGetInactiveUsers(body);
    case "get_inactive_with_emails":
      return handleGetInactiveWithEmails(body);
    default:
      return Response.json({ error: "Unknown action" }, { status: 400 });
  }
}

// ---------------------------------------------------------------------------
// Action: get_user (existing, preserved)
// ---------------------------------------------------------------------------

async function handleGetUser(body: Record<string, unknown>) {
  const userId = body.user_id as string | undefined;

  if (!userId || typeof userId !== "string") {
    return Response.json(
      { error: "user_id is required and must be a string" },
      { status: 400 },
    );
  }

  const supabase = getServiceClient();

  const { data: rawProfile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .single();

  const profile = rawProfile as ProfileRow | null;

  if (profileError || !profile) {
    return Response.json(
      { error: "Profile not found", details: profileError?.message },
      { status: 404 },
    );
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.admin.getUserById(userId);

  if (authError || !user) {
    return Response.json(
      { error: "Auth user not found", details: authError?.message },
      { status: 404 },
    );
  }

  return Response.json({
    email: user.email,
    display_name: profile.display_name,
    cefr_level: profile.cefr_level,
  });
}

// ---------------------------------------------------------------------------
// Action: get_user_for_welcome
// ---------------------------------------------------------------------------

async function handleGetUserForWelcome(body: Record<string, unknown>) {
  const userId = body.user_id as string | undefined;

  if (!userId || typeof userId !== "string") {
    return Response.json(
      { error: "user_id is required" },
      { status: 400 },
    );
  }

  const supabase = getServiceClient();

  const { data: rawProfile, error: profileError } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .single();

  const profile = rawProfile as ProfileRow | null;

  if (profileError || !profile) {
    return Response.json(
      { error: "Profile not found", details: profileError?.message },
      { status: 404 },
    );
  }

  // Check if welcome emails are enabled
  const prefs = profile.notification_preferences;
  if (prefs && prefs.welcome_email === false) {
    return Response.json({
      skipped: true,
      reason: "welcome_email disabled",
      notification_preferences: prefs,
    });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.admin.getUserById(userId);

  if (authError || !user) {
    return Response.json(
      { error: "Auth user not found", details: authError?.message },
      { status: 404 },
    );
  }

  const emailHtml = buildWelcomeEmail({
    displayName: profile.display_name ?? "",
    cefrLevel: profile.cefr_level,
    appUrl: APP_URL,
  });

  return Response.json({
    email: user.email,
    display_name: profile.display_name,
    cefr_level: profile.cefr_level,
    notification_preferences: prefs,
    email_html: emailHtml,
  });
}

// ---------------------------------------------------------------------------
// Action: get_call_request_data
// ---------------------------------------------------------------------------

async function handleGetCallRequestData(body: Record<string, unknown>) {
  const callerId = body.caller_id as string | undefined;
  const calleeId = body.callee_id as string | undefined;
  const conversationType = (body.conversation_type as string) ?? "video";

  if (!callerId || !calleeId) {
    return Response.json(
      { error: "caller_id and callee_id are required" },
      { status: 400 },
    );
  }

  const supabase = getServiceClient();

  // Fetch both profiles (caller_id and callee_id are profile IDs, not user_ids)
  const { data: rawProfiles, error: profilesError } = await supabase
    .from("profiles")
    .select("*")
    .in("id", [callerId, calleeId]);

  const profiles = (rawProfiles ?? []) as ProfileRow[];

  if (profilesError || profiles.length < 2) {
    return Response.json(
      { error: "Could not fetch caller/callee profiles", details: profilesError?.message },
      { status: 404 },
    );
  }

  const callerProfile = profiles.find((p) => p.id === callerId);
  const calleeProfile = profiles.find((p) => p.id === calleeId);

  if (!callerProfile || !calleeProfile) {
    return Response.json({ error: "Profiles not found" }, { status: 404 });
  }

  // Check callee notification preferences
  const calleePrefs = calleeProfile.notification_preferences;
  if (calleePrefs && calleePrefs.call_notifications === false) {
    return Response.json({
      skipped: true,
      reason: "call_notifications disabled for callee",
      callee_notification_preferences: calleePrefs,
    });
  }

  // Fetch callee email
  const {
    data: { user: calleeUser },
  } = await supabase.auth.admin.getUserById(calleeProfile.user_id);

  if (!calleeUser?.email) {
    return Response.json({ error: "Callee auth user not found" }, { status: 404 });
  }

  const emailHtml = buildCallRequestEmail({
    calleeName: calleeProfile.display_name ?? "",
    callerName: callerProfile.display_name ?? "Someone",
    callerLevel: callerProfile.cefr_level,
    conversationType,
    appUrl: APP_URL,
  });

  return Response.json({
    callee_email: calleeUser.email,
    callee_name: calleeProfile.display_name,
    caller_name: callerProfile.display_name,
    caller_level: callerProfile.cefr_level,
    callee_notification_preferences: calleePrefs,
    email_html: emailHtml,
  });
}

// ---------------------------------------------------------------------------
// Action: get_weekly_summary_data
// ---------------------------------------------------------------------------

async function handleGetWeeklySummaryData() {
  const supabase = getServiceClient();

  // Date range: last 7 days
  const now = new Date();
  const weekAgo = new Date(now);
  weekAgo.setDate(weekAgo.getDate() - 7);
  const weekAgoISO = weekAgo.toISOString();

  // Fetch all profiles
  const { data: rawProfiles, error: profilesError } = await supabase
    .from("profiles")
    .select("*");

  const allProfiles = (rawProfiles ?? []) as ProfileRow[];

  if (profilesError) {
    return Response.json(
      { error: "Failed to fetch profiles", details: profilesError.message },
      { status: 500 },
    );
  }

  // Fetch completed conversations from the past week
  const { data: rawConversations } = await supabase
    .from("conversations")
    .select("*")
    .eq("status", "completed")
    .gte("created_at", weekAgoISO);

  const weekConversations = (rawConversations ?? []) as ConversationRow[];

  // Fetch vocabulary entries added this week
  const { data: rawVocab } = await supabase
    .from("vocabulary_bank")
    .select("user_id, id")
    .gte("created_at", weekAgoISO);

  const weekVocab = (rawVocab ?? []) as { user_id: string; id: string }[];

  // Build per-user stats
  const users = [];

  for (const profile of allProfiles) {
    // Check if weekly summary is enabled
    const prefs = profile.notification_preferences;
    if (prefs && prefs.weekly_summary === false) {
      continue;
    }

    // Count completed calls for this user
    const callsCompleted = weekConversations.filter(
      (c) => c.caller_id === profile.id || c.callee_id === profile.id,
    ).length;

    // Count new vocabulary words
    const newVocabularyWords = weekVocab.filter(
      (v) => v.user_id === profile.user_id,
    ).length;

    // Calculate streak (simplified: days with at least one conversation)
    const activeDays = new Set<string>();
    weekConversations
      .filter((c) => c.caller_id === profile.id || c.callee_id === profile.id)
      .forEach((c) => {
        activeDays.add(new Date(c.created_at).toISOString().split("T")[0]);
      });
    const streakDays = activeDays.size;

    // Fetch user email
    const {
      data: { user: authUser },
    } = await supabase.auth.admin.getUserById(profile.user_id);

    if (!authUser?.email) continue;

    const emailHtml = buildWeeklySummaryEmail({
      displayName: profile.display_name ?? "",
      callsCompleted,
      callsTarget: profile.weekly_calls_target ?? 3,
      newVocabularyWords,
      streakDays,
      appUrl: APP_URL,
    });

    users.push({
      user_id: profile.user_id,
      email: authUser.email,
      display_name: profile.display_name,
      calls_completed: callsCompleted,
      calls_target: profile.weekly_calls_target,
      new_vocabulary_words: newVocabularyWords,
      streak_days: streakDays,
      notification_preferences: prefs,
      email_html: emailHtml,
    });
  }

  return Response.json({ users, count: users.length });
}

// ---------------------------------------------------------------------------
// Action: get_inactive (existing, preserved)
// ---------------------------------------------------------------------------

async function handleGetInactiveUsers(body: Record<string, unknown>) {
  const inactiveDays = (body.days as number) ?? 7;

  const supabase = getServiceClient();

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - inactiveDays);
  const cutoffISO = cutoffDate.toISOString();

  const { data: rawConversations } = await supabase
    .from("conversations")
    .select("*")
    .gte("created_at", cutoffISO);

  const activeConversations = (rawConversations ?? []) as ConversationRow[];

  const activeProfileIds = new Set<string>();
  for (const conv of activeConversations) {
    activeProfileIds.add(conv.caller_id);
    activeProfileIds.add(conv.callee_id);
  }

  const { data: rawProfiles, error: profilesError } = await supabase
    .from("profiles")
    .select("*");

  const allProfiles = (rawProfiles ?? []) as ProfileRow[];

  if (profilesError) {
    return Response.json(
      { error: "Failed to fetch profiles", details: profilesError.message },
      { status: 500 },
    );
  }

  const inactiveProfiles = allProfiles.filter(
    (p) => !activeProfileIds.has(p.id),
  );

  const results = [];
  for (const p of inactiveProfiles) {
    const {
      data: { user },
    } = await supabase.auth.admin.getUserById(p.user_id);

    if (user?.email) {
      results.push({
        user_id: p.user_id,
        email: user.email,
        display_name: p.display_name,
        cefr_level: p.cefr_level,
      });
    }
  }

  return Response.json({ users: results, count: results.length });
}

// ---------------------------------------------------------------------------
// Action: get_inactive_with_emails (new — includes rendered email HTML)
// ---------------------------------------------------------------------------

async function handleGetInactiveWithEmails(body: Record<string, unknown>) {
  const inactiveDays = Number(body.days) || 7;

  const supabase = getServiceClient();

  const cutoffDate = new Date();
  cutoffDate.setDate(cutoffDate.getDate() - inactiveDays);
  const cutoffISO = cutoffDate.toISOString();

  // Get recent conversations to determine active users
  const { data: rawConversations } = await supabase
    .from("conversations")
    .select("*")
    .gte("created_at", cutoffISO);

  const activeConversations = (rawConversations ?? []) as ConversationRow[];

  const activeProfileIds = new Set<string>();
  for (const conv of activeConversations) {
    activeProfileIds.add(conv.caller_id);
    activeProfileIds.add(conv.callee_id);
  }

  // Also check last_seen_at — users who logged in recently are not inactive
  const { data: rawProfiles, error: profilesError } = await supabase
    .from("profiles")
    .select("*");

  const allProfiles = (rawProfiles ?? []) as ProfileRow[];

  if (profilesError) {
    return Response.json(
      { error: "Failed to fetch profiles", details: profilesError.message },
      { status: 500 },
    );
  }

  const inactiveProfiles = allProfiles.filter((p) => {
    // Skip if user had a conversation recently
    if (activeProfileIds.has(p.id)) return false;

    // Skip if last_seen_at is recent
    if (p.last_seen_at) {
      const lastSeen = new Date(p.last_seen_at);
      if (lastSeen > cutoffDate) return false;
    }

    return true;
  });

  // Count online users per CEFR level (for the email content)
  const onlineByLevel: Record<string, number> = {};
  for (const p of allProfiles) {
    if (p.is_online && p.cefr_level) {
      onlineByLevel[p.cefr_level] = (onlineByLevel[p.cefr_level] ?? 0) + 1;
    }
  }

  const users = [];
  for (const p of inactiveProfiles) {
    // Check if reminders are enabled
    const prefs = p.notification_preferences;
    if (prefs && prefs.inactive_reminders === false) {
      continue;
    }

    const {
      data: { user },
    } = await supabase.auth.admin.getUserById(p.user_id);

    if (!user?.email) continue;

    // Calculate days since last activity
    let daysSinceActive = inactiveDays;
    if (p.last_seen_at) {
      const lastSeen = new Date(p.last_seen_at);
      daysSinceActive = Math.floor(
        (Date.now() - lastSeen.getTime()) / (1000 * 60 * 60 * 24),
      );
    }

    const onlineUsersAtLevel = p.cefr_level
      ? onlineByLevel[p.cefr_level] ?? 0
      : Object.values(onlineByLevel).reduce((a, b) => a + b, 0);

    const emailHtml = buildInactiveReminderEmail({
      displayName: p.display_name ?? "",
      onlineUsersAtLevel,
      cefrLevel: p.cefr_level,
      daysSinceActive,
      appUrl: APP_URL,
    });

    users.push({
      user_id: p.user_id,
      email: user.email,
      display_name: p.display_name,
      cefr_level: p.cefr_level,
      days_since_active: daysSinceActive,
      notification_preferences: prefs,
      email_html: emailHtml,
    });
  }

  return Response.json({ users, count: users.length });
}
