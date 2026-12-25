# Arthic Frontend

> The Vite and TypeScript marketing site for Arthic, together with the Vercel serverless API it calls.

[![TypeScript](https://img.shields.io/badge/typescript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![Vite](https://img.shields.io/badge/vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/) [![Vercel](https://img.shields.io/badge/vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/) [![PostgreSQL](https://img.shields.io/badge/postgresql-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](https://www.postgresql.org/)

## Overview

The frontend is the public Arthic site: informational pages for Pakistani entrance and competitive exams, waitlist and job-application forms, and an interactive practice-session preview built around original sample questions.

It runs against the same-origin Vercel API in `api/`, and can alternatively be pointed at the optional standalone Express backend. The deployed site is static apart from those serverless routes.

## Highlights

- Multi-page Vite site with shared navigation and styles.
- Subject, study-method, pricing, career, waitlist, application, privacy, terms and cookie pages, plus a custom 404.
- Waitlist and job-application forms backed by server-side endpoints.
- Responsive pages with progressive enhancement and reduced-motion support.
- Interactive study practice with answer checks, explanations and a question report button.
- Free study tools: an exam-date sprint plan that counts down to your saved exam date and builds each day from weak topics and due reviews, a quick timed mock, a full-length mock that matches each exam's published subject pattern, a readiness check that shows a rough level per subject, a local study loop with an exam countdown, weak-topic set, spaced review and mistakes-only pool saved in this browser, shareable result cards for mocks and progress, printable revision notes built from question takeaways, and an installable offline practice mode with 10 saved questions per track.
- Study-tool emails through Resend: email me this plan, email my progress summary, and an optional daily countdown nudge with an unsubscribe link in every message. Every address is saved on the updates list.
- Exam landing pages with subject study guides, topic lists and sample questions for LCAT, NUST NET and MDCAT, plus the separate CSS MPT home and guides.
- Admin-protected question bank supporting creating, editing, previewing, publishing, unpublishing and archiving; editing a published item returns it to draft for review.

## Implementation

The pages are hand-written HTML with one stylesheet, built by Vite without a framework, so navigation stays shared and the site ships as static files. The practice preview is the only JavaScript-heavy page and asks the API for its questions.

The API in `api/` is a set of Vercel serverless functions written in TypeScript against PostgreSQL through `pg`. The waitlist and application endpoints create their own tables on first use. The student schema is prepared by an admin-protected endpoint that never opens sign-up by itself, and identity checks verify a Supabase access token against the Auth service instead of trusting client-supplied profile data. Question-bank items stay drafts until each has an answer, an explanation and a takeaway.

The build is what keeps the two halves honest: it type-checks the frontend and the API files, runs the identity, practice and question-bank validation and access checks, and then builds the static site. Those checks are also kept as a separate script that runs without contacting a live Supabase project or writing to the database.

## Repository structure

- `index.html`, `subjects.html`, `method.html`, `pricing.html`, `careers.html`, `waitlist.html`, `apply.html` — the marketing pages.
- `lcat.html`, `net.html`, `mdcat.html`, `css-mpt.html` and the 24 `{exam}-{subject}.html` guides — school exam pages, the CSS MPT home, and subject study guides.
- `plan.html` — the free one-week study plan with four exam track tabs.
- `privacy.html`, `terms.html`, `cookies.html`, `404.html` — policy and fallback pages.
- `practice.html` — the interactive practice page with practice, timed mock, full-length mock and readiness check modes.
- `src/` — shared styles and page scripts.
- `api/study/` — the versioned sample question sets, the question feed and the answer check.
- `api/student/` — Supabase token verification, the current-student route and workspace status.
- `api/admin/` — the admin-only question bank and student-schema endpoints.
- `scripts/` — the validation and access tests run as part of the build.

## Status and limitations

Student sign-in is not open: it stays unavailable until sign-up UI, verified email and recovery, age-appropriate consent, privacy terms and deletion procedures are ready. Practice works without an account: answered questions, mistakes, the review schedule and exam dates stay in the browser's local storage, and a student can clear them from the practice page. Nothing is synced to a server. The questions are original Arthic content, not official past papers; `api/study/questions.ts` serves the versioned sample set and remains the fallback until the database has published content. Question reports are sent through `api/study/check.ts` (report action) and reviewed in the admin reports tab.

The API needs a PostgreSQL connection string and the admin credentials from `.env.example` in its server environment, and Supabase settings belong only there, never in frontend variables. Without a database connection the site still loads and routes that need storage return a clear not-configured response. `VITE_API_BASE` exists solely for pointing the site at the standalone Express backend. The AI mentor and synced learner progress are still in development, and the product is English-only.

## License

The code is MIT licensed; see [`../LICENSE`](../LICENSE). The Arthic name and wordmark are not covered by that license.
