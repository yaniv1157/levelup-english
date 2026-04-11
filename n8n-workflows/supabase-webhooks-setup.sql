-- ============================================================
-- Supabase Database Webhooks for LevelUp English
-- ============================================================
-- These pg_net triggers send POST requests to the Vercel app,
-- which then forwards them to n8n.
--
-- Flow: Supabase → Vercel (public) → n8n (local or cloud)
--
-- IMPORTANT: Replace 499c1ed31541e370762875d29aa24eb53c572e301cac28839247724265306691 with the value of
-- SUPABASE_WEBHOOK_SECRET from your .env.local file.
-- ============================================================

-- Enable pg_net extension (already enabled on most Supabase projects)
CREATE EXTENSION IF NOT EXISTS pg_net;

-- ============================================================
-- Trigger function for profiles (welcome email on new signup)
-- ============================================================
CREATE OR REPLACE FUNCTION notify_levelup_new_profile()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM net.http_post(
    url := 'https://levelup-english.vercel.app/api/webhooks/supabase',
    body := jsonb_build_object(
      'type', TG_OP,
      'table', 'profiles',
      'record', row_to_json(NEW)::jsonb
    ),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-supabase-webhook-secret', '499c1ed31541e370762875d29aa24eb53c572e301cac28839247724265306691'
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_levelup_new_profile ON profiles;
CREATE TRIGGER on_levelup_new_profile
  AFTER INSERT ON profiles
  FOR EACH ROW
  EXECUTE FUNCTION notify_levelup_new_profile();

-- ============================================================
-- Trigger function for conversations (new call request)
-- ============================================================
CREATE OR REPLACE FUNCTION notify_levelup_new_conversation()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM net.http_post(
    url := 'https://levelup-english.vercel.app/api/webhooks/supabase',
    body := jsonb_build_object(
      'type', TG_OP,
      'table', 'conversations',
      'record', row_to_json(NEW)::jsonb
    ),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-supabase-webhook-secret', '499c1ed31541e370762875d29aa24eb53c572e301cac28839247724265306691'
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_levelup_new_conversation ON conversations;
CREATE TRIGGER on_levelup_new_conversation
  AFTER INSERT ON conversations
  FOR EACH ROW
  EXECUTE FUNCTION notify_levelup_new_conversation();

-- ============================================================
-- Trigger function for messages (new message)
-- ============================================================
CREATE OR REPLACE FUNCTION notify_levelup_new_message()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM net.http_post(
    url := 'https://levelup-english.vercel.app/api/webhooks/supabase',
    body := jsonb_build_object(
      'type', TG_OP,
      'table', 'messages',
      'record', row_to_json(NEW)::jsonb
    ),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-supabase-webhook-secret', '499c1ed31541e370762875d29aa24eb53c572e301cac28839247724265306691'
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_levelup_new_message ON messages;
CREATE TRIGGER on_levelup_new_message
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION notify_levelup_new_message();

-- ============================================================
-- Trigger function for reviews (new review)
-- ============================================================
CREATE OR REPLACE FUNCTION notify_levelup_new_review()
RETURNS TRIGGER AS $$
BEGIN
  PERFORM net.http_post(
    url := 'https://levelup-english.vercel.app/api/webhooks/supabase',
    body := jsonb_build_object(
      'type', TG_OP,
      'table', 'reviews',
      'record', row_to_json(NEW)::jsonb
    ),
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-supabase-webhook-secret', '499c1ed31541e370762875d29aa24eb53c572e301cac28839247724265306691'
    )
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_levelup_new_review ON reviews;
CREATE TRIGGER on_levelup_new_review
  AFTER INSERT ON reviews
  FOR EACH ROW
  EXECUTE FUNCTION notify_levelup_new_review();

-- ============================================================
-- To remove all triggers (cleanup):
-- ============================================================
-- DROP TRIGGER IF EXISTS on_levelup_new_profile ON profiles;
-- DROP TRIGGER IF EXISTS on_levelup_new_conversation ON conversations;
-- DROP TRIGGER IF EXISTS on_levelup_new_message ON messages;
-- DROP TRIGGER IF EXISTS on_levelup_new_review ON reviews;
-- DROP FUNCTION IF EXISTS notify_levelup_new_profile();
-- DROP FUNCTION IF EXISTS notify_levelup_new_conversation();
-- DROP FUNCTION IF EXISTS notify_levelup_new_message();
-- DROP FUNCTION IF EXISTS notify_levelup_new_review();
