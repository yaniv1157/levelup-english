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
- **Database:** All 6 tables deployed with RLS, triggers, and indexes

## What's Done (100%)

### 1. Project Structure
- Next.js 16 with App Router, TypeScript strict mode
- Tailwind CSS with custom theme (primary red, CEFR level colors)
- Supabase client (browser + server + middleware)
- Auth middleware protecting /members, /chat, /call, /settings, /profile

### 2. Database (Deployed to Supabase)
- `profiles` — user profiles with CEFR level, rating, online status
- `placement_tests` — adaptive test results with 30-day expiry
- `articles` — CEFR-leveled discussion articles
- `conversations` — video/voice/text call records
- `reviews` — post-call ratings (1-5 stars)
- `messages` — real-time chat messages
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
- Topic selection (8 topics)
- Article panel with vocabulary and discussion questions
- Rating modal after call ends
- Desktop: 60/40 split layout, Mobile: stacked

### 8. Profile & Settings (Working)
- Public profile page with reviews
- Settings: name, avatar, bio (150 char), language, timezone
- Available hours picker (7 days x 3 slots)
- Preferred topics multi-select
- Weekly calls target slider
- Auto-save with debounce
- Retake test button, delete account

### 9. SEO & Testing
- Full meta tags, OpenGraph, Twitter cards
- Sitemap, robots.txt
- Custom 404 page, loading state
- 16 Playwright E2E tests — ALL PASSING

### 10. Article Generation Script
- `/scripts/generate-articles.ts` — generates 480 articles via Claude API
- Supports --dry-run (6 articles) and --level flags
- Outputs SQL seed file + JSON file

## What's Left To Do

### Priority 1: Generate 480 Articles
- Set ANTHROPIC_API_KEY in .env.local
- Run: `npm run generate-articles -- --dry-run` (test with 6 articles)
- Run: `npm run generate-articles` (full 480 articles)
- Import seed SQL into Supabase

### Priority 2: Configure Google OAuth
- Go to Supabase Dashboard → Authentication → Providers → Google
- Add Google Client ID and Secret (from Google Cloud Console)
- Set redirect URL to: https://lrycyexblvcukqoeeumy.supabase.co/auth/v1/callback

### Priority 3: Deploy to Vercel
- Connect GitHub repo to Vercel
- Set environment variables (NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY)
- Update Supabase site_url to production domain
- Verify build passes

### Priority 4: Design Improvements
- Current design is clean but basic
- Consider copying design from a real language learning platform
- Add illustrations/images to hero section
- Create OG image (1200x630) for social sharing

### Priority 5: Nice-to-Have
- Email notifications via n8n (match requests, reminders)
- Audio pronunciation in articles (ElevenLabs MCP)
- PWA support for mobile
- Analytics dashboard

## How to Run
```bash
cd levelup-english
npm install
npm run dev
# Open http://localhost:3000
```

## How to Continue
When resuming work, say: "בוא נמשיך את פרויקט LevelUp"
The next step is generating articles (Priority 1 above).
