# n8n Email Notification Workflows — Setup Guide

## Prerequisites

1. n8n running locally at `http://localhost:5678` (Docker)
2. SMTP credentials (Gmail, SendGrid, Mailgun, etc.)
3. Supabase project with `SUPABASE_SERVICE_ROLE_KEY`

## Environment Variables (n8n)

Set these in n8n Settings → Variables:

| Variable | Example | Description |
|---|---|---|
| `LEVELUP_APP_URL` | `https://levelup-english.vercel.app` | App base URL |
| `N8N_WEBHOOK_SECRET` | `your-secret-here` | Shared secret with the app |
| `SMTP_FROM_EMAIL` | `noreply@levelup-english.com` | Sender email |
| `SMTP_REPLY_TO` | `support@levelup-english.com` | Reply-to address |

## Environment Variables (Vercel / .env.local)

| Variable | Description |
|---|---|
| `N8N_PUBLIC_URL` | n8n public URL (use ngrok or similar for local dev) |
| `N8N_WEBHOOK_SECRET` | Same secret as n8n |
| `SUPABASE_WEBHOOK_SECRET` | Secret for Supabase pg_net triggers |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase service role key (for admin API) |
| `NEXT_PUBLIC_APP_URL` | App URL for email links |

## SMTP Credentials (n8n)

1. Go to n8n → Credentials → Add Credential → SMTP
2. Name it "LevelUp SMTP"
3. Configure with your provider (e.g., Gmail App Password, SendGrid API)
4. Note the credential ID and update the workflow JSON files

## Workflow Import

Import each workflow JSON file into n8n:

1. `05-welcome-email.json` — Welcome email on signup
2. `06-call-request-notification.json` — Call request notification
3. `07-weekly-progress-summary.json` — Weekly progress (cron: Sunday 9 AM)
4. `08-inactive-user-reminder.json` — Inactive reminder (cron: daily 10 AM)

Import via: n8n → Workflows → Import from File

## Supabase Database Setup

### 1. Run the migration

```bash
npx supabase db push
```

Or manually run the migration SQL:
- `supabase/migrations/20260411000003_add_notification_preferences.sql`

### 2. Set up pg_net triggers

Run `supabase-webhooks-setup.sql` in the Supabase SQL Editor.

**Important:** Replace `YOUR_WEBHOOK_SECRET` with your actual `SUPABASE_WEBHOOK_SECRET` value.

## Architecture

```
User signs up → Supabase trigger (profiles INSERT)
  → pg_net POST → Vercel /api/webhooks/supabase
  → Forward to n8n /webhook/levelup-welcome
  → n8n calls /api/webhooks/n8n (action: get_user_for_welcome)
  → App returns user data + rendered email HTML
  → n8n sends email via SMTP

Call request → Supabase trigger (conversations INSERT)
  → Same flow → /webhook/levelup-new-call
  → action: get_call_request_data → email sent

Weekly summary → n8n cron (Sunday 9 AM)
  → calls /api/webhooks/n8n (action: get_weekly_summary_data)
  → Returns array of users with pre-rendered emails
  → n8n loops and sends each email

Inactive reminder → n8n cron (daily 10 AM)
  → calls /api/webhooks/n8n (action: get_inactive_with_emails)
  → Same loop-and-send pattern
```

## Notification Preferences

Users can toggle notifications in Settings → Email Notifications.
Stored as `notification_preferences` JSONB on the `profiles` table.
The API checks preferences before generating email HTML and skips disabled notifications.
