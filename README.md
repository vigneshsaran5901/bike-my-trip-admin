# Bike My Trip — Admin Console

Dark-mode-ready Admin Dashboard for **bikemytrip.in**, built with React, Vite, Tailwind CSS v4, Lucide icons, Recharts, and Supabase.

## Setup

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Fill in your Supabase project credentials (anon key only — **never** use `service_role`):
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
3. Install dependencies and start the dev server:
   ```bash
   npm install
   npm run dev
   ```
4. Sign in at `/login` using an email/password account created in **Supabase Auth → Users**.

## Supabase RLS Note

If you haven't yet added authenticated admin policies for `announcements`, `past_rides`, `ride_private_links`, `rides` writes, `ride_registrations` reads, `ride_waitlist` reads, or `Ridepics` storage uploads, review and run [`supabase/admin_policies.sql`](./supabase/admin_policies.sql) in the Supabase SQL Editor.

## Deployment (Vercel)

- `vercel.json` is pre-configured with SPA rewrites (`/* -> /index.html`).
- Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in Vercel Project Settings → Environment Variables.
