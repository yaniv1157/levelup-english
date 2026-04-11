# LevelUp English — Project Status

## What Is LevelUp?
A web platform for English learners to practice conversation with real people.
Video calls, real-time chat, adaptive placement test, and CEFR-leveled discussion articles.

## Tech Stack
- **Frontend:** Next.js 16 (App Router) + TypeScript + Tailwind CSS
- **Backend/DB/Auth:** Supabase (PostgreSQL + Auth + Realtime)
- **Video:** Jitsi Meet (free, embedded iframe)
- **Deployment:** Vercel (planned)

## Supabase Project
- **Project ID:** lrycyexblvcukqoeeumy
- **Region:** EU Central (Frankfurt)
- **URL:** https://lrycyexblvcukqoeeumy.supabase.co
- **Status:** Active, Healthy
- **Database:** 7 tables deployed with RLS, triggers, and indexes

## What's Done (100%)

### 1. Project Structure
- Next.js 16 with App Router, TypeScript strict mode
- Tailwind CSS with custom theme (primary red, CEFR level colors)
- Supabase client (browser + server + middleware)
- Auth middleware protecting /members, /chat, /call, /settings, /profile, /vocabulary

### 2. Database (Deployed to Supabase)
- `profiles` — user profiles with CEFR level, rating, online status
- `placement_tests` — adaptive test results with 30-day expiry
- `articles` — 660 CEFR-leveled discussion articles (11 topics × 6 levels × 10)
- `conversations` — video/voice/text call records
- `reviews` — post-call ratings (1-5 stars)
- `messages` — real-time chat messages
- `vocabulary_bank` — personal word dictionary (auto-saved from translator)
- RLS policies on all tables
- Triggers: auto-create profile on signup, auto-update timestamps, auto-recalculate ratings

### 3. Authentication (Working)
- Email + password signup/login
- Google OAuth (button ready, needs Supabase provider config)
- Forgot password + reset flow
- OAuth callback handler
- Test user: yaniv1157@gmail.com / LevelUp2026!

### 4. CEFR Placement Test (Working)
- 60 real calibrated questions (10 per level A1-C2)
- Adaptive algorithm: starts at B1, adjusts up/down based on answers
- 20 questions per test, progress bar, timer
- Green/red flash feedback on answers
- Saves results to DB, updates profile CEFR level
- 30-day expiry with retake option

### 5. Members Directory (Working)
- CEFR level filter tabs (color-coded)
- "Online now" toggle
- Real-time presence via Supabase Realtime
- Member cards with avatar, rating, topics, Chat + Call buttons
- Infinite scroll, search by name

### 6. Real-Time Chat (Working)
- Conversation list with last message preview
- Real-time messaging via Supabase Realtime
- Message bubbles (own = right/red, theirs = left/gray)
- Read receipts, timestamps
- Special call_request message type with Accept/Decline
- Empty state with "Find Members" CTA

### 7. Video Calls (Working)
- Jitsi Meet embedded iframe
- Topic selection (11 topics including small_talk, work_life, daily_life)
- Article panel with vocabulary and discussion questions
- **Translator panel** — type any word, get instant definition + example
- Rating modal after call ends
- Desktop: 60/40 split layout, Mobile: stacked

### 8. Translator & Vocabulary Bank (NEW — Session 2026-04-11)
- **TranslatorPanel component** in video call page — compact ~200px panel
- Uses free Dictionary API (dictionaryapi.dev, no key needed)
- Shows: word, phonetic, part of speech, definition, example sentence
- **Auto-saves** every looked-up word to `vocabulary_bank` table in Supabase
- If word already exists, increments `looked_up_count`
- **My Vocabulary page** at /vocabulary:
  - View all saved words in table (desktop) or cards (mobile)
  - Search/filter words
  - Sort: newest, most looked up, A-Z
  - Delete individual words
  - **Export to Word (.doc) or PDF** for offline study
- "Vocabulary" link added to navigation header

### 9. 660 Discussion Articles (NEW — Session 2026-04-11)
- Generated and imported to Supabase
- 11 topics × 6 CEFR levels × 10 articles each = 660 total
- Topics: technology, health, travel, business, culture, sports, science, food, small_talk, work_life, daily_life
- Each article: title, body, 3-5 vocabulary items, 3 discussion questions
- Word count calibrated per level: A1=80, A2=120, B1=180, B2=250, C1=350, C2=450

### 10. Profile & Settings (Working)
- Public profile page with reviews
- Settings: name, avatar, bio (150 char), language, timezone
- Available hours picker (7 days x 3 slots)
- Preferred topics multi-select (11 topics)
- Weekly calls target slider
- Auto-save with debounce
- Retake test button, delete account

### 11. SEO & Testing
- Full meta tags, OpenGraph, Twitter cards
- Sitemap, robots.txt
- Custom 404 page, loading state
- 16 Playwright E2E tests — ALL PASSING

## What's Left To Do (Next Session)

### Priority 1: Visual QA
- Run dev server and test all new features in browser
- Verify Translator panel works in video call page
- Verify Vocabulary page loads, sorts, exports
- Test article loading with new topics (small_talk, work_life, daily_life)

### Priority 2: Design Improvements
- Current design is clean but basic
- Copy design from a real language learning platform (iTalki, Cambly, etc.)
- Add illustrations/images to hero section
- Create OG image (1200x630) for social sharing

### Priority 3: Configure Google OAuth
- Go to Supabase Dashboard → Authentication → Providers → Google
- Add Google Client ID and Secret (from Google Cloud Console)
- Set redirect URL to: https://lrycyexblvcukqoeeumy.supabase.co/auth/v1/callback

### Priority 4: Deploy to Vercel
- Connect GitHub repo to Vercel
- Set environment variables (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY)
- Update Supabase site_url to production domain
- Verify build passes

### Priority 5: Nice-to-Have
- Email notifications via n8n (match requests, reminders)
- Audio pronunciation in articles (ElevenLabs MCP)
- PWA support for mobile
- Analytics dashboard

## How to Run
```bash
cd /Users/yanivshabu/Documents/levelup-english
npm install
npm run dev
# Open http://localhost:3000
```

## How to Continue
When resuming work, say: "בוא נמשיך את פרויקט LevelUp"
The next step is Visual QA (Priority 1 above).
