# Arthic

> Find colleges that fit you, see your chances, and keep every application in one place.

**Live application:** [www.arthic.tech](https://www.arthic.tech/)
**Community:** [Discord](https://discord.gg/Ercenz4v8u)

[![TypeScript](https://img.shields.io/badge/typescript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![Vite](https://img.shields.io/badge/vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/) [![Supabase](https://img.shields.io/badge/supabase-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/) [![Vercel](https://img.shields.io/badge/vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)

## Overview

Arthic is a free, account-based admissions workspace. The landing page stays short and product-focused: a direct hero, university logo wall, three clear steps, a stats strip, video previews, an eight-tool grid, and a short FAQ. Creating an account opens the workspace with a left sidebar and top bar: Overview, Profile, Chance Me, Universities, Applications, Essay, Costs, and Scholarships. A light and dark theme toggle is available across the site.

Accounts and saved work use Supabase. The browser talks to Supabase Auth and the `arthic_user_data` table with row-level security, so each user can only read and write their own row. Account creation goes through a small Vercel function (`frontend/api/signup.ts`) that uses the server-only Supabase secret to create an email-confirmed user. Google sign-in uses a second Vercel function (`frontend/api/google.ts`) that runs the OAuth code flow, finds or creates the Supabase user, and hands the browser a one-time sign-in token. Secrets are never sent to the browser.

## What is inside

- **Landing page:** direct hero with the camping owl artwork, a feature dropdown menu, 58 university logo tiles, 01/02/03 steps with a stats strip, four feature previews (Chance Me, Applications, Final Read, Cost planner), eight tool cards with custom 3D icons, a short FAQ, closing CTA with the owl artwork, and a minimal footer.
- **Auth:** a simple centered sign-in form with email and password, Google sign-in, and a night-scene image panel with crest tiles. Sessions persist, tokens refresh, and errors are clear. Tools are gated behind an account; there is no sample-profile option.
- **App shell:** left sidebar navigation with icons, a top bar with the page title, theme toggle, and account menu, and the same eight pages. On small screens the sidebar becomes a horizontal tab strip.
- **Theme:** light and dark themes with a toggle on the landing page, sign-in page, and app. The choice is saved in the browser.
- **Overview:** Guide Score, shortlist count, next deadline, next steps, suggested universities, and the profile archetype card.
- **Profile:** one compact form and a Guide Score across seven areas, with a profile archetype, six dimension bars, a radar chart, and the biggest improvement.
- **Chance Me:** pick any of the 150 universities or a school from your shortlist to see what stands out, what to improve, and how you stack up for your intended major, academics, and activities.
- **Universities:** 150 schools across Pakistan, the US, the UK, Canada, and Europe. Search, filter, add to shortlist, check balance, compare up to three schools, and get suggested picks.
- **Applications:** a seven-step deadline plan from your earliest deadline, a status tracker, and a per-school workspace with a deadline, a seven-item planning checklist, and notes for every shortlisted school.
- **Scholarships:** 11 aid programmes with region and level filters and saved items.
- **Essay Final Read:** rule-based checks viewed through three reader lenses (Academic, Community, Critical), with an accidental school-name check and up to eight saved versions you can restore. It never rewrites your essay.
- **Costs:** a per-school net price planner. Enter cost of attendance, grants and scholarships, and years of study to see yearly net price, multi-year total, and a saved plan for each university.
- **University logos:** 58 university logos and crests in `frontend/public/logos` as transparent PNG files with no tile or border. They belong to their universities and are used only to identify each school. Arthic is not affiliated with or endorsed by any university.
- **404 page:** a custom page at `frontend/public/404.html` with the 404 owl illustration, light and dark themes, and links back to home and the FAQ.

## Tech stack

- TypeScript + Vite, plain CSS design tokens, Poppins via `@fontsource/poppins`
- Supabase Auth and Postgres with RLS (`public.arthic_user_data`)
- Vercel static hosting plus serverless functions at `/api/signup` and `/api/google`
- Direct `fetch` clients for Supabase Auth and REST (no client SDK dependency)

### Environment variables

Client (Vercel, all targets):

```text
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable-key>
```

Serverless function only (Vercel, production + preview, sensitive):

```text
ARTHIC_SUPABASE_SECRET=<server-only-secret-key>
GOOGLE_CLIENT_ID=<google-oauth-web-client-id>
GOOGLE_CLIENT_SECRET=<google-oauth-web-client-secret>
```

Add `https://www.arthic.tech/api/google` as an authorized redirect URI on the Google OAuth client. For local sign-in tests, also add `http://localhost:5173/api/google`.

`SUPABASE_URL` and `SUPABASE_SECRET_KEY` are also accepted as fallbacks by the function. Never expose the secret key in the browser.

### Database

```sql
create table public.arthic_user_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  profile jsonb not null default '{}'::jsonb,
  shortlist jsonb not null default '[]'::jsonb,
  plan jsonb not null default '{}'::jsonb,
  statuses jsonb not null default '{}'::jsonb,
  prefs jsonb not null default '{}'::jsonb,
  essay jsonb not null default '{}'::jsonb,
  saved_scholarships jsonb not null default '[]'::jsonb,
  applications jsonb not null default '{}'::jsonb,
  costs jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
```

RLS is enabled with select, insert, update, and delete policies that require `auth.uid() = user_id`. Access is granted only to `authenticated`.

## Repository structure

```text
arthic/
├── frontend/
│   ├── api/
│   │   ├── google.ts
│   │   └── signup.ts
│   ├── public/
│   │   ├── logos/            # 58 university logos (PNG)
│   │   ├── videos/           # four looping feature previews (MP4 + WebP posters)
│   │   ├── images/           # owl logo, mascot art, night scene, crest tiles, Discord icon
│   │   ├── favicon.ico
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   ├── apple-touch-icon.png
│   │   ├── og-image.png
│   │   ├── robots.txt
│   │   ├── sitemap.xml
│   │   ├── llms.txt
│   │   └── site.webmanifest
│   ├── src/
│   │   ├── main.ts
│   │   ├── auth.ts
│   │   ├── profile.ts
│   │   ├── universities.ts
│   │   ├── scholarships.ts
│   │   └── styles.css
│   ├── index.html
│   ├── vercel.json
│   └── package.json
└── README.md
```

## Local development

```bash
cd frontend
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

For local sign-up testing, run through `vercel dev` or set the server environment variables above. Sign-in and cloud sync work directly against Supabase.

## Status and limits

- Guide Score, guide lines, cost bands, and entry test notes are broad planning guides, not official admissions data.
- University and scholarship lists are starter sets. Confirm requirements, deadlines, fees, and scholarship rules on official pages.
- Essay Final Read is rule-based. It is not an AI writer or a grammar score.
- Cost plans are illustrative estimates based on the numbers you enter. They are not financial aid offers.
- Application checklists are planning aids, not official requirement lists.
- The sign-up function creates email-confirmed accounts so users can start right away without a confirmation email.

## License

MIT
