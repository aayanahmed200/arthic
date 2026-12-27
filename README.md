# Arthic

> Your university journey, figured out. A free, browser-first university admissions companion for Pakistan and international applicants.

**Live application:** [www.arthic.tech](https://www.arthic.tech/)
**Community:** [Discord](https://discord.gg/Ercenz4v8u)

[![TypeScript](https://img.shields.io/badge/typescript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![Vite](https://img.shields.io/badge/vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/) [![CSS](https://img.shields.io/badge/CSS-663399?style=for-the-badge&logo=css&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS) [![Vercel](https://img.shields.io/badge/vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)

## Overview

Arthic helps students go from checking their profile to choosing universities, finding scholarships and organising their applications. It follows five pillars: assess, discover, compare, prepare and apply.

The site is free and needs no account. Everything stays in the browser with `localStorage`. There is no backend, no tracking and no essay-writing AI.

## Highlights

- **Profile check and Guide Score:** grades, curriculum, class rank, SAT/ACT, English test, field, extracurriculars, leadership, awards, projects and major story become a 0-100 score across seven areas. Includes a breakdown, strengths, next steps, a what-if simulator and a downloadable text report.
- **Chance Me:** each university gets a Reach, Target or Likely label with reasons, gaps and next steps. Labels are guides, not acceptance probabilities.
- **University Matcher and shortlist:** 36 starter universities across Pakistan, the US, the UK, Canada and Europe. Filter by region, field and cost band. Save a shortlist, check its balance, get suggested picks and compare up to three schools.
- **Application Planner:** seven dated tasks from your earliest deadline, a countdown and a per-school application status tracker.
- **Scholarship Finder:** 11 scholarships and aid programmes for Pakistani and international students, with region and level filters and local saves.
- **Essay Studio:** local checks for generic phrases, repeated words, long sentences, paragraph shape and concrete detail. It points out problems and never rewrites the essay.
- **Pakistan-first data:** 12 Pakistani universities, entry test notes for NET, FAST and ECAT, and support for FSc, O Levels, A Levels, IB, AP and US high school profiles.
- **Brand assets:** owl logo, mascot, illustration set, footer campus art and owl avatars are stored in `frontend/public`.

## Roadmap

The next modules are listed in the site's Community section: an AI admissions mentor that understands your profile, verified admitted student profiles, a mentor network, a document vault and CV builder, a parent view with student-controlled sharing, and interview practice.

## Tech stack

- TypeScript + Vite for the static web app
- Plain CSS with a small set of design tokens
- Poppins via `@fontsource/poppins`
- Browser `localStorage` for profile, shortlist, plan, statuses, preferences, essay draft and saved scholarships
- Vercel for static hosting

TypeScript and Vite are used instead of Rust because the app is fully static and browser-only. A Rust/WASM layer would add build and tooling cost without a runtime benefit here.

## Repository structure

```text
arthic/
├── frontend/
│   ├── index.html
│   ├── vercel.json
│   ├── public/
│   │   ├── images/
│   │   ├── favicon.ico
│   │   ├── icon-192.png
│   │   ├── icon-512.png
│   │   ├── apple-touch-icon.png
│   │   ├── og-image.png
│   │   ├── robots.txt
│   │   ├── sitemap.xml
│   │   ├── llms.txt
│   │   └── site.webmanifest
│   └── src/
│       ├── main.ts
│       ├── profile.ts
│       ├── universities.ts
│       ├── scholarships.ts
│       └── styles.css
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

## Status and limits

- Guide lines, cost bands and entry test notes are broad starter guides. They are not official admissions data.
- The university and scholarship lists are small starter sets. Always confirm requirements, deadlines, fees and scholarship rules on official pages.
- Essay Studio is a local rule-based check. It is not an AI writer or an official grammar score.
- Profile, shortlist, plan, tracker, essay draft and scholarship saves live only in the current browser. Use "Clear my data" in the footer to remove them.
- The roadmap modules are not built yet and are marked as upcoming on the site.

## License

MIT
