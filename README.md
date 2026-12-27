# Arthic

> **Your university journey, figured out.** A calm, privacy-first workspace for understanding your profile, exploring university options and planning the next application steps.

**Live site:** https://arthic.tech/  
**Community:** https://discord.gg/Ercenz4v8u

## What Arthic does today

Arthic brings three practical parts of the admissions journey together:

- **Assess your profile.** Enter grades, curriculum, class rank, SAT, English qualification, activities, awards, essay progress and intended field. Get a transparent 0–100 profile-strength guide, category breakdown, strengths and suggested next steps.
- **Explore universities.** Search a 24-university starter directory across Pakistan, the US, UK, Canada and Europe. See an illustrative guide-fit label, save options to a shortlist and review its balance.
- **Plan applications.** Add an upcoming deadline to create a backwards-planned checklist. Tick milestones off and return to your saved progress.

The dashboard brings the profile, shortlist and plan into one view. A context-aware next step helps students decide what to do next without forcing a daily streak or public ranking.

## Principles

Arthic is designed around student choice, useful feedback and supportive progress:

- Students choose their own priorities and pace.
- Feedback explains a guide score rather than hiding its calculation.
- Milestones make larger tasks easier to begin.
- Progress is visible without public leaderboards, streak penalties or shame-based reminders.
- The default experience is account-free and browser-first.

## Privacy and data

The current release stores the profile, shortlist and application checklist in the visitor's browser using `localStorage`. There is no account system, server-side student profile, remote database, AI chat or analytics integration in this release. Clearing site data or changing browsers can remove or separate saved information. The site includes a local-data reset control.

Do not enter highly sensitive identity or financial documents: the current release is not a document vault.

## Important limitations

- The guide score is an illustrative profile-strength aid, not an official admissions index or an admission probability.
- University fit labels are based on internal guide lines. They are not validated admission odds or official university thresholds.
- The directory contains 24 starter entries, not a comprehensive or live university database.
- Fees, deadlines, programme availability, admission requirements and scholarships are not live-synced. Confirm them on each university's official website before making decisions.
- Arthic is independent and is not affiliated with the universities listed.
- Scholarship matching, essays, mentor matching, document storage, parent access, AI guidance and verified admitted-student profiles are roadmap ideas, not currently implemented features.

## Stack

- Vite
- TypeScript
- Plain CSS
- Poppins font assets via `@fontsource/poppins`
- Browser `localStorage`
- Vercel static deployment

Rust is not used because this project is a lightweight browser-based frontend; TypeScript is the direct, maintainable fit for the current application.

## Run locally

```bash
cd frontend
npm install
npm run dev
```

Build and preview:

```bash
npm run build
npm run preview
```

## Project structure

- `frontend/index.html` — accessible page structure, copy and search metadata.
- `frontend/src/main.ts` — browser state, profile form, saved shortlist, planner, dashboard and interactions.
- `frontend/src/profile.ts` — profile input validation and guide-score calculation.
- `frontend/src/universities.ts` — starter university data and illustrative guide-fit logic.
- `frontend/src/styles.css` — responsive visual system and component styles.
- `frontend/public/` — mascot, favicons, social preview, manifest and search-crawler resources.
- `.github/workflows/verify.yml` — TypeScript build verification.

## Deployment

Vercel builds the `frontend/` project with `npm run build` and publishes `frontend/dist`. The repository's verification workflow runs the same production build on pushes and pull requests.

## License

MIT. See [LICENSE](LICENSE). The Arthic name and visual identity are separate from the software licence.
