-- Add new article topics: small_talk, work_life, daily_life, food
-- (original constraint had 'entertainment' instead of 'food')
ALTER TABLE public.articles DROP CONSTRAINT IF EXISTS articles_topic_check;
ALTER TABLE public.articles ADD CONSTRAINT articles_topic_check CHECK (
  topic IN (
    'technology', 'travel', 'health', 'business',
    'culture', 'science', 'sports', 'food',
    'entertainment', 'small_talk', 'work_life', 'daily_life'
  )
);
