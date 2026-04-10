-- ============================================================
-- LevelUp English — Initial Schema Migration
-- Created: 2026-04-10
-- ============================================================

-- Enable required extensions
create extension if not exists "pgcrypto";

-- ============================================================
-- HELPER FUNCTION: get_my_profile_id()
-- Returns the profile.id for the currently authenticated user.
-- Used in RLS policies for tables that reference profiles.id.
-- ============================================================
create or replace function public.get_my_profile_id()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select id from public.profiles where user_id = auth.uid() limit 1;
$$;

-- ============================================================
-- 1. PROFILES
-- ============================================================
create table public.profiles (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null unique references auth.users(id) on delete cascade,
  display_name text,
  avatar_url  text,
  native_language text,
  cefr_level  text check (cefr_level in ('A1','A2','B1','B2','C1','C2')),
  timezone    text,
  bio         text check (char_length(bio) <= 150),
  available_hours jsonb,
  preferred_topics text[],
  weekly_calls_target int default 3,
  rating_avg  numeric default 0,
  total_calls int default 0,
  is_online   boolean default false,
  last_seen_at timestamptz,
  created_at  timestamptz default now(),
  updated_at  timestamptz default now()
);

create index idx_profiles_cefr_level on public.profiles(cefr_level);
create index idx_profiles_is_online on public.profiles(is_online);
create index idx_profiles_user_id on public.profiles(user_id);

alter table public.profiles enable row level security;

create policy "profiles_select_authenticated"
  on public.profiles for select
  to authenticated
  using (true);

create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ============================================================
-- 2. PLACEMENT TESTS
-- ============================================================
create table public.placement_tests (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles(user_id) on delete cascade,
  score       int,
  cefr_result text check (cefr_result in ('A1','A2','B1','B2','C1','C2')),
  answers     jsonb,
  taken_at    timestamptz default now(),
  expires_at  timestamptz default (now() + interval '30 days')
);

alter table public.placement_tests enable row level security;

create policy "placement_tests_select_own"
  on public.placement_tests for select
  to authenticated
  using (user_id = auth.uid());

create policy "placement_tests_insert_own"
  on public.placement_tests for insert
  to authenticated
  with check (user_id = auth.uid());

-- ============================================================
-- 3. ARTICLES (created before conversations due to FK dependency)
-- ============================================================
create table public.articles (
  id          uuid primary key default gen_random_uuid(),
  cefr_level  text check (cefr_level in ('A1','A2','B1','B2','C1','C2')),
  topic       text check (topic in (
                'technology','travel','health','business',
                'culture','science','sports','entertainment'
              )),
  title       text not null,
  body        text not null,
  vocabulary  jsonb,
  discussion_questions jsonb,
  word_count  int,
  created_at  timestamptz default now()
);

create index idx_articles_cefr_topic on public.articles(cefr_level, topic);

alter table public.articles enable row level security;

create policy "articles_select_authenticated"
  on public.articles for select
  to authenticated
  using (true);

-- ============================================================
-- 4. CONVERSATIONS
-- ============================================================
create table public.conversations (
  id                uuid primary key default gen_random_uuid(),
  caller_id         uuid not null references public.profiles(id) on delete cascade,
  callee_id         uuid not null references public.profiles(id) on delete cascade,
  started_at        timestamptz,
  ended_at          timestamptz,
  duration_seconds  int,
  type              text check (type in ('video','voice','text')),
  article_id        uuid references public.articles(id) on delete set null,
  jitsi_room        text,
  status            text check (status in ('pending','active','completed','cancelled')) default 'pending',
  created_at        timestamptz default now()
);

create index idx_conversations_caller_id on public.conversations(caller_id);
create index idx_conversations_callee_id on public.conversations(callee_id);

alter table public.conversations enable row level security;

create policy "conversations_select_own"
  on public.conversations for select
  to authenticated
  using (
    caller_id = public.get_my_profile_id()
    or callee_id = public.get_my_profile_id()
  );

-- ============================================================
-- 5. REVIEWS
-- ============================================================
create table public.reviews (
  id              uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  reviewer_id     uuid not null references public.profiles(id) on delete cascade,
  reviewee_id     uuid not null references public.profiles(id) on delete cascade,
  rating          int not null check (rating >= 1 and rating <= 5),
  comment         text,
  created_at      timestamptz default now()
);

alter table public.reviews enable row level security;

create policy "reviews_select_authenticated"
  on public.reviews for select
  to authenticated
  using (true);

create policy "reviews_insert_own"
  on public.reviews for insert
  to authenticated
  with check (reviewer_id = public.get_my_profile_id());

-- ============================================================
-- 6. MESSAGES
-- ============================================================
create table public.messages (
  id          uuid primary key default gen_random_uuid(),
  sender_id   uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  content     text not null,
  type        text check (type in ('text','voice_note','call_request')),
  read_at     timestamptz,
  created_at  timestamptz default now()
);

create index idx_messages_receiver_read on public.messages(receiver_id, read_at);

alter table public.messages enable row level security;

create policy "messages_select_own"
  on public.messages for select
  to authenticated
  using (
    sender_id = public.get_my_profile_id()
    or receiver_id = public.get_my_profile_id()
  );

create policy "messages_insert_own"
  on public.messages for insert
  to authenticated
  with check (sender_id = public.get_my_profile_id());

-- ============================================================
-- TRIGGERS
-- ============================================================

-- 1. Auto-create profile when a new user signs up
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (user_id, display_name, avatar_url)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', '')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- 2. Auto-update updated_at on profiles
create or replace function public.handle_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger on_profiles_updated
  before update on public.profiles
  for each row
  execute function public.handle_updated_at();

-- 3. Recalculate rating_avg and total_calls on new review
create or replace function public.handle_new_review()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_avg numeric;
  new_total int;
begin
  -- Calculate new average rating for the reviewee
  select avg(rating)::numeric, count(*)
  into new_avg, new_total
  from public.reviews
  where reviewee_id = new.reviewee_id;

  -- Update the reviewee's profile
  update public.profiles
  set
    rating_avg = coalesce(new_avg, 0),
    total_calls = (
      select count(distinct id) from public.conversations
      where (caller_id = new.reviewee_id or callee_id = new.reviewee_id)
        and status = 'completed'
    )
  where id = new.reviewee_id;

  return new;
end;
$$;

create trigger on_review_created
  after insert on public.reviews
  for each row
  execute function public.handle_new_review();
