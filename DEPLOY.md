# BooksNearbyMe Launch & Cloudflare Git Deployment Guide

This project runs on **Next.js 16** with **@opennextjs/cloudflare** (`open-next.config.ts` and `wrangler.jsonc`) and deploys directly from GitHub to **Cloudflare Workers**.

## 1. Environment Variables

Set these in `.env.local` for local development and in **Cloudflare Dashboard → Compute (Workers) → Workers & Pages → `booksnearby` → Settings → Variables and secrets**:

| Variable | Type | Required | Purpose |
| --- | --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Text | For live backend | Your Supabase project URL (`https://<project-ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Text | For live backend | Your Supabase `anon` public key |
| `NEXT_PUBLIC_APP_URL` | Text | Recommended | Your production URL (used by `robots.ts` and `sitemap.ts`) |
| `SUPABASE_SERVICE_ROLE_KEY` | **Secret** | Recommended | Server-only key for account export/deletion cleanup (`lib/supabase/admin.ts`) |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Text | Optional | Cloudflare Turnstile site key for signup/login spam protection |
| `TURNSTILE_SECRET_KEY` | **Secret** | Optional | Cloudflare Turnstile server secret |
| `NEXT_PUBLIC_ADSENSE_CLIENT_ID` | Text | Optional | Google AdSense publisher ID (e.g. `ca-pub-xxxxxxxxxxxxxxxx`) for Auto Ads, `ads.txt`, and `<AdSlot>` units |
| `NEXT_PUBLIC_ADSENSE_SLOT_HOME` | Text | Optional | Optional Google AdSense display slot ID on the homepage |
| `NEXT_PUBLIC_ADSENSE_SLOT_FEED` | Text | Optional | Optional Google AdSense display slot ID on `/marketplace` and `/guides` |
| `NEXT_PUBLIC_ADSENSE_SLOT_DETAIL` | Text | Optional | Optional Google AdSense display slot ID on `/books/[id]` |

> Without Supabase keys configured, `/api/health` reports `mode: "preview"` and the site displays sample listings cleanly without crashing.

## 2. Maps & Geocoding (Free, Zero API Keys)

- Interactive maps render via **Leaflet + OpenStreetMap** tiles (`components/maps/NearbyMap.tsx`).
- Place/PIN-code search and GPS reverse geocoding run through **`/api/geocode`** using free OpenStreetMap-backed **Photon + Nominatim** endpoints (`User-Agent: BooksNearbyMe/1.0 (xyz733954@gmail.com)`) with edge caching and preset city fallbacks — no paid Google Maps or Mapbox key needed.

## 3. Database, Storage & Auth Setup (Supabase)

1. Create a free project on [Supabase](https://supabase.com/).
2. Open **SQL Editor**, paste the entire `supabase/setup_all.sql` file, and click **Run**.
   - This creates all tables, PostGIS radius search RPCs, trending views, RLS policies, category seeds, and the **`listing-photos`** public storage bucket with user-scoped upload/delete rules.
   - `xyz733954@gmail.com` is automatically assigned `role = 'admin'` when registering (or updated immediately if already registered).
3. In **Supabase → Authentication → URL Configuration**:
   - Set **Site URL** to your production Cloudflare URL.
   - Add `<your-production-url>/auth/callback` and `http://localhost:3000/auth/callback` to **Redirect URLs**.
4. To manually promote any other user to admin:
   ```sql
   update public.profiles
   set role = 'admin'
   where id = (select id from auth.users where email = 'xyz733954@gmail.com');
   ```

## 4. Hosting on Cloudflare Workers from Git

1. Push this repository to GitHub (`https://github.com/sanu-on-git-hub/booksnearby`).
2. In [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Workers & Pages → Create → Workers → Import a repository**.
3. Authorize GitHub for `sanu-on-git-hub/booksnearby` (`main` branch).
4. Configure build settings:
   - **Project name:** `booksnearby` (matches `wrangler.jsonc`)
   - **Build command:** `npx opennextjs-cloudflare build`
   - **Deploy command:** `npx wrangler deploy` (or `npx opennextjs-cloudflare deploy`)
   - **Root directory:** `/` (default)
5. Add the environment variables from Section 1 under **Settings → Variables and secrets**, then trigger a redeploy.

## 5. Support & Grievance Email

All user-facing legal, safety, moderation appeal, and footer contact links use **`xyz733954@gmail.com`** (`lib/config/site.ts`).
