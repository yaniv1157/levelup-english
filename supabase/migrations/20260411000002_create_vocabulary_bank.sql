-- Vocabulary bank: stores words users looked up in the translator
CREATE TABLE public.vocabulary_bank (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  word text NOT NULL,
  phonetic text,
  part_of_speech text,
  definition text NOT NULL,
  example text,
  context text,
  looked_up_count int DEFAULT 1,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(user_id, word)
);

CREATE INDEX idx_vocabulary_bank_user ON public.vocabulary_bank(user_id);
CREATE INDEX idx_vocabulary_bank_created ON public.vocabulary_bank(user_id, created_at DESC);

ALTER TABLE public.vocabulary_bank ENABLE ROW LEVEL SECURITY;

CREATE POLICY users_select_own_vocabulary
  ON public.vocabulary_bank FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY users_insert_own_vocabulary
  ON public.vocabulary_bank FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY users_update_own_vocabulary
  ON public.vocabulary_bank FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY users_delete_own_vocabulary
  ON public.vocabulary_bank FOR DELETE
  USING (auth.uid() = user_id);
