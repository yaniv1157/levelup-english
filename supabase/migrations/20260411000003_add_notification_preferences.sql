-- ============================================================
-- Add notification_preferences JSONB column to profiles
-- ============================================================
-- Stores per-user email notification toggles.
-- Default: all notifications enabled.
--
-- Schema:
-- {
--   "welcome_email": true,
--   "call_notifications": true,
--   "weekly_summary": true,
--   "inactive_reminders": true
-- }
-- ============================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS notification_preferences jsonb
  DEFAULT '{"welcome_email": true, "call_notifications": true, "weekly_summary": true, "inactive_reminders": true}'::jsonb;

-- Allow the column to be updated via existing RLS policy (profiles_update_own)
-- No new policy needed since the existing update policy covers all columns.

COMMENT ON COLUMN public.profiles.notification_preferences IS
  'User email notification preferences. Keys: welcome_email, call_notifications, weekly_summary, inactive_reminders';
