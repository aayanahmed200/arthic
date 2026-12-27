# Arthic

> Free university profile evaluation in one place: check your profile, build a balanced university list and make a simple deadline plan.

**Live application:** [arthic.tech](https://arthic.tech/)

[![TypeScript](https://img.shields.io/badge/typescript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/) [![Vite](https://img.shields.io/badge/vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/) [![CSS](https://img.shields.io/badge/css-663399?style=for-the-badge&logo=css&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS) [![Vercel](https://img.shields.io/badge/vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)](https://vercel.com/)

## Overview

Arthic turns the information students already have into a clear guide for university applications. A short profile form scores five areas out of 100, a searchable university starter list shows stretch, target and safer choices for that score, and a deadline plan turns the earliest deadline into a week-by-week checklist.

The site is free and needs no account. Everything stays in the browser with `localStorage`; there is no backend, tracking or AI chat.

## Highlights

- Profile check for grades, curriculum, class rank, SAT, English test, activities, awards, essays and major fit.
- Guide score out of 100 with a breakdown by area, strengths and the three next steps that help most.
- Sample profile button that fills the form so a new visitor can see the whole flow in one click.
- Searchable university starter list across the US, UK, Canada, Europe and Pakistan, with stretch, target and safer labels and a list-balance check.
- Deadline plan with a countdown, dated milestones and checkboxes that stay saved.
- Browser-only storage with clear-data controls and no sign-up.

## Implementation

The frontend is a single Vite page written in TypeScript with plain CSS and Poppins. `src/profile.ts` holds the scoring rules, `src/universities.ts` holds the university guide lines and fit labels, and `src/main.ts` handles form state, saved data and rendering.

Vercel runs `npm run build` in `frontend/` and serves `frontend/dist`. There are no serverless functions, database tables or environment variables.

## Repository structure

- `frontend/index.html` — the single-page layout and copy.
- `frontend/src/main.ts` — form handling, saved state, search, list balance and deadline plan.
- `frontend/src/profile.ts` — profile types, validation and scoring rules.
- `frontend/src/universities.ts` — university starter list, fit labels and balance logic.
- `frontend/src/styles.css` — warm-paper design tokens, layout and responsive styles.
- `frontend/public/` — logo, favicons, manifest, social image, robots, sitemap and `llms.txt`.
- `.github/workflows/verify.yml` — installs and builds the frontend on pushes and pull requests.

## Status and limitations

The profile score is a simple guide built from the answers entered. It is not an official admissions index and it does not predict a decision. The stretch, target and safer labels come from our own guide lines, not acceptance rates or official admission data. The university list is a small starter set of 24 schools; always check deadlines, tests and requirements on each university's official website. Arthic is independent and is not linked to any university.

Saved profiles, lists and plans stay in one browser and do not sync between devices. The site is English-only.

## License

MIT. See [LICENSE](LICENSE).
