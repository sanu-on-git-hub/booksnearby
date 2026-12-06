# BooksNearby Launch & Cloudflare Git Deployment Guide

This project runs on **Next.js 16** with **@opennextjs/cloudflare** (`open-next.config.ts` and `wrangler.jsonc`) so it can deploy directly from GitHub to **Cloudflare Workers**.

## 1. Environment Variables

Set these in `.env.local` for local development and in **Cloudflare Dashboard → Workers & Pages → booksnearby → Settings → Variables and Secrets** for production:

| Variable | Required | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | For live backend | Your Supabase project URL (`https://<project-ref>.supabase.co`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | For live backend | Your Supabase anon/public key |
| `SUPABASE_SERVICE_ROLE_KEY` | Optional (server-only) | Admin/service-role operations when needed |
| `NEXT_PUBLIC_SITE_URL` | Recommended | Your production URL (e.g., `https://booksnearby.workers.dev` or custom domain) |

> Without Supabase keys configured, the app runs in safe local/demo fallback mode so routes and browsing still render cleanly.

## 2. Database & Auth Setup (Supabase)

1. Create a free project on [Supabase](https://supabase.com/).
2. Run the SQL migrations in `supabase/migrations/` in the Supabase SQL Editor (in filename order).
3. In **Supabase → Authentication → URL Configuration**:
   - Set **Site URL** to your production Cloudflare URL.
   - Add `<your-production-url>/auth/callback` and `http://localhost:3000/auth/callback` to **Redirect URLs**.
4. Create a storage bucket named `book-images` (public read, authenticated upload) for listing photos.
5. Promote your user account to admin in SQL when ready:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```

## 3. Hosting on Cloudflare Directly from Git

1. Push this repository to GitHub (`https://github.com/sanu-on-git-hub/booksnearby`).
2. Log in to the [Cloudflare Dashboard](https://dash.cloudflare.com/) → **Compute (Workers) → Workers & Pages → Create → Import a repository**.
3. Authorize GitHub and select `sanu-on-git-hub/booksnearby` (`main` branch).
4. Configure the build settings:
   - **Project name:** `booksnearby` (matches `wrangler.jsonc`)
   - **Build command:** `npx opennextjs-cloudflare build`
   - **Deploy command:** `npx opennextjs-cloudflare deploy`
   - **Root directory:** `/` (leave default)
5. Add the environment variables from Section 1 under **Variables and Secrets** before or right after the first deploy, then trigger a redeploy if added afterward.

## 4. Local Cloudflare Build & Preview Commands

```bash
npm test
npx tsc --noEmit
npm run lint
npm run cf:build
npm run preview
```

> Note: Keep `"build": "next build"` in `package.json` because `opennextjs-cloudflare build` invokes the Next.js build script internally.
