# BooksNearbyMe

> **Every book deserves another reader.** *(Working name — check domain, trademark, and handle availability before public launch.)*  
> A local book marketplace and discovery platform where readers buy, sell, rent, swap, donate, and request books nearby.

## Stack
- **Frontend & SSR:** Next.js (App Router) + TypeScript + Tailwind CSS
- **Database, Auth, Storage, Realtime:** Supabase (PostgreSQL + PostGIS)
- **Hosting (Target):** Cloudflare Pages / Workers (confirm commercial-use terms before launching paid/ad-supported traffic)
- **Maps:** OpenStreetMap via Leaflet
- **Bot Protection (Optional Free Tier):** Cloudflare Turnstile

## Local Development Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Create a free Supabase project:**
   - Enable the **PostGIS** extension (`Database -> Extensions -> postgis`).
   - Run `supabase/setup_all.sql` inside the Supabase SQL Editor (or run `supabase/migrations/0001`–`0005` followed by `supabase/seed.sql` in order).
   - See [DEPLOY.md](./DEPLOY.md) for the complete launch checklist.

3. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   Fill in `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (and `SUPABASE_SERVICE_ROLE_KEY` for account deletion, plus optional Cloudflare Turnstile keys).

4. **Run tests & development server:**
   ```bash
   npm test
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

## Core Routes
- `/` — Home page, search, categories & wanted highlights
- `/marketplace` — Browse & filter across all genres and Sell/Rent/Swap/Donate
- `/nearby` — PostGIS radius search + OpenStreetMap view
- `/wanted` — Wanted book requests ("Books people are looking for")
- `/sell` & `/books/[id]/edit` — Create & edit listings with EXIF-stripped photo compression
- `/books/[id]` — Book details, favorite, buy/rent request, contact seller, reporting
- `/messages` & `/messages/[id]` — Realtime buyer-seller chat with block/report
- `/dashboard` — My listings, orders, rentals, due dates & reviews
- `/profile` & `/u/[id]` — Account settings, JSON data export, deletion & public profile
- `/admin` — Server-verified moderation console & audit logs
- `/about`, `/safety`, `/help`, `/guides`, `/community-standards`, `/privacy`, `/terms`
