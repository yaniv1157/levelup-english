-- ============================================================
-- LevelUp English — Leaderboard Migration
-- Created: 2026-04-11
-- Adds leaderboard RPC functions + supporting columns/indexes
-- ============================================================

-- ============================================================
-- 1. ADD current_streak COLUMN TO profiles
-- ============================================================
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS current_streak INT DEFAULT 0;

-- ============================================================
-- 2. PERFORMANCE INDEXES
-- ============================================================
CREATE INDEX IF NOT EXISTS idx_conversations_started_status
  ON public.conversations(started_at, status);

CREATE INDEX IF NOT EXISTS idx_reviews_created_reviewee
  ON public.reviews(created_at, reviewee_id);

-- ============================================================
-- 3. RPC: get_top_speakers
--    Returns users ranked by total conversation minutes in period.
--    User can be either caller_id or callee_id.
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_top_speakers(
  period_start TIMESTAMPTZ,
  period_end   TIMESTAMPTZ,
  result_limit INT DEFAULT 10
)
RETURNS TABLE (
  user_id       UUID,
  display_name  TEXT,
  avatar_url    TEXT,
  cefr_level    TEXT,
  total_minutes NUMERIC
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id           AS user_id,
    p.display_name,
    p.avatar_url,
    p.cefr_level,
    ROUND(SUM(c.duration_seconds) / 60.0, 1) AS total_minutes
  FROM profiles p
  INNER JOIN conversations c
    ON (c.caller_id = p.id OR c.callee_id = p.id)
  WHERE c.status = 'completed'
    AND c.started_at >= period_start
    AND c.started_at < period_end
    AND c.duration_seconds IS NOT NULL
  GROUP BY p.id, p.display_name, p.avatar_url, p.cefr_level
  ORDER BY total_minutes DESC
  LIMIT result_limit;
$$;

-- ============================================================
-- 4. RPC: get_most_helpful
--    Returns users with highest average review rating in period.
--    Minimum number of reviews required.
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_most_helpful(
  period_start TIMESTAMPTZ,
  period_end   TIMESTAMPTZ,
  min_reviews  INT DEFAULT 3,
  result_limit INT DEFAULT 10
)
RETURNS TABLE (
  user_id      UUID,
  display_name TEXT,
  avatar_url   TEXT,
  cefr_level   TEXT,
  avg_rating   NUMERIC,
  review_count BIGINT
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id           AS user_id,
    p.display_name,
    p.avatar_url,
    p.cefr_level,
    ROUND(AVG(r.rating)::numeric, 2) AS avg_rating,
    COUNT(r.id)                       AS review_count
  FROM profiles p
  INNER JOIN reviews r
    ON r.reviewee_id = p.id
  WHERE r.created_at >= period_start
    AND r.created_at < period_end
  GROUP BY p.id, p.display_name, p.avatar_url, p.cefr_level
  HAVING COUNT(r.id) >= min_reviews
  ORDER BY avg_rating DESC, review_count DESC
  LIMIT result_limit;
$$;

-- ============================================================
-- 5. RPC: get_streak_champions
--    Calculates consecutive days with completed conversations.
--    Only returns active streaks (last conversation day >= yesterday).
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_streak_champions(
  result_limit INT DEFAULT 10
)
RETURNS TABLE (
  user_id      UUID,
  display_name TEXT,
  avatar_url   TEXT,
  cefr_level   TEXT,
  streak_days  INT
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  WITH user_conv_days AS (
    -- Get distinct conversation days per user
    SELECT
      p.id AS uid,
      (c.started_at AT TIME ZONE COALESCE(p.timezone, 'UTC'))::date AS conv_date
    FROM profiles p
    INNER JOIN conversations c
      ON (c.caller_id = p.id OR c.callee_id = p.id)
    WHERE c.status = 'completed'
      AND c.started_at IS NOT NULL
    GROUP BY p.id, (c.started_at AT TIME ZONE COALESCE(p.timezone, 'UTC'))::date
  ),
  ranked_days AS (
    -- Assign row numbers per user, ordered by date descending
    SELECT
      uid,
      conv_date,
      ROW_NUMBER() OVER (PARTITION BY uid ORDER BY conv_date DESC) AS rn
    FROM user_conv_days
  ),
  streak_calc AS (
    -- Calculate streak: conv_date + rn should be constant for consecutive days
    SELECT
      uid,
      conv_date,
      rn,
      conv_date + rn::int AS streak_group
    FROM ranked_days
  ),
  active_streaks AS (
    -- Count consecutive days from the most recent day backwards
    SELECT
      uid,
      COUNT(*)::int AS streak_days,
      MAX(conv_date) AS last_day
    FROM streak_calc
    WHERE streak_group = (
      -- The streak_group value of the most recent day (rn=1)
      SELECT s2.streak_group
      FROM streak_calc s2
      WHERE s2.uid = streak_calc.uid AND s2.rn = 1
    )
    GROUP BY uid
  )
  SELECT
    p.id           AS user_id,
    p.display_name,
    p.avatar_url,
    p.cefr_level,
    a.streak_days
  FROM active_streaks a
  INNER JOIN profiles p ON p.id = a.uid
  WHERE a.last_day >= (CURRENT_DATE - INTERVAL '1 day')::date
    AND a.streak_days > 0
  ORDER BY a.streak_days DESC
  LIMIT result_limit;
END;
$$;

-- ============================================================
-- 6. RPC: get_rising_stars
--    Compares call counts between two periods.
--    Returns users who improved (must have >= 1 call in previous period).
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_rising_stars(
  current_start  TIMESTAMPTZ,
  current_end    TIMESTAMPTZ,
  previous_start TIMESTAMPTZ,
  previous_end   TIMESTAMPTZ,
  result_limit   INT DEFAULT 10
)
RETURNS TABLE (
  user_id         UUID,
  display_name    TEXT,
  avatar_url      TEXT,
  cefr_level      TEXT,
  current_calls   BIGINT,
  previous_calls  BIGINT,
  improvement_pct NUMERIC
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH prev AS (
    SELECT
      p.id AS uid,
      COUNT(c.id) AS call_count
    FROM profiles p
    INNER JOIN conversations c
      ON (c.caller_id = p.id OR c.callee_id = p.id)
    WHERE c.status = 'completed'
      AND c.started_at >= previous_start
      AND c.started_at < previous_end
    GROUP BY p.id
  ),
  curr AS (
    SELECT
      p.id AS uid,
      COUNT(c.id) AS call_count
    FROM profiles p
    INNER JOIN conversations c
      ON (c.caller_id = p.id OR c.callee_id = p.id)
    WHERE c.status = 'completed'
      AND c.started_at >= current_start
      AND c.started_at < current_end
    GROUP BY p.id
  )
  SELECT
    p.id           AS user_id,
    p.display_name,
    p.avatar_url,
    p.cefr_level,
    COALESCE(cu.call_count, 0)  AS current_calls,
    pr.call_count               AS previous_calls,
    ROUND(
      ((COALESCE(cu.call_count, 0) - pr.call_count)::numeric / pr.call_count) * 100,
      1
    ) AS improvement_pct
  FROM prev pr
  INNER JOIN profiles p ON p.id = pr.uid
  LEFT JOIN curr cu ON cu.uid = pr.uid
  WHERE COALESCE(cu.call_count, 0) > pr.call_count
    AND pr.call_count >= 1
  ORDER BY improvement_pct DESC
  LIMIT result_limit;
$$;

-- ============================================================
-- 7. RPC: get_user_rank_speakers
--    Returns a specific user's rank and total minutes among speakers.
-- ============================================================
CREATE OR REPLACE FUNCTION public.get_user_rank_speakers(
  target_user_id UUID,
  period_start   TIMESTAMPTZ,
  period_end     TIMESTAMPTZ
)
RETURNS TABLE (
  rank          BIGINT,
  total_minutes NUMERIC
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  WITH speaker_totals AS (
    SELECT
      p.id AS uid,
      ROUND(SUM(c.duration_seconds) / 60.0, 1) AS total_minutes
    FROM profiles p
    INNER JOIN conversations c
      ON (c.caller_id = p.id OR c.callee_id = p.id)
    WHERE c.status = 'completed'
      AND c.started_at >= period_start
      AND c.started_at < period_end
      AND c.duration_seconds IS NOT NULL
    GROUP BY p.id
  ),
  ranked AS (
    SELECT
      uid,
      total_minutes,
      RANK() OVER (ORDER BY total_minutes DESC) AS rank
    FROM speaker_totals
  )
  SELECT
    r.rank,
    r.total_minutes
  FROM ranked r
  WHERE r.uid = target_user_id;
$$;
