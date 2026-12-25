# Deploying arthic

One deploy: the frontend and the `/api` serverless functions ship together as a single Vercel project, backed by a Postgres database (Supabase's free tier is the easy path, but nothing in the code is Supabase-specific — any Postgres connection string works), with `arthic.tech`'s DNS pointed at Vercel.

Do the database first; Vercel needs its connection string.

## 1. Database — Supabase (or any Postgres)

1. Create a free project at [supabase.com](https://supabase.com) — pick a name, region, and database password (save that password, you'll need it in the next step).
2. In the new project: **Project Settings → Database → Connection string**. Copy the **URI** under "Connection pooling" (transaction mode) — serverless functions open a lot of short-lived connections, and the pooled connection string is built for that; the direct (non-pooled) string will work too but can exhaust Postgres's connection limit under real traffic.
3. Paste your real database password into the copied string in place of the `[YOUR-PASSWORD]` placeholder. That whole string is what `POSTGRES_URL` gets set to in the next step.

Already have a Postgres database somewhere else (Neon, RDS, your own instance)? Skip Supabase entirely and use that connection string instead. The deployed functions use `pg` (node-postgres) and expect a standard Postgres URI. For Supabase, use the transaction pooler connection string described above.

The waitlist and application endpoints create their own `subscribers` and `applications` tables on first use through `ensureTables()`. The student workspace schema is separate and is **not** created by public form traffic.

After the redesigned branch is deployed to a review environment with `POSTGRES_URL` and the admin credentials configured, an administrator can prepare the additive student tables once:

```bash
curl -X POST "https://YOUR-DEPLOYMENT/api/admin/student-schema" -u "$ADMIN_USER:$ADMIN_PASSWORD"
```

This creates the student account, provider-session, question-bank, study-session, answer and data-request tables. It also adds question instruction/archive fields and seeds the three original demo questions as drafts; it never overwrites existing edits. It does not create student accounts, accept student information or open sign-up.

The question-bank editor is available at `/admin` → **question bank**. It uses the existing server-side admin credentials. New questions are drafts. Publishing requires an answer, explanation and takeaway; licensed or public-domain entries also require a source/permission note. Only published, non-archived records are returned by the database-backed student feed. The public practice preview falls back to the original sample questions until there are published records.

## 2. Vercel

1. Import this repo into Vercel. In the project's settings, set **Root Directory** to `frontend`. Vercel auto-detects the Vite build from [`frontend/vercel.json`](frontend/vercel.json) and picks up every file under `frontend/api/` as a serverless function automatically — no extra config needed for routing.
2. Add these under Project Settings → Environment Variables:

   | Variable | Value |
   | --- | --- |
   | `POSTGRES_URL` | the connection string from step 1 |
   | `ADMIN_USER` | whatever username you want for `/admin` |
   | `ADMIN_PASSWORD` | a real password — pick one, don't leave it blank |
   | `TELEMETRY_SALT` | any long random string — salts the daily visitor hash |

   All four are read at request time by the serverless functions (not baked in by Vite), so a change takes effect on the next request — though Vercel does need at least one deployment to exist before project environment variables take effect on it at all.
3. Add the domain: Project Settings → Domains → add `arthic.tech` (and `www.arthic.tech` if you want that to work too). Vercel shows the exact DNS records to set — typically an `A` record on the root and a `CNAME` on `www`. Add those at whichever registrar manages the domain; Vercel's domain page confirms once they've propagated.

## Sign-in email sender (Resend)

Supabase's built-in mailer is for testing only and has a low hourly limit. Arthic sends sign-in links itself through Resend when three server-only variables are set:

| Variable | Value |
| --- | --- |
| `RESEND_API_KEY` | Resend API key with sending access |
| `SUPABASE_SECRET_KEY` | Supabase secret key (`sb_secret_...`) or legacy `service_role` key; never expose it to the browser |
| `SIGNIN_EMAIL_FROM` | sender on a domain verified in Resend, for example `Arthic <no-reply@auth.arthic.tech>` |

1. Create a Resend account and add the sending domain, for example `auth.arthic.tech`.
2. Add the SPF, DKIM and MX/CNAME records Resend shows at the DNS provider for `arthic.tech`.
3. Wait until Resend shows the domain as verified, then create an API key with sending access.
4. Set the three variables in Vercel for Production and Preview, then redeploy.

The server asks Supabase Auth for a one-time sign-in link and sends it through Resend's HTTPS API. If any of the three variables is missing, the server falls back to the Supabase default mailer so sign-in keeps working. Resend's free plan allows 100 emails per day and 3,000 per month. If a provider fails, the endpoint returns a generic error and logs only the provider status and error name, never the email address or sign-in link.

## HTTPS — free and automatic, nothing to buy

Vercel provisions a free SSL certificate (via Let's Encrypt) for every domain on a project automatically, as soon as its DNS is verified and propagated. Nothing to configure beyond adding the domain and its DNS records in step 3 above.

If the site is loading over plain HTTP, or a browser is warning about the connection:

- **DNS hasn't finished propagating.** Project Settings → Domains in Vercel shows "Valid Configuration" once the certificate is actually issued; propagation can take anywhere from a few minutes to ~48 hours depending on the registrar.
- **The DNS records don't quite match.** Re-check the `A` record (root) and `CNAME` (`www`) against exactly what Vercel's Domains page shows for this project — a stale or slightly-off record is the most common cause of a stuck certificate.
- **Something links to `http://arthic.tech` directly.** Vercel forwards all HTTP requests to HTTPS with a `308` redirect automatically, so this self-heals, but it's worth keeping canonical links, Open Graph/Twitter image URLs, and any external links on `https://`.

`frontend/vercel.json` also sets `Strict-Transport-Security: max-age=63072000; includeSubDomains` on every response — once a visitor has loaded the site over HTTPS once, their browser will refuse to try plain HTTP again for two years, without waiting on a redirect.

## Admin panel

Usage counts and API failures are at `https://arthic.tech/api/admin/analytics` — open it in a browser for a readable report (`?days=30` for a month), or request JSON with `Accept: application/json`. It uses the same `ADMIN_USER` / `ADMIN_PASSWORD`. Leave `TELEMETRY_SALT` unset and events are still counted, just without counting individual visitors.

`https://arthic.tech/admin` — same origin as the site itself. It is not a static file: `vercel.json` rewrites `/admin` to `/api/admin/page`, which asks for the `ADMIN_USER` / `ADMIN_PASSWORD` you set in step 2 before it sends any markup. The page sources live in `frontend/admin/` (outside `public/`, so they are never copied into `dist/`) and `scripts/build-admin-page.mjs` inlines them into the route at build time. One tab: the waitlist (list + copy-all-emails for pasting into whatever you actually send mail through — the panel doesn't send email itself).

## Rate limiting

The public `/api/subscribe` and `/api/apply` endpoints use a Postgres-backed fixed-window limiter in `frontend/api/_rate_limit.ts`. It stores counters in the shared database so limits work across stateless Vercel function invocations. If the limiter's database operation fails, its current implementation fails open and logs the failure; Vercel Firewall rules can provide an additional edge-level control.

## Self-hosting instead of Vercel + Postgres

`backend/` is a complete, independent alternative: Express + `node:sqlite`, meant for Render specifically (see [`backend/render.yaml`](backend/render.yaml) and [`backend/README.md`](backend/README.md)). It predates arthic's current product and still carries a `/api/journal` route from that earlier version — nothing in the current site calls it, so treat it as vestigial rather than something to wire up. Its `/api/subscribe` (and admin `/api/subscribers`) routes still match what the current waitlist form expects, so it remains a valid option if you'd rather run a normal Node server than Vercel serverless functions + Postgres for that one form. It doesn't cover job applications — those only exist in the Vercel API.

If you go this route, point the frontend at it instead of same-origin: set `VITE_API_BASE` to the Render service's URL at build time (see `frontend/README.md`), and don't set `POSTGRES_URL` in Vercel — leaving it unset means `frontend/api/*` simply 503s instead of being used. Run one or the other for a given deployment, not both; nothing breaks if you do, it just means subscribe requests always go wherever `VITE_API_BASE` points, and the unused API becomes dead weight.

## After that

The Vercel project redeploys automatically on every push to `main`. Nothing about the deploy process above needs touching again for routine updates — checking the waitlist or reviewing applications goes through `/admin`, not a redeploy.


## Student account readiness

The student workspace tables are preparatory only. Student accounts are not open, and there is currently no sign-up, login, email-verification or account-recovery flow. Before collecting student information, choose and configure a managed identity provider, implement verified email and recovery, review the privacy notice and terms for the intended student age range, and define consent, support, export and deletion procedures. Do not turn on account creation before those pieces are in place.

The schema stores an external identity-provider subject instead of a locally managed password. Server-side session records are designed to keep only a hash of the session token, not the raw token. The design keeps password management with a future identity provider and stores only session-token hashes, not raw session tokens. See the [OWASP Password Storage guidance](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) and [Session Management guidance](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html).

## Tests, CI and CD

`.github/workflows/verify.yml` runs on every push to `main` and every pull request:

1. `npm ci`, then `npm audit --omit=dev --audit-level=high` (production dependencies only).
2. `bun scripts/test-secrets.mjs` (no tracked `.env`, no live-looking keys).
3. `npm run build` (TypeScript, API typecheck, every API/bank test, Vite build).
4. `bun scripts/test-unit.mjs` (score bands, countdown, progress, sprint plan, offline pack).
5. `bun scripts/test-seo.mjs` (sitemap, robots, llms.txt, titles, canonicals, social cards, JSON-LD, internal links, image budgets, basic accessibility).
6. `bun scripts/test-regressions.mjs` (fixed bugs stay fixed).
7. `bun scripts/test-endpoint-auth.mjs` (admin routes reject unauthenticated calls, private student routes need a token, public writes are rate limited).
8. `bun scripts/smoke.mjs` (built pages, assets, 404, public files, `vercel.json` rules).
9. `bun scripts/audit.mjs` (contrast, headings, phone layout, interactive states).
10. `bun scripts/test-devices.mjs` (six viewport widths and a throttled slow-3G pass).

The same scripts run locally with `bun scripts/<name>.mjs` after `bun run build`. `npm run test:api` runs the API and data tests alone.

CD is Vercel's Git integration: a pull request gets a Preview deployment, and a push to `main` builds and promotes Production. The GitHub workflow does not deploy and holds no Vercel token.

## Staging

Vercel Preview deployments are the staging environment: every branch or pull request gets its own HTTPS URL. To keep preview traffic away from real data, set Preview-only `POSTGRES_URL` to a separate staging database (or a Supabase branch) and use a different `ADMIN_PASSWORD` and `CRON_SECRET` in Preview. Never point Preview at the production database for form or write tests. Preview URLs are public by default; enable Vercel Authentication (Deployment Protection) if the staging site should be private.

## Rollback plan

1. Open Vercel → the project → Deployments. Find the last good Production deployment and choose **Promote to Production** (an instant rollback of code and static files).
2. If the bad change is in Git, run `git revert <commit>` and push to `main` so the next deploy matches the rollback.
3. Database changes are additive (`CREATE TABLE IF NOT EXISTS`, added columns). Do not run destructive migrations in the same deploy as a code change; take a backup first.
4. After a rollback, check the home page, `/study-preview.html`, `/api/study/questions`, and `/admin` analytics for errors.

## Backups and restore drills

`frontend/scripts/backup-db.mjs` runs `pg_dump` against `POSTGRES_URL` and writes a timestamped SQL file to `backups/` (gitignored):

```bash
cd frontend
POSTGRES_URL="postgres://..." bun scripts/backup-db.mjs
```

Restore only into a separate scratch database, never production:

```bash
RESTORE_DATABASE_URL="postgres://..." bun scripts/restore-db.mjs ../backups/arthic-YYYY-MM-DD.sql
```

The restore script refuses to run if `RESTORE_DATABASE_URL` is missing or equals `POSTGRES_URL`, then verifies that public tables exist. Both scripts need the Postgres client tools (`pg_dump`, `psql`).

Choose a schedule: Supabase's managed daily backups (or point-in-time recovery on a paid plan) cover the database automatically, or run `backup:db` from a scheduled machine and store the file outside the repository. Run a restore drill after any schema change and at least once a quarter, then record which tables and row counts were checked. These scripts were not run here because this workspace has no database connection.

## Secrets and key rotation

Secrets live only in Vercel Project Settings → Environment Variables (and in a local `.env`, which is gitignored). `.env.example` holds names only. `scripts/test-secrets.mjs` fails CI if a tracked `.env` or a live-looking key appears.

Rotate a credential immediately if it was ever shared in chat, a screenshot, a commit or a log. Rotate these from their dashboards, update Vercel, then redeploy: Postgres password (`POSTGRES_URL`), `ADMIN_PASSWORD`, `RESEND_API_KEY`, `SUPABASE_SECRET_KEY`, `CRON_SECRET`, `TELEMETRY_SALT`, any `ALERT_WEBHOOK_URL` token. This review found no key committed in the repository; it cannot tell whether a key was shared outside it.

## Monitoring, analytics and alerting

- Analytics is first-party and cookie-less (`/api/track` → `analytics_events`), with page views, calls to action, form and practice events, client errors and `web_vitals` (LCP, CLS, INP) sent once per page view. Read it at `/admin/analytics` (Basic auth). Data is deleted after 90 days.
- API 5xx errors are stored in `api_errors` and shown in the same admin report.
- Set `ALERT_WEBHOOK_URL` to a Slack-compatible or JSON webhook to get a message for each recorded API error. Leave it unset to disable pushes.
- Uptime monitoring is `.github/workflows/uptime.yml`: every 15 minutes it checks the home page, practice page, question feed and sitemap on `https://www.arthic.tech`. A failed run sends the usual GitHub Actions failure email to the repository owner. Enable GitHub notifications to receive it.

## Spend caps and billing alerts

These are account settings and cannot be stored in this repository:

1. Vercel → team/project → Settings → Billing / Spend Management: set a spend cap or pause-on-limit so a traffic spike or bug cannot run up an unlimited bill. Hobby projects cannot exceed the included allowance, but add a budget alert email anyway.
2. Supabase (or the database provider) → Organisation → Billing: set a monthly spend cap and a low-usage email alert.
3. Resend → Settings → Usage: the free plan is limited to 100 emails/day and 3,000/month; check the usage warnings are sent to an address you read.

## Email authentication (SPF, DKIM, DMARC)

Resend gives the exact SPF and DKIM records when you add the sending domain (for example `auth.arthic.tech`). Add those at your DNS provider and wait for Resend to show **Verified**.

For DMARC, add a TXT record at the sending domain:

```
_dmarc.arthic.tech  TXT  "v=DMARC1; p=none; rua=mailto:hello@arthic.tech"
```

Start with `p=none` to collect reports, then move to `p=quarantine` and `p=reject` once the reports look clean. Check the records with `dig TXT _dmarc.arthic.tech` and send a test sign-in and study email. This needs access to the DNS provider, so it cannot be done from the repository.

Domain and SSL are already handled by Vercel: add `arthic.tech` under Project Settings → Domains, set the shown A/CNAME records at the registrar, and Vercel issues and renews the TLS certificate automatically. HTTPS is enforced by HSTS in `frontend/vercel.json`.

## Accounts, password reset, email verification and deletion

Student accounts remain closed, so there is no password to reset and no account deletion UI to test. Sign-in is email magic link through Supabase Auth; Supabase verifies the email address before the API accepts the token (`email_unverified` is rejected), and sign-in links expire. Account deletion and data requests are handled by email at `hello@arthic.tech` as stated in the privacy policy; local-only progress can be cleared from the practice page. Do not open accounts until a self-service delete flow and recovery process exist.

## Cookie consent

Arthic sets no cookies. Analytics is cookie-less and does not store a visitor ID, and browser storage is local practice data only. Because no cookies or third-party trackers are used, a consent banner is not required. The `cookies.html` page explains what is stored and how to clear it.

## AI features

There is no model API call, prompt or model fallback in this repository. The planned AI mentor is not implemented, so prompt-injection tests, token-limit handling, model fallbacks and model evals do not apply yet. Add them with the feature before enabling it.

## SEO, AEO and accessibility

- `public/sitemap.xml` lists every indexable page (including revision notes and sign-in). `public/robots.txt` blocks `/admin` and points at the sitemap. `public/llms.txt` gives answer engines a plain summary and key links.
- Every indexable page has a unique title and description, canonical URL, Open Graph and Twitter card (`og-image.png`), favicon, and valid `WebPage`/`BreadcrumbList` JSON-LD. Error pages (`404.html`, `500.html`) are `noindex`.
- Accessibility: the audit checks contrast and control states; `test-seo.mjs` checks language, one `h1`, skip link, image alt text, form labels and heading basics. Practice flow still needs a screen-reader pass before launch.

## Caching

`frontend/vercel.json` sets one-year immutable caching for hashed `/assets/*` and `/fonts/*`, `no-cache` for `/sw.js`, one-week caching for images/icons, and security headers (HSTS, `nosniff`, frame deny, referrer policy, permissions policy) on every route.
