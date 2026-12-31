// Rebuilds all static menu pages with a shared layout, header and footer.
// Run from frontend/: bun scripts/build-pages.mjs

import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { featurePages, rankingPages, reviews } from "./page-data.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const frontend = path.resolve(here, "..");
const pagesDir = path.join(frontend, "pages");

const indexHtml = readFileSync(path.join(frontend, "index.html"), "utf8");
const footerHtml = indexHtml.match(/<footer class="site-footer">[\s\S]*?<\/footer>/)?.[0];
if (!footerHtml) throw new Error("Could not find homepage footer");

const existingFaq = readFileSync(path.join(pagesDir, "faq.html"), "utf8");
const headerHtml = existingFaq.match(/<header class="landing-header">[\s\S]*?<\/header>/)?.[0];
if (!headerHtml) throw new Error("Could not find page header");

const CTA = `        <section class="cta-section">
          <div class="container">
            <div class="cta-card">
              <div class="cta-card__copy">
                <h2>Your next application starts here.</h2>
                <p>Create a free account and bring your profile, shortlist, deadlines, and essays into one place.</p>
                <a class="btn btn--primary btn--lg" href="/#/signup">Create free account</a>
              </div>
              <img class="cta-card__art" src="/images/owl-hero.webp?v=2" width="2000" height="918" alt="" loading="lazy" />
            </div>
          </div>
        </section>`;

function mark(word) {
  return `<span class="mark">${word}<svg class="mark__line" viewBox="0 0 220 14" preserveAspectRatio="none" aria-hidden="true"><path d="M5 10C62 3 154 4 215 8" fill="none" stroke="#e3a33a" stroke-width="7" stroke-linecap="round" /></svg></span>`;
}

function tokens(html) {
  return html.replace(/\[\[mark:(.+?)\]\]/g, (_, word) => mark(word));
}

function head({ slug, title, desc }) {
  const ogTitle = title.replace(" — Arthic College Planning", "") + " — Arthic";
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#fbfaf8" />
    <title>${title}</title>
    <meta name="description" content="${desc}" />
    <meta name="robots" content="index, follow, max-image-preview:large" />
    <link rel="canonical" href="https://www.arthic.tech/pages/${slug}.html" />
    <link rel="icon" href="/favicon.ico" sizes="any" />
    <link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="en_US" />
    <meta property="og:site_name" content="Arthic" />
    <meta property="og:title" content="${ogTitle}" />
    <meta property="og:description" content="${desc}" />
    <meta property="og:url" content="https://www.arthic.tech/pages/${slug}.html" />
    <meta property="og:image" content="https://www.arthic.tech/og-image.png?v=3" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${ogTitle}" />
    <meta name="twitter:description" content="${desc}" />
    <meta name="twitter:image" content="https://www.arthic.tech/og-image.png?v=3" />
  </head>
  <body>
    <a class="skip-link" href="#main">Skip to content</a>
    <div class="site page-site">
      ${headerHtml}
      <main id="main">
__MAIN__
      </main>
      ${footerHtml}
    </div>
    <script type="module" src="/src/pages.ts"></script>
  </body>
</html>
`;
}

function shell(page, main) {
  return head(page).replace("__MAIN__", tokens(main));
}

function related(heading, items) {
  const links = items
    .map(
      (item, i) => `              <a class="fp-related__link" href="${item.href}" data-reveal style="--delay:${i * 80}ms">
                <strong>${item.title}</strong>
                <span>${item.text}</span>
              </a>`,
    )
    .join("\n");
  return `        <section class="fp-related">
          <div class="container">
            <div class="fp-head" data-reveal><p class="eyebrow">Keep going</p><h2>${heading}</h2></div>
            <div class="fp-related__grid">
${links}
            </div>
          </div>
        </section>`;
}

function faqBlock(heading, eyebrow, items) {
  const rows = items
    .map(
      (item, i) => `                <details data-reveal style="--delay:${i * 60}ms">
                  <summary>${item.q}</summary>
                  <p>${item.a}</p>
                </details>`,
    )
    .join("\n");
  return `        <section class="fp-section">
          <div class="container">
            <div class="fp-head" data-reveal><p class="eyebrow">${eyebrow}</p><h2>${heading}</h2></div>
            <div class="fp-faq">
              <div class="faq-list">
${rows}
              </div>
            </div>
          </div>
        </section>`;
}

function stepsBlock(heading, sub, steps) {
  const cards = steps
    .map(
      (step, i) => `              <article class="fp-step" data-reveal style="--delay:${i * 80}ms">
                <span class="fp-step__num">0${i + 1}</span>
                <h3>${step.t}</h3>
                <p>${step.d}</p>
              </article>`,
    )
    .join("\n");
  return `        <section class="fp-section" id="how">
          <div class="container">
            <div class="fp-head" data-reveal><p class="eyebrow">How it works</p><h2>${heading}</h2><p>${sub}</p></div>
            <div class="fp-steps">
${cards}
            </div>
          </div>
        </section>`;
}

const HOW_HEADS = {
  "guide-score": ["How Guide Score works", "Three steps from the details you enter to one clear next step."],
  "chance-me": ["How Chance Me works", "Pick a school, compare with its planning baseline, and read the reasons."],
  "universities": ["How Universities works", "Search, read the profile, then shortlist and compare."],
  "shortlist": ["How Shortlist works", "Add schools, check the balance, and compare up to three together."],
  "applications": ["How Applications works", "Add your dates, work back from the earliest one, and tick tasks off."],
  "final-read": ["How Final Read works", "Add a draft, run the three readers, and fix one thing at a time."],
  "cost-planner": ["How Cost planner works", "Add costs from official pages, add aid, and compare net price."],
  "scholarships": ["How Scholarships works", "Filter the programmes, read who can apply, and open the official page."]
};

function featurePage(p) {
  const points = p.points.map((point) => `<li>${point}</li>`).join("");
  const [howTitle, howSub] = HOW_HEADS[p.slug];
  const hero = `        <section class="fp-hero">
          <div class="container fp-hero__grid">
            <div class="fp-hero__copy" data-reveal>
              <p class="eyebrow">${p.eyebrow}</p>
              <h1>${p.h1}</h1>
              <p class="fp-lead">${p.lead}</p>
              <div class="fp-actions">
                <a class="btn btn--primary btn--lg" href="/#/signup">Start for free</a>
                <a class="btn btn--soft btn--lg" href="#how">How it works</a>
              </div>
              <ul class="fp-points">${points}</ul>
            </div>
            <div class="fp-art" data-reveal style="--delay:90ms">
              <div class="fp-art__frame${p.art.mode === "contain" ? " fp-art__frame--contain" : ""}" style="--frame:${p.art.tint}">
                <img src="${p.art.src}" alt="${p.art.alt}" loading="eager" decoding="async" draggable="false" />
              </div>
            </div>
          </div>
        </section>`;
  const split = `        <section class="fp-section">
          <div class="container fp-split">
            <div class="fp-split__copy" data-reveal>
              <p class="eyebrow">${p.split.eyebrow}</p>
              <h2>${p.split.h2}</h2>
              <p>${p.split.p}</p>
              <ul class="fp-checks">
${p.split.checks.map((c) => `                <li>${c}</li>`).join("\n")}
              </ul>
            </div>
            <div class="fp-panel" data-reveal style="--delay:100ms">${p.split.mock}
            </div>
          </div>
        </section>`;
  return shell(
    p,
    [
      hero,
      stepsBlock(howTitle, howSub, p.steps),
      split,
      faqBlock("Common questions", "FAQ", p.faqs),
      related(`More from Arthic`, p.related),
      CTA
    ].join("\n")
  );
}

const RANK_TITLES = {
  "us-news": { title: "U.S. News National Universities", text: "Top 100 national universities from the 2026 edition." },
  "qs": { title: "QS World University Rankings", text: "Top 100 universities worldwide from the 2026 edition." },
  "the": { title: "Times Higher Education", text: "Top 100 universities worldwide from the 2026 edition." },
  "niche": { title: "Niche Best Colleges", text: "National universities inside Niche's 2026 top 100." }
};

// Real logo files available in /public/logos, keyed by a simplified school name.
const RANKING_LOGO_FILES = {
  "princeton university": "princeton",
  "massachusetts institute of technology": "mit",
  "harvard university": "harvard",
  "stanford university": "stanford",
  "california institute of technology": "caltech",
  "cornell university": "cornell",
  "university of california berkeley": "berkeley",
  "uc berkeley": "berkeley",
  "university of california los angeles": "ucla",
  "new york university": "nyu",
  "boston university": "bu",
  "arizona state university": "asu",
  "denison university": "denison",
  "university of oxford": "oxford",
  "oxford university": "oxford",
  "university of cambridge": "cambridge",
  "imperial college london": "imperial",
  "ucl": "ucl",
  "university college london": "ucl",
  "university of edinburgh": "edinburgh",
  "university of manchester": "manchester",
  "queen mary university of london": "qmul",
  "university of toronto": "toronto",
  "university of british columbia": "ubc",
  "mcgill university": "mcgill",
  "university of waterloo": "waterloo",
  "delft university of technology": "tudelft",
  "tu delft": "tudelft",
  "bocconi university": "bocconi",
  "trinity college dublin": "trinity",
  "technical university of munich": "tum",
  "university of amsterdam": "uva"
};

const MONOGRAM_STOP = new Set([
  "the", "of", "at", "in", "and", "for", "de", "du", "des", "der", "di", "del", "la", "le", "les", "el",
  "university", "universite", "college", "institute", "school", "national", "federal", "federale", "polytechnic", "technology"
]);
const MONOGRAM_TINTS = [
  ["#e7f5e9", "#2f7a3e"],
  ["#e8f0fb", "#3f6ea8"],
  ["#fdf1dd", "#8f6112"],
  ["#fbe8e2", "#a04a33"],
  ["#efe9fb", "#6b4fa3"],
  ["#e3f3f1", "#2c7772"]
];

function schoolKey(name) {
  return name
    .replace(/\([^)]*\)/g, " ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function schoolMonogram(name) {
  const clean = name.replace(/\([^)]*\)/g, " ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/&/g, " and ");
  const all = clean.split(/[^A-Za-z0-9]+/).filter(Boolean);
  const words = all.filter((word) => !MONOGRAM_STOP.has(word.toLowerCase()));
  const base = words.length ? words : all;
  if (!base.length) return "?";
  if (base.length === 1) return base[0].slice(0, 2).toUpperCase();
  return (base[0][0] + base[1][0]).toUpperCase();
}

function rankingMark(name) {
  const logo = RANKING_LOGO_FILES[schoolKey(name)];
  if (logo) {
    return `<span class="rk-logo" aria-hidden="true"><img src="/logos/${logo}.png" width="28" height="28" alt="" loading="lazy" decoding="async" draggable="false" /></span>`;
  }
  const monogram = schoolMonogram(name);
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  const [bg, ink] = MONOGRAM_TINTS[hash % MONOGRAM_TINTS.length];
  return `<span class="rk-logo rk-logo--letters" style="--rk-logo-bg:${bg};--rk-logo-ink:${ink}" aria-hidden="true">${monogram}</span>`;
}

function rankingPage(p) {
  const rows = p.rows
    .map(
      ([rank, name]) => `                <div class="rk-row">
                  <span class="rk-rank">${rank}</span>
                  <span class="rk-school">${rankingMark(name)}<span class="rk-name">${name}</span></span>
                </div>`,
    )
    .join("\n");
  const hero = `        <section class="rk-hero">
          <div class="container rk-hero__inner" data-reveal>
            <p class="eyebrow">${p.eyebrow}</p>
            <h1>${p.heading}</h1>
            <p class="rk-lead">${p.lead}</p>
            <div class="rk-actions">
              <a class="btn btn--primary btn--lg" href="/#/signup">Start for free</a>
              <a class="btn btn--soft btn--lg" href="${p.official}" target="_blank" rel="noopener">${p.officialLabel}</a>
            </div>
            <div class="rk-meta"><span>${p.edition}</span><span>${p.scopeLabel}</span><span>Complete list linked</span></div>
            <div class="rk-note"><span aria-hidden="true">ⓘ</span><div>${p.note} <a href="${p.official}" target="_blank" rel="noopener">${p.officialLabel}</a></div></div>
          </div>
        </section>`;
  const board = `        <section class="fp-section" style="padding-top:28px">
          <div class="container">
            <div class="rk-board" data-reveal>
              <div class="rk-board__head"><h2>${p.tableTitle}</h2><span>${p.rows.length} entries shown · not the complete list</span></div>
              <div class="rk-search">
                <label class="rk-search__field">
                  <svg class="rk-search__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
                  <input class="rk-search__input" type="search" placeholder="Find a school by name" aria-label="Find a school in this ranking table" autocomplete="off" autocapitalize="off" spellcheck="false" />
                </label>
                <span class="rk-search__status" role="status" aria-live="polite">${p.rows.length} schools</span>
              </div>
              <div class="rk-list" role="list">
${rows}
              </div>
              <p class="rk-empty" hidden>No school in this list matches “<span class="rk-empty__query"></span>”. Try a shorter name or check the spelling.</p>
            </div>
          </div>
        </section>`;
  const otherKeys = Object.keys(RANK_TITLES).filter((key) => key !== p.slug);
  const rel = [
    ...otherKeys.map((key) => ({ href: `/pages/${key}.html`, title: RANK_TITLES[key].title, text: RANK_TITLES[key].text })),
    { href: "/pages/universities.html", title: "Universities", text: "Search 150 schools and compare what fits you." }
  ].slice(0, 3);
  return shell(
    p,
    [
      hero,
      board,
      stepsBlock("How to use a ranking", "Three habits that keep a ranking useful without letting it decide for you.", p.steps),
      faqBlock("Common questions", "FAQ", p.faqs),
      related("More rankings", rel),
      CTA
    ].join("\n")
  );
}

function reviewsPage() {
  const cards = reviews
    .map(([name, avatar, , text]) => {
      return `            <article class="rv-card" data-reveal>
              <div class="rv-person">
                <img src="/images/pfps/${avatar}.webp" width="46" height="46" alt="" loading="lazy" draggable="false" />
                <div><strong>${name}</strong><span>Arthic student</span></div>
              </div>
              <p class="rv-text">${text}</p>
            </article>`;
    })
    .join("\n");
  const main = `        <section class="rv-hero">
          <div class="container" data-reveal>
            <p class="eyebrow">Reviews</p>
            <h1>What students say about [[mark:Arthic]].</h1>
            <p>Honest notes about Final Read, the shortlist, costs and deadlines. Some loved it, some wanted more.</p>
            <a class="btn btn--primary btn--lg" href="https://discord.gg/Ercenz4v8u" target="_blank" rel="noopener">Join our Discord</a>
          </div>
        </section>
        <section class="fp-section" style="padding-top:10px">
          <div class="container">
            <div class="rv-grid" aria-label="Student reviews">
${cards}
            </div>
          </div>
        </section>
${faqBlock(
  "Common questions",
  "FAQ",
  [
    { q: "Are these reviews from real students?", a: "These notes are example feedback shared with Arthic. As more students send feedback in our Discord, we update this page." },
    { q: "Do you only show positive reviews?", a: "No. We mix honest notes, including critical ones, so new students can see what worked and what still needs work." },
    { q: "How can I share a review?", a: "Join our Discord and tell us what helped and what did not. We read every message." }
  ]
)}
${related("More from Arthic", [
  { href: "/pages/faq.html", title: "FAQ", text: "Answers on tools, privacy and AI use." },
  { href: "/pages/guide-score.html", title: "Guide Score", text: "See how your profile reads across seven areas." },
  { href: "/pages/final-read.html", title: "Final Read", text: "Get a last read on your essay before you submit." }
])}
${CTA}`;
  return shell(
    { slug: "reviews", title: "Reviews from students. — Arthic College Planning", desc: `Honest notes from students who used Arthic for their shortlist, essays, deadlines and costs. ${reviews.length} reviews in one place.` },
    main
  );
}

function faqPage() {
  const groups = [
    {
      title: "Using Arthic",
      items: [
        { q: "Is Arthic free?", a: "Yes. The tools and your account are free for students. There are no paid tiers." },
        { q: "Which universities can I explore?", a: "Arthic includes 150 universities across Pakistan, the US, the UK, Canada and Europe." },
        { q: "Can I use Arthic outside Pakistan?", a: "Yes. The tools work for students applying in any country, with schools and scholarships across five regions." },
        { q: "Do I need an account?", a: "You can browse the public pages without one. Create a free account to save your profile, shortlist, applications and essay checks." },
        { q: "How do I delete my account?", a: "Email hello@arthic.tech from the address on your account and ask us to remove it. We delete the account and its saved data." }
      ]
    },
    {
      title: "Tools and limits",
      items: [
        { q: "Is Chance Me an acceptance prediction?", a: "No. It gives Reach, Target or Likely planning labels from your profile and the school's baseline. It is not an admissions office." },
        { q: "Does Guide Score promise admission?", a: "No. Guide Score is a planning read based on the details you enter. It is not official admissions data." },
        { q: "Does Final Read write my essay?", a: "No. It shows what to fix, such as clichés, repetition and missing detail. The edit is yours." },
        { q: "Are the ranking pages official?", a: "No. They show the top 100 from each publisher for reference and link to the official table. Arthic is not affiliated with U.S. News, QS, THE or Niche." },
        { q: "Where do costs and deadlines come from?", a: "University profiles are short planning summaries, and the cost planner uses numbers you enter from official pages. Always confirm fees, requirements and deadlines on the university's website." }
      ]
    },
    {
      title: "Privacy and AI",
      items: [
        { q: "Who can see my profile?", a: "Your profile is saved to your own account. Other students cannot open it." },
        { q: "Does Arthic sell my data?", a: "No. Arthic does not sell your data." },
        { q: "Where is my data stored?", a: "Your account data is stored with Supabase, our database provider." },
        { q: "Is using AI for college essays okay?", a: "Use AI as a thinking aid, not a ghostwriter. Check each school's rules and make sure the work is your own." }
      ]
    }
  ];
  const groupsHtml = groups
    .map(
      (group, gi) => `            <div class="fp-group">
              <p class="fp-group__title">${group.title}</p>
              <div class="fp-faq">
                <div class="faq-list">
${group.items
  .map(
    (item, i) => `                  <details data-reveal style="--delay:${i * 50}ms">
                    <summary>${item.q}</summary>
                    <p>${item.a}</p>
                  </details>`,
  )
  .join("\n")}
                </div>
              </div>
            </div>`,
    )
    .join("\n");
  const main = `        <section class="fp-hero fp-hero--center">
          <div class="container">
            <div class="fp-hero__copy" data-reveal>
              <p class="eyebrow">FAQ</p>
              <h1>Frequently asked [[mark:questions]].</h1>
              <p class="fp-lead">Answers about the tools, your data and what Arthic is not. If your question is missing, ask us in Discord.</p>
              <div class="fp-actions">
                <a class="btn btn--primary btn--lg" href="/#/signup">Start for free</a>
                <a class="btn btn--soft btn--lg" href="https://discord.gg/Ercenz4v8u" target="_blank" rel="noopener">Ask in Discord</a>
              </div>
            </div>
          </div>
        </section>
        <section class="fp-section" style="padding-top:6px">
          <div class="container">
${groupsHtml}
          </div>
        </section>
        <section class="fp-section">
          <div class="container">
            <div class="fp-head" data-reveal><p class="eyebrow">Still stuck?</p><h2>Talk to a person.</h2><p>We read every message. Discord is fastest, and email works too.</p></div>
            <div class="fp-contact">
              <a class="fp-contact__card" href="https://discord.gg/Ercenz4v8u" target="_blank" rel="noopener" data-reveal>
                <img src="/images/discord.png" width="36" height="36" alt="" loading="lazy" />
                <div><strong>Join our Discord</strong><span>Ask questions and share feedback with the team.</span></div>
              </a>
              <a class="fp-contact__card" href="mailto:hello@arthic.tech" data-reveal style="--delay:80ms">
                <img src="/images/gmail.svg?v=2" width="36" height="36" alt="" loading="lazy" />
                <div><strong>Email hello@arthic.tech</strong><span>For account questions and anything private.</span></div>
              </a>
            </div>
          </div>
        </section>
${related("More from Arthic", [
  { href: "/pages/parents.html", title: "For parents", text: "What Arthic does for your child, and what it does not." },
  { href: "/pages/reviews.html", title: "Reviews", text: "40 honest notes from students using Arthic." },
  { href: "/pages/blog.html", title: "Blog", text: "Guides for shortlists, essays and deadlines." }
])}
${CTA}`;
  return shell(
    { slug: "faq", title: "Frequently asked questions. — Arthic College Planning", desc: "Answers to the questions students and parents ask most about Arthic, its tools, privacy and limits." },
    main
  );
}

function parentsPage() {
  const main = `        <section class="fp-hero">
          <div class="container fp-hero__grid">
            <div class="fp-hero__copy" data-reveal>
              <p class="eyebrow">For parents</p>
              <h1>A clear view of the plan, without the [[mark:panic]].</h1>
              <p class="fp-lead">Arthic gives your child one free workspace for universities, deadlines, costs and essays. It also gives you concrete things to talk about.</p>
              <div class="fp-actions">
                <a class="btn btn--primary btn--lg" href="/#/signup">Start for free</a>
                <a class="btn btn--soft btn--lg" href="/pages/cost-planner.html">See the cost planner</a>
              </div>
              <ul class="fp-points"><li>Free for students</li><li>No paid tiers</li><li>Planning guide, not a decision</li></ul>
            </div>
            <div class="fp-art" data-reveal style="--delay:90ms">
              <div class="fp-art__frame" style="--frame:#fbf3e6">
                <img src="/images/owl-camp.webp" alt="Arthic owl planning at a campsite" loading="eager" decoding="async" draggable="false" />
              </div>
            </div>
          </div>
        </section>
${stepsBlock("What Arthic does for your child", "One place for the plan, from the first shortlist to the last essay check.", [
  { t: "One plan, not ten tabs", d: "Your child can search universities, build a shortlist, track deadlines and compare costs in one free workspace." },
  { t: "Clear tools for hard decisions", d: "Chance Me shows how a profile reads at each school. Cost planner shows the real yearly price. Final Read checks the essay without writing it." },
  { t: "Honest about its limits", d: "Arthic does not make admission decisions or replace a counselor. It is a planning guide." }
])}
        <section class="fp-section">
          <div class="container fp-split">
            <div class="fp-split__copy" data-reveal>
              <p class="eyebrow">Together at home</p>
              <h2>What you can look at together</h2>
              <p>The workspace is built for students, but the plan is easier when families can see the same facts.</p>
              <ul class="fp-checks">
                <li>The balance of the shortlist: reaches, targets and likelies</li>
                <li>The real yearly cost after aid, and the four-year total</li>
                <li>The deadline plan, starting from the earliest date</li>
                <li>What Final Read flagged in the essay, and what your child fixed</li>
              </ul>
            </div>
            <div class="fp-panel" data-reveal style="--delay:100ms">
              <div class="mock__backdrop"></div>
              <div class="mock">
                <div class="mock__top"><span class="mock__label">This week</span><span class="mock__dots"><i></i><i></i><i></i></span></div>
                <p class="mock__title">Three things to look at</p>
                <p class="mock__sub">Saved to your child's account</p>
                <div class="mock-row"><span>Shortlist</span><span>8 schools · 2 likely</span></div>
                <div class="mock-row"><span>Net price</span><span>2 schools compared</span></div>
                <div class="mock-row"><span>Next deadline</span><span>Nov 1 · Early action</span></div>
                <div class="mock-note" style="margin-top:12px">Ask your child to show you their screen rather than sharing a login.</div>
              </div>
            </div>
          </div>
        </section>
${faqBlock("Common questions", "FAQ", [
  { q: "How much does Arthic cost?", a: "Arthic is free for students. There are no paid tiers for the tools." },
  { q: "Can parents see my child's data?", a: "Data is saved to your child's account. Ask your child to show you their screen rather than sharing a login." },
  { q: "Does Arthic guarantee admission?", a: "No. Arthic is a planning guide. It does not make admission decisions and is not linked to any university." },
  { q: "Is AI writing my child's essay?", a: "No. Final Read does not write or rewrite the essay. It shows what to fix and leaves the edit to the student." },
  { q: "Where do costs and deadlines come from?", a: "Cost and deadline tools use numbers you enter from official university pages. Always confirm on the university's website." }
])}
${related("More from Arthic", [
  { href: "/pages/cost-planner.html", title: "Cost planner", text: "See the real yearly price after aid." },
  { href: "/pages/shortlist.html", title: "Shortlist &amp; compare", text: "Check the balance of your child's list." },
  { href: "/pages/final-read.html", title: "Final Read", text: "Understand what the essay check does, and what it does not." }
])}
${CTA}`;
  return shell(
    { slug: "parents", title: "For parents — Arthic College Planning", desc: "Clear planning, at no cost. Here is what Arthic does for your child, and what it does not do." },
    main
  );
}

function blogPage() {
  const guides = [
    { tag: "Shortlist", title: "Build a balanced shortlist", text: "How reach, target and likely choices work together, how many schools to consider, and how to spot a top-heavy list.", tool: "Shortlist &amp; compare", href: "/pages/shortlist.html" },
    { tag: "Essays", title: "Write an essay that sounds like you", text: "How to pick a small moment, add real detail, and cut clichés without losing your voice.", tool: "Final Read", href: "/pages/final-read.html" },
    { tag: "Deadlines", title: "Plan deadlines without panic", text: "How to back-plan from your earliest deadline and keep every school on track week by week.", tool: "Applications", href: "/pages/applications.html" },
    { tag: "Costs", title: "Understand the real cost", text: "How to read cost of attendance, add aid, and compare net price over four years.", tool: "Cost planner", href: "/pages/cost-planner.html" },
    { tag: "Scholarships", title: "Find scholarships that fit", text: "How to filter programmes by region and level, and why you should always verify rules on the official page.", tool: "Scholarships", href: "/pages/scholarships.html" },
    { tag: "Parents", title: "Talk about the plan at home", text: "A simple checklist for parents and students to discuss balance, deadlines and net price together.", tool: "For parents", href: "/pages/parents.html" }
  ];
  const cards = guides
    .map(
      (g, i) => `              <article class="fp-guide" data-reveal style="--delay:${i * 60}ms">
                <span class="fp-guide__tag">${g.tag}</span>
                <h3>${g.title}</h3>
                <p>${g.text}</p>
                <a class="fp-guide__foot" href="${g.href}"><span>Tool: ${g.tool}</span><span aria-hidden="true">→</span></a>
              </article>`,
    )
    .join("\n");
  const main = `        <section class="fp-hero fp-hero--center">
          <div class="container">
            <div class="fp-hero__copy" data-reveal>
              <p class="eyebrow">Blog</p>
              <h1>Guides for your [[mark:application]].</h1>
              <p class="fp-lead">Short, practical guides on shortlists, essays, deadlines, costs and scholarships. Here is what we are writing first, and the Arthic tool that goes with each one.</p>
              <div class="fp-actions">
                <a class="btn btn--primary btn--lg" href="/#/signup">Start for free</a>
                <a class="btn btn--soft btn--lg" href="/pages/faq.html">Read the FAQ</a>
              </div>
              <ul class="fp-points"><li>Short guides</li><li>Free to read</li><li>Tied to each tool</li></ul>
            </div>
          </div>
        </section>
        <section class="fp-section" style="padding-top:14px">
          <div class="container">
            <div class="fp-head" data-reveal><p class="eyebrow">In progress</p><h2>What we are writing first</h2><p>Each guide explains one part of the process and points to the tool that does the heavy lifting.</p></div>
            <div class="fp-guides">
${cards}
            </div>
            <p class="fp-note" data-reveal>These guides are in progress. We publish them here as they finish. For answers now, the FAQ covers the common questions, or ask us in Discord.</p>
          </div>
        </section>
${faqBlock("Common questions", "FAQ", [
  { q: "Are full guides live yet?", a: "Not yet. These are the guides we are writing first. Join our Discord or check the FAQ for detailed answers in the meantime." },
  { q: "Can I suggest a guide topic?", a: "Yes. Join our Discord and tell us what you want help with." },
  { q: "Will the guides be free?", a: "Yes. Arthic and its guides are free to use." },
  { q: "Where should I start?", a: "Start with the balanced shortlist guide if you are choosing schools, or the cost guide if your family is comparing budgets." }
])}
${related("More from Arthic", [
  { href: "/pages/faq.html", title: "FAQ", text: "Answers on tools, privacy and AI use." },
  { href: "/pages/cost-planner.html", title: "Cost planner", text: "Compare the real yearly price at each school." },
  { href: "/pages/final-read.html", title: "Final Read", text: "Get a last read on your essay before you submit." }
])}
${CTA}`;
  return shell(
    { slug: "blog", title: "Guides for your application. — Arthic College Planning", desc: "Short guides on shortlists, essays, deadlines, and costs are on the way. Here is what we are writing first." },
    main
  );
}

// Write all pages
const outputs = [];
for (const page of featurePages) outputs.push([page.slug, featurePage(page)]);
for (const page of rankingPages) outputs.push([page.slug, rankingPage(page)]);
outputs.push(["reviews", reviewsPage()]);
outputs.push(["faq", faqPage()]);
outputs.push(["parents", parentsPage()]);
outputs.push(["blog", blogPage()]);

for (const [slug, html] of outputs) {
  writeFileSync(path.join(pagesDir, `${slug}.html`), html, "utf8");
}
console.log(`Wrote ${outputs.length} pages. Reviews: ${reviews.length}.`);
