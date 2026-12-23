# CS Portal
**Computer Science Department – Student Platform** · Learn. Code. Innovate. Succeed.
Designed & Developed by **Zahraa Sameer** (Founder & Developer). An independent student initiative, not an official university website.

## Stack
React 19 + TypeScript, Tailwind CSS 4, Lucide icons (via `react-icons/lu`), Supabase (PostgreSQL, Auth, Storage), built with esbuild, hosted on Vercel.
Supabase is called through its HTTP APIs by the small client in `src/lib/supabase.ts` (the official SDK is not used).

## Setup
1. **Create a Supabase project** at supabase.com.
2. **SQL Editor:** run all of `supabase/schema.sql`, then `supabase/seed.sql` (sample content). Each runs once, on a new project.
3. **GitHub:** create a repository and upload the contents of this folder (never upload `.env`).
4. **Vercel:** *Add New → Project*, import the repository, and add two environment variables:
   - `SUPABASE_URL` – your project URL
   - `SUPABASE_ANON_KEY` – the **anon / publishable** key (never `service_role` or `sb_secret_`; the build refuses them)
   Then deploy. After changing a variable, redeploy.
5. **Supabase → Authentication → URL Configuration:** set *Site URL* to your Vercel address and add it to *Redirect URLs* (needed for confirmation and password e-mails). Supabase's built-in e-mail service is heavily rate limited, so configure your own SMTP before inviting a class.
6. **Make yourself administrator:** sign up on the site, then run in the SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```

## Run locally
    npm install
    cp .env.example .env     # fill in your two values
    npm start                # http://localhost:5173

## Using it
| Role | Can do |
|---|---|
| Student | Browse, quizzes, favorites, progress, planner, submit projects |
| Content editor | Subjects, files and materials, learning paths |
| Administrator | Everything, including users, quizzes, announcements, project approval, feedback |

Replace the `Sample:` subjects, placeholder PDFs, example quizzes and example announcements from **Admin dashboard** with official material. Upload only material you are allowed to share.

## Structure
    src/lib         Supabase client, app state (auth, language, theme), router
    src/components  Layout, shared UI, resource card
    src/pages       One file per area
    supabase/       schema.sql (tables, functions, RLS, storage), seed.sql
    tests/          Local browser and security tests

## Database and security
- Row Level Security is on for every table. Private data (profiles, planner, favorites, results) is visible only to its owner; administrators can see profiles.
- Sign-up always creates a student; only an administrator (or the SQL Editor) can change roles.
- Quiz answers are readable by administrators only. Questions are picked and graded by database functions, which also enforce the time limit.
- Student projects are always created as `pending`.
- Both storage buckets are **public**: anyone with a file's exact link can open it, including a screenshot awaiting review. Do not upload private files.
- The contact form accepts anonymous messages and has no spam protection; add a CAPTCHA if it is abused.
- Notifications are in-site only (no browser push). Planner reminders show while the site is open.
- Lectures are `resources` rows of type `lecture`, also exposed as the `lectures` view. "Users" are Supabase `auth.users` plus `profiles`.

## Tests
`sh tests/run.sh` (needs PostgreSQL, Python with `flask` and `playwright`). It loads the real schema into a throwaway database and drives the site in Chromium. Supabase itself is **imitated** by `tests/mock_supabase.py`, so after deploying, check sign-up e-mail, password reset, uploads and downloads on the live site.
