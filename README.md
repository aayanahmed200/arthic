# Arthic

> Free university profile evaluation in one place. Check your profile, build a balanced university list and make a simple deadline plan. No account, no fees, no AI-written fluff.

**Live site:** [arthic.tech](https://arthic.tech/)

## What it does

- **Profile check** — enter your grades, tests, activities, awards, essays and intended major. Get a clear 0–100 guide score, a breakdown by area, your strengths and the next steps that help most.
- **University list** — browse a starter set of universities in the US, UK, Canada, Europe and Pakistan. Each one gets a simple fit label for your profile: stretch, target or safer. Add schools to your list and see whether it is balanced.
- **Deadline plan** — enter your earliest deadline and get a week-by-week checklist. Tick items off as you go.
- **Private by default** — everything stays in your browser with `localStorage`. No account, no server, no analytics, no AI chat.

## Honest limits

- The profile score is a simple guide built from the information you enter. It is not an official admissions index and it does not predict a decision.
- Fit labels are our own guide based on your score. They are not acceptance probabilities and not official admission data.
- The university list is a small starter set. Always check deadlines, tests and requirements on each university's official website.
- Arthic is independent and is not linked to any university.

## Stack

- Vite + TypeScript
- Plain CSS
- Browser `localStorage`
- Poppins via `@fontsource/poppins`

The site is a single static page with no backend.

## Run locally

```bash
cd frontend
npm install
npm run dev
```

Build and preview:

```bash
cd frontend
npm run build
npm run preview
```

## Repository structure

- `frontend/` — the site: `index.html`, `src/main.ts`, `src/profile.ts`, `src/universities.ts` and `src/styles.css`.
- `frontend/public/` — logo, favicons, manifest and `robots.txt`.
- `LICENSE` — MIT licence for the code. The Arthic name and wordmark are not covered by it.

## Deploy

Pushes to `main` deploy automatically through Vercel. The build runs `npm run build` in `frontend/` and serves `frontend/dist`.
