// Rebuilds all static menu pages with a shared layout, header and footer.
// Run from frontend/: bun scripts/build-pages.mjs

import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { featurePages, rankingPages, reviews } from "./page-data.mjs";
import { posts, readMinutes } from "./blog-data.mjs";
import { UNIVERSITIES, logoFor } from "../src/universities.ts";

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

function dashPreview(label, body) {
  return `            <div class="dv">
              <div class="dv__bar"><span class="dv__tab"><img src="/images/logo-owl.webp" width="22" height="22" alt="" loading="lazy" />${label}</span><span class="dv__dots"><i></i><i></i><i></i></span></div>
              <div class="dv__body">
${body}
              </div>
            </div>`;
}

const PREVIEW_RADAR = `<svg class="radar" viewBox="0 0 220 200" role="img" aria-label="Profile dimensions radar"><line x1="110" y1="104" x2="110.0" y2="40.0" stroke="rgba(255,255,255,.14)" stroke-width=".7"/><line x1="110" y1="104" x2="165.4" y2="72.0" stroke="rgba(255,255,255,.14)" stroke-width=".7"/><line x1="110" y1="104" x2="165.4" y2="136.0" stroke="rgba(255,255,255,.14)" stroke-width=".7"/><line x1="110" y1="104" x2="110.0" y2="168.0" stroke="rgba(255,255,255,.14)" stroke-width=".7"/><line x1="110" y1="104" x2="54.6" y2="136.0" stroke="rgba(255,255,255,.14)" stroke-width=".7"/><line x1="110" y1="104" x2="54.6" y2="72.0" stroke="rgba(255,255,255,.14)" stroke-width=".7"/><polygon points="110.0,40.0 165.4,72.0 165.4,136.0 110.0,168.0 54.6,136.0 54.6,72.0" fill="rgba(255,255,255,.04)" stroke="rgba(255,255,255,.16)" stroke-width=".7"/><polygon points="110.0,56.0 151.6,80.0 151.6,128.0 110.0,152.0 68.4,128.0 68.4,80.0" fill="none" stroke="rgba(255,255,255,.16)" stroke-width=".7"/><polygon points="110.0,72.0 137.7,88.0 137.7,120.0 110.0,136.0 82.3,120.0 82.3,88.0" fill="none" stroke="rgba(255,255,255,.16)" stroke-width=".7"/><polygon points="110.0,88.0 123.9,96.0 123.9,112.0 110.0,120.0 96.1,112.0 96.1,96.0" fill="none" stroke="rgba(255,255,255,.16)" stroke-width=".7"/><polygon points="110.0,50.2 158.2,76.2 165.4,136.0 110.0,168.0 93.4,113.6 69.5,80.6" fill="rgba(240,178,62,.26)" stroke="#f4c46f" stroke-width="1.6" stroke-linejoin="round"/><circle cx="110.0" cy="50.2" r="1.7" fill="#fff"/><circle cx="158.2" cy="76.2" r="1.7" fill="#fff"/><circle cx="165.4" cy="136.0" r="1.7" fill="#fff"/><circle cx="110.0" cy="168.0" r="1.7" fill="#fff"/><circle cx="93.4" cy="113.6" r="1.7" fill="#fff"/><circle cx="69.5" cy="80.6" r="1.7" fill="#fff"/><text x="110.0" y="24.5" text-anchor="middle">Academic</text><text x="181.0" y="65.5" text-anchor="middle">Rigor</text><text x="181.0" y="147.5" text-anchor="middle">Activities</text><text x="110.0" y="188.5" text-anchor="middle">Leadership</text><text x="39.0" y="147.5" text-anchor="middle">Awards</text><text x="39.0" y="65.5" text-anchor="middle">Major fit</text></svg>`;

function stackItem(name, label, value, dash) {
  return `<div class="stack-item"><div><strong>${name}</strong><span>${label}</span></div><span class="ring"><svg viewBox="0 0 44 44" aria-hidden="true"><circle class="ring__track" cx="22" cy="22" r="18"/><circle class="ring__value" cx="22" cy="22" r="18" stroke-dasharray="${dash} 113.1"/></svg><span class="ring__text">${value}</span></span></div>`;
}

function featurePreview(slug) {
  if (slug === "guide-score") {
    return dashPreview("Profile", `                <div class="profile-card">
                  <div class="profile-card__top"><span class="profile-card__kicker">My profile</span><span class="profile-card__badge">Guide score 80/100</span></div>
                  <h3 class="profile-card__title">The Leader</h3>
                  <p class="profile-card__line">Driven, collaborative, and already making things happen.</p>
                  ${PREVIEW_RADAR}
                  <div class="profile-card__bars">
                    <div class="pbar"><div class="pbar__row"><span>Academic</span><strong>84</strong></div><div class="pbar__track"><span style="width:84%"></span></div></div>
                    <div class="pbar"><div class="pbar__row"><span>Rigor</span><strong>87</strong></div><div class="pbar__track"><span style="width:87%"></span></div></div>
                    <div class="pbar"><div class="pbar__row"><span>Activities</span><strong>100</strong></div><div class="pbar__track"><span style="width:100%"></span></div></div>
                    <div class="pbar"><div class="pbar__row"><span>Leadership</span><strong>100</strong></div><div class="pbar__track"><span style="width:100%"></span></div></div>
                    <div class="pbar"><div class="pbar__row"><span>Awards</span><strong>30</strong></div><div class="pbar__track"><span style="width:30%"></span></div></div>
                    <div class="pbar"><div class="pbar__row"><span>Major fit</span><strong>73</strong></div><div class="pbar__track"><span style="width:73%"></span></div></div>
                  </div>
                  <p class="profile-card__foot"><span>Strong</span><span>Guide only</span></p>
                </div>
                <div class="card improvement-card">
                  <h2>Biggest improvement</h2>
                  <p class="improvement-card__label">Awards <span>· 3/10</span></p>
                  <p class="muted small">Use one strong project to enter a regional or national competition or showcase.</p>
                </div>`);
  }
  if (slug === "chance-me") {
    return dashPreview("Chance Me", `                <div class="card chance-card">
                  <div class="school-head">
                    <img class="school-logo school-logo--lg" src="/logos/mit.png" width="54" height="54" alt="" loading="lazy" />
                    <div><h2>MIT</h2><p>Cambridge, US · Guide line 92+</p></div>
                    <span class="fit-pill fit-pill--reach">Reach</span>
                  </div>
                  <p class="chance-read">Your score is far below this guide line right now. A reach option.</p>
                  <div class="chance-check-grid">
                    <div>
                      <p class="check-heading">What stands out</p>
                      <ul class="check-list">
                        <li><span class="check-icon check-icon--ok">✓</span><span>Guide score 80/100 against this school's 92+ guide line (-12).</span></li>
                        <li><span class="check-icon check-icon--ok">✓</span><span>Offers your intended field: Computer science / Engineering.</span></li>
                        <li><span class="check-icon check-icon--ok">✓</span><span>Your activities and leadership give you strong material for your application.</span></li>
                      </ul>
                    </div>
                    <div>
                      <p class="check-heading">What to improve</p>
                      <ul class="check-list">
                        <li><span class="check-icon check-icon--miss">×</span><span>Guide score is 12 points below this school's guide line.</span></li>
                      </ul>
                    </div>
                  </div>
                </div>
                <div class="card improvement-card">
                  <h2>Biggest improvement</h2>
                  <p class="improvement-card__label">Awards <span>· 3/10</span></p>
                  <p class="muted small">Use one strong project to enter a regional or national competition or showcase.</p>
                </div>
                <div class="card stack-card">
                  <h2>How you stack up</h2>
                  <div class="stack-grid">
                    ${stackItem("Computer science / Engineering", "Intended major", 73, 82.6)}
                    ${stackItem("Academics", "Grades, rank, curriculum", 84, 95.0)}
                    ${stackItem("Activities", "Leadership and impact", 100, 113.1)}
                  </div>
                </div>
                <div class="chance-actions">
                  <span class="btn btn--added">On your shortlist ✓</span>
                  <span class="btn btn--soft">Estimate cost</span>
                  <span class="btn btn--ghost">Official site ↗</span>
                  <span class="btn btn--ghost">Update profile</span>
                  <span class="muted">A guide for planning, not an admission probability.</span>
                </div>`);
  }
  if (slug === "universities") {
    return dashPreview("Universities", `                <div class="uni-toolbar card">
                  <div class="search-wrap"><svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true"><circle cx="9" cy="9" r="5.5" fill="none" stroke="currentColor" stroke-width="1.6" /><path d="m13.2 13.2 4 4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" /></svg><input type="search" placeholder="Search universities or places" tabindex="-1" aria-hidden="true" /></div>
                  <div class="filter-pills"><span class="pill is-active">All</span><span class="pill">Pakistan</span><span class="pill">US</span><span class="pill">UK</span><span class="pill">Canada</span><span class="pill">Europe</span></div>
                  <select tabindex="-1" aria-hidden="true"><option>All fields</option></select>
                  <select tabindex="-1" aria-hidden="true"><option>All costs</option></select>
                  <span class="muted small">150 of 150</span>
                </div>
                <div class="uni-grid">
                  <article class="uni-card">
                    <div class="uni-card__top"><img class="school-logo" src="/logos/mit.png" width="40" height="40" alt="" loading="lazy" /><div class="uni-card__meta"><h3>MIT</h3><p>Cambridge, US</p></div><span class="fit-pill fit-pill--reach">Reach</span></div>
                    <div class="uni-card__tags"><span>CS / Engineering</span><span>Sciences</span><span>High cost</span><span>Strong aid</span></div>
                    <div class="uni-card__actions"><span class="btn btn--primary">Add</span><span class="btn btn--ghost">Chance Me</span><span class="uni-card__hint">Profile →</span></div>
                  </article>
                  <article class="uni-card">
                    <div class="uni-card__top"><img class="school-logo" src="/logos/lums.png" width="48" height="48" alt="" loading="lazy" /><div class="uni-card__meta"><h3>LUMS</h3><p>Lahore, Pakistan</p></div><span class="fit-pill fit-pill--target">Target</span></div>
                    <div class="uni-card__tags"><span>Business</span><span>CS / Engineering</span><span>Mid cost</span><span>Strong aid</span></div>
                    <div class="uni-card__actions"><span class="btn btn--added">Added ✓</span><span class="btn btn--ghost">Chance Me</span><span class="uni-card__hint">Profile →</span></div>
                  </article>
                </div>`);
  }
  if (slug === "shortlist") {
    const rows = [
      ["mit", "MIT"],
      ["toronto", "University of Toronto"],
      ["lums", "LUMS"],
      ["manchester", "University of Manchester"]
    ];
    const items = rows
      .map(([logo, name]) => `<li><img src="/logos/${logo}.png" width="28" height="28" alt="" loading="lazy" /><strong>${name}</strong><span class="remove-btn" aria-hidden="true">×</span></li>`)
      .join("\n                      ");
    return dashPreview("Universities", `                <div class="card shortlist-card">
                  <div class="card__head"><h2>My shortlist</h2><span class="count-badge">4</span></div>
                  <ul class="balance-list">
                    <li><span><i class="balance-dot balance-dot--reach"></i>Reach</span><strong>1</strong></li>
                    <li><span><i class="balance-dot balance-dot--target"></i>Target</span><strong>2</strong></li>
                    <li><span><i class="balance-dot balance-dot--likely"></i>Likely</span><strong>1</strong></li>
                  </ul>
                  <p class="muted small">Looks balanced. Keep checking each school's official requirements.</p>
                  <div class="compare-wrap">
                    <h3>Compare</h3>
                    <table class="compare-table">
                      <thead><tr><th></th><td><span class="compare-name"><img src="/logos/mit.png" width="18" height="18" alt="" />MIT</span></td><td><span class="compare-name"><img src="/logos/toronto.png" width="18" height="18" alt="" />Toronto</span></td><td><span class="compare-name"><img src="/logos/lums.png" width="18" height="18" alt="" />LUMS</span></td></tr></thead>
                      <tbody>
                        <tr><th>Fit</th><td>Reach</td><td>Target</td><td>Target</td></tr>
                        <tr><th>Cost</th><td>High</td><td>High</td><td>Mid</td></tr>
                        <tr><th>Aid</th><td>Strong aid</td><td>Some aid</td><td>Strong aid</td></tr>
                        <tr><th>Tests</th><td>SAT/ACT expected</td><td>Grades-based</td><td>Own entry test</td></tr>
                      </tbody>
                    </table>
                  </div>
                  <ul class="shortlist-items">
                      ${items}
                  </ul>
                </div>`);
  }
  if (slug === "applications") {
    const deadline = new Date("2027-11-01T23:59:59");
    const daysLeft = Math.max(0, Math.ceil((deadline.getTime() - Date.now()) / 86_400_000));
    const planSteps = [
      [12, "list", "Build a balanced shortlist", "Pick reach, target and likely schools."],
      [10, "recs", "Ask for recommendation letters", "Share your activity list with each teacher."],
      [8, "draft", "Draft your personal statement", "Tell one specific story. Then run a Final Read."],
      [6, "activities", "Tighten your activities list", "Say what you did, how long, and what changed."],
      [4, "tests", "Finalise tests and documents", "Check test scores, transcripts and official pages."],
      [2, "forms", "Fill forms and supplements", "Check names, dates, and every short answer."],
      [1, "submit", "Final check and submit", "Confirm fees, documents and answers. Submit early."]
    ];
    const items = planSteps
      .map(([weeks, id, title, detail]) => {
        const date = new Date("2027-11-01T12:00:00");
        date.setDate(date.getDate() - weeks * 7);
        const label = date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        const done = id === "list" || id === "recs";
        return `<li${done ? ' class="is-done"' : ""}><input type="checkbox" ${done ? "checked " : ""}tabindex="-1" aria-hidden="true" /><div><strong>${title}</strong><p>${detail}</p></div><span class="task-date">${label}</span></li>`;
      })
      .join("\n                    ");
    return dashPreview("Applications", `                <div class="card plan-card">
                  <div class="card__head"><div><h2>Deadline plan</h2><p class="muted small">Set your earliest deadline. We back-plan the rest.</p></div></div>
                  <div class="plan-summary">
                    <div><strong>Earliest deadline · Nov 1, 2027</strong><p class="muted small">${daysLeft} days left · ${planSteps.length} steps</p></div>
                    <span class="count-badge">2/7 done</span>
                  </div>
                  <ul class="task-list">
                    ${items}
                  </ul>
                </div>`);
  }
  if (slug === "final-read") {
    return dashPreview("Final Read", `                <div class="card essay-results">
                  <p class="eyebrow">Final Read</p>
                  <p class="essay-summary">The critical reader flagged 2 items to strengthen.</p>
                  <div class="essay-stats">
                    <div class="essay-stat"><strong>184</strong><span>words</span></div>
                    <div class="essay-stat"><strong>15.3</strong><span>avg words / sentence</span></div>
                    <div class="essay-stat"><strong>4</strong><span>paragraphs</span></div>
                  </div>
                  <div class="school-mentions"><strong>School mention check</strong><span>No shortlisted school names found.</span></div>
                  <div class="reader-tabs" role="tablist" aria-label="Reader lens"><span class="reader-tab">Academic<span class="reader-tab__count">1</span></span><span class="reader-tab">Community</span><span class="reader-tab is-active">Critical<span class="reader-tab__count">2</span></span></div>
                  <p class="reader-blurb">Clichés, opening hook, repetition, and spelling.</p>
                  <ul class="essay-list">
                    <li class="essay-item essay-item--warn"><span class="essay-item__dot">!</span><div><strong>2 generic phrases found</strong><span>Replace “ever since i was a child”, “dream school” with a specific moment or result.</span></div></li>
                    <li class="essay-item essay-item--ok"><span class="essay-item__dot">✓</span><div><strong>Opening length is easy to follow</strong><span>The first sentence has about 14 words.</span></div></li>
                    <li class="essay-item essay-item--warn"><span class="essay-item__dot">!</span><div><strong>Some words repeat often</strong><span>“bridge” appears 4 times.</span></div></li>
                  </ul>
                  <p class="essay-note">Rule-based checks only. Arthic does not rewrite your essay or predict admission.</p>
                </div>`);
  }
  if (slug === "cost-planner") {
    return dashPreview("College costs", `                <div class="cost-preview">
                  <span class="cost-preview__eyebrow">Your cost plan</span>
                  <div class="cost-school"><img src="/logos/mit.png" alt="" width="44" height="44" loading="lazy" /><div><strong>MIT</strong><span>Cambridge, US</span></div></div>
                  <div class="cost-preview__price"><span>Net price per year</span><strong>$38,000</strong><em>4-years net total: $152,000</em></div>
                  <div class="cost-breakdown">
                    <div class="cost-line"><span>Cost of attendance</span><strong>$56,000</strong></div>
                    <div class="cost-line"><span>Grants and scholarships</span><strong>− $18,000</strong></div>
                    <div class="cost-line"><span>Aid over 4 years</span><strong>$72,000</strong></div>
                    <div class="cost-line cost-line--total"><span>Total net for 4 years</span><strong>$152,000</strong></div>
                  </div>
                  <div class="cost-bar"><span class="cost-bar__aid" style="width: 32.1%"></span><span class="cost-bar__net" style="width: 67.9%"></span></div>
                  <div class="cost-legend"><span><i class="cost-legend__aid"></i>Aid 32%</span><span><i class="cost-legend__net"></i>Net 68%</span></div>
                  <p class="cost-disclaimer">Illustrative estimate based on the numbers you entered. Confirm current costs and aid rules on the school's official page.</p>
                </div>`);
  }
  if (slug === "scholarships") {
    return dashPreview("Scholarships", `                <div class="scholar-toolbar">
                  <select tabindex="-1" aria-hidden="true"><option>All regions</option></select>
                  <select tabindex="-1" aria-hidden="true"><option>All levels</option></select>
                  <span class="muted small">11 of 11</span>
                </div>
                <div class="scholar-grid">
                  <article class="scholar-card">
                    <div class="scholar-card__tags"><span class="tag tag--region">Pakistan</span><span class="tag">Undergraduate</span></div>
                    <h3>LUMS National Outreach Programme</h3>
                    <p class="scholar-card__provider">LUMS</p>
                    <p class="scholar-card__funding">Full tuition and support for eligible students</p>
                    <p class="scholar-card__deadline">Applications open each cycle.</p>
                    <div class="scholar-card__actions"><a href="https://lums.edu.pk/nop" target="_blank" rel="noopener noreferrer">Official page ↗</a><span class="btn btn--ghost">Save</span></div>
                  </article>
                  <article class="scholar-card">
                    <div class="scholar-card__tags"><span class="tag tag--region">Pakistan</span><span class="tag">Undergraduate</span></div>
                    <h3>Ehsaas Undergraduate Scholarship</h3>
                    <p class="scholar-card__provider">HEC Pakistan</p>
                    <p class="scholar-card__funding">Tuition and a monthly stipend</p>
                    <p class="scholar-card__deadline">Announced by HEC through participating universities.</p>
                    <div class="scholar-card__actions"><a href="https://www.hec.gov.pk/" target="_blank" rel="noopener noreferrer">Official page ↗</a><span class="btn btn--ghost">Save</span></div>
                  </article>
                </div>`);
  }
  return "";
}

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
            <div class="fp-panel" data-reveal style="--delay:100ms">
${featurePreview(p.slug)}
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
  "university of amsterdam": "uva",
  "vanderbilt university": "vanderbilt",
  "college of william mary": "wm",
  "william mary": "wm",
  "uppsala university": "uppsala"
};

const RANKING_PNG_LOGOS = (() => {
  try {
    const map = JSON.parse(readFileSync(path.join(here, "ranking-logos.json"), "utf8"));
    const out = {};
    for (const [key, value] of Object.entries(map)) {
      if (typeof value !== "string" || !/\.png$/i.test(value)) continue;
      if (existsSync(path.join(frontend, "public", value.replace(/^\//, "")))) out[key] = value;
    }
    return out;
  } catch {
    return {};
  }
})();

const MONOGRAM_STOP = new Set([
  "the", "of", "at", "in", "and", "for", "de", "du", "des", "der", "di", "del", "la", "le", "les", "el"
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
  const clean = name.replace(/\([^)]*\)/g, " ").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/['\u2019`]/g, "").replace(/&/g, " and ");
  const all = clean.split(/[^A-Za-z0-9]+/).filter(Boolean);
  const first = all[0];
  if (first && /^[A-Z]{2,5}$/.test(first)) return first;
  const words = all.filter((word) => !MONOGRAM_STOP.has(word.toLowerCase()));
  const base = words.length ? words : all;
  if (!base.length) return "?";
  if (base.length === 1) return base[0].length <= 4 ? base[0].toUpperCase() : base[0].slice(0, 2).toUpperCase();
  return base.slice(0, 5).map((word) => word[0].toUpperCase()).join("");
}

const RANKING_LABELS = { "us-news": "U.S. News", qs: "QS", the: "THE", niche: "Niche" };
const RANKING_BADGE_TINTS = [
  ["#e7f5e9", "#2f7a3e"],
  ["#e8f0fb", "#3f6ea8"],
  ["#fdf1dd", "#8f6112"],
  ["#fbe8e2", "#a04a33"],
  ["#efe9fb", "#6b4fa3"],
  ["#e3f3f1", "#2c7772"],
];

function schoolBadgeDataUri(name) {
  const initials = schoolMonogram(name);
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  const [bg, ink] = RANKING_BADGE_TINTS[hash % RANKING_BADGE_TINTS.length];
  const size = initials.length > 4 ? 14 : initials.length > 3 ? 17 : initials.length > 2 ? 21 : 26;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="${bg}"/><text x="32" y="33" text-anchor="middle" dominant-baseline="central" font-family="Poppins, Arial, sans-serif" font-weight="600" font-size="${size}" fill="${ink}">${initials}</text></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function rankingLogoSrc(name, uniId) {
  const key = schoolKey(name);
  const local = RANKING_LOGO_FILES[key];
  if (local && existsSync(path.join(frontend, "public/logos", `${local}.png`))) return `/logos/${local}.png`;
  const ranked = RANKING_PNG_LOGOS[key] || RANKING_PNG_LOGOS[`the ${key}`] || (key.startsWith("the ") ? RANKING_PNG_LOGOS[key.slice(4)] : "");
  if (ranked) return ranked;
  if (uniId) {
    const own = logoFor(uniId);
    if (own.startsWith("/logos/")) return own;
  }
  return schoolBadgeDataUri(name);
}

function rankingMark(name, uniId) {
  const src = rankingLogoSrc(name, uniId);
  return `<span class="rk-logo uni-logo-tile" aria-hidden="true"><img src="${src}" width="64" height="48" alt="" loading="lazy" decoding="async" draggable="false" /></span>`;
}

function dashboardUniId(name) {
  const key = schoolKey(name).replace(/^the /, "");
  const aliases = {
    "massachusetts institute of technology": "mit",
    "university of california berkeley": "berkeley",
    "uc berkeley": "berkeley",
    "university of california los angeles": "ucla",
    "ucla": "ucla",
    "trinity college dublin the university of dublin": "trinity",
    "trinity college dublin": "trinity",
    "delft university of technology": "tudelft",
    "tu delft": "tudelft",
    "technical university of munich": "tum",
    "tu munich": "tum",
    "university of michigan ann arbor": "umich",
    "university of michigan": "umich",
    "college of william mary": "wm",
    "william mary": "wm",
    "pennsylvania state university": "penn-state",
    "penn state university": "penn-state",
    "ohio state university": "osu",
    "london school of economics and political science": "lse",
    "london school of economics": "lse",
    "lse": "lse",
    "university of warwick": "warwick",
    "university of nottingham": "nottingham",
    "university of sheffield": "sheffield",
    "ucl": "ucl",
    "university college london": "ucl",
    "psl research university paris": "psl",
    "psl university": "psl",
    "ecole polytechnique federale de lausanne": "epfl",
    "epfl": "epfl",
    "university of illinois at urbana champaign": "uiuc",
    "university of illinois urbana champaign": "uiuc",
    "university of st andrews": "st-andrews",
    "university of texas at austin": "ut-austin"
  };
  if (aliases[key]) return aliases[key];
  const match = UNIVERSITIES.find((u) => schoolKey(u.name).replace(/^the /, "") === key);
  return match ? match.id : "";
}

function buildRankingIndex() {
  const byId = {};
  const byName = {};
  const add = (list, entry) => {
    if (!list.some((item) => item.key === entry.key)) list.push(entry);
  };
  for (const page of rankingPages) {
    const counts = new Map();
    for (const [rank] of page.rows) counts.set(rank, (counts.get(rank) ?? 0) + 1);
    for (const [rank, name] of page.rows) {
      const uniId = dashboardUniId(name);
      const key = schoolKey(name);
      const anchor = `rk-${uniId || key.replace(/\s+/g, "-")}`;
      const year = page.edition.match(/\d{4}/)?.[0] ?? "2026";
      const entry = {
        key: page.slug,
        label: RANKING_LABELS[page.slug] ?? page.slug,
        name,
        rank,
        edition: page.edition,
        year,
        tied: (counts.get(rank) ?? 0) > 1,
        url: `/pages/${page.slug}.html#${anchor}`,
        official: page.official,
      };
      for (const nameKey of [key, key.replace(/^the /, "")]) {
        if (!byName[nameKey]) byName[nameKey] = [];
        add(byName[nameKey], entry);
      }
      if (uniId) {
        if (!byId[uniId]) byId[uniId] = [];
        add(byId[uniId], entry);
      }
    }
  }
  return { byId, byName };
}

function rankingPage(p) {
  const counts = new Map();
  for (const [rank] of p.rows) counts.set(rank, (counts.get(rank) ?? 0) + 1);
  const rows = p.rows
    .map(([rank, name]) => {
      const uniId = dashboardUniId(name);
      const tied = (counts.get(rank) ?? 0) > 1;
      const anchor = `rk-${uniId || schoolKey(name).replace(/\s+/g, "-")}`;
      const attrName = name.replace(/"/g, "&quot;");
      const rankLabel = tied ? `T${rank}` : `${rank}`;
      const rowLabel = `Open profile for ${attrName}, ${tied ? `tied at rank ${rank}` : `rank ${rank}`}`;
      return `                <div class="rk-row" id="${anchor}" role="button" tabindex="0" data-uni-profile="" data-uni-id="${uniId}" data-uni-name="${attrName}" data-uni-rank="${rank}" data-uni-source="${p.tableTitle}" data-uni-ranking="${p.slug}" data-uni-edition="${p.edition}" aria-label="${rowLabel}">
                  <span class="rk-rank${tied ? " rk-rank--tied" : ""}" title="${tied ? `Tied at rank ${rank}` : `Rank ${rank}`}">${rankLabel}</span>
                  <span class="rk-school">${rankingMark(name, uniId)}<span class="rk-name">${name}</span></span>
                  <span class="rk-open" aria-hidden="true">Profile →</span>
                </div>`;
    })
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
  return shell(
    p,
    [
      hero,
      board,
      stepsBlock("How to use a ranking", "Three habits that keep a ranking useful without letting it decide for you.", p.steps),
      faqBlock("Common questions", "FAQ", p.faqs),
      CTA
    ].join("\n")
  );
}

const HOME_REVIEW_META = {
  "Marcus Johnson": ["2029", 5], "Ayesha Khan": ["2029", 4], "Daniyal Raza": ["2030", 3], "Sofia Martinez": ["2029", 5],
  "Tobi Adeyemi": ["2030", 4], "Lina Haddad": ["2029", 4], "Arjun Mehta": ["2030", 4], "Emily Carter": ["2029", 5],
  "Hamza Sheikh": ["2029", 3], "Grace Kim": ["2030", 4], "Zainab Ali": ["2029", 4], "Noah Williams": ["2029", 3],
  "Fatima Noor": ["2030", 5], "Lucas Silva": ["2029", 4], "Mena Soliman": ["2030", 3], "Aisha Bello": ["2029", 4],
  "Rohan Patel": ["2029", 5], "Sara Qureshi": ["2029", 4], "Daniel Okafor": ["2030", 4], "Mei Chen": ["2029", 3],
  "Bilal Ahmed": ["2030", 5], "Hannah Weber": ["2029", 4], "Ibrahim Al-Sayed": ["2030", 3], "Priya Nair": ["2029", 5],
  "Omar Khalid": ["2029", 4], "Camille Laurent": ["2030", 4], "Yusuf Rahman": ["2029", 3], "Zara Hussain": ["2030", 5],
  "Kelvin Mensah": ["2029", 4], "Elena Rossi": ["2030", 5]
};
const FALLBACK_CLASSES = ["2029", "2030", "2029", "2030", "2028", "2029"];
const REVIEW_STAR_PATH = "M12 2.4c.4 0 .8.2 1 .6l2.5 5 5.5.8c.9.1 1.3 1.3.6 1.9l-4 3.9.9 5.5c.2.9-.8 1.6-1.6 1.2L12 18.5l-4.9 2.8c-.8.4-1.8-.3-1.6-1.2l.9-5.5-4-3.9c-.7-.6-.3-1.8.6-1.9l5.5-.8 2.5-5c.2-.4.6-.6 1-.6z";

function reviewStars(rating) {
  return Array.from({ length: 5 }, (_, i) =>
    `<svg class="review-star ${i < rating ? "is-on" : "is-off"}" viewBox="0 0 24 24" aria-hidden="true"><path d="${REVIEW_STAR_PATH}"/></svg>`
  ).join("");
}

function reviewRating(text) {
  const critical = /but |wish|was a bit|a bit|a little|a moment|slow|missed one|missed|outdated|generic|took me a while|disagree|harsh|hard to hear|only used half|expected|rather|not sure|confus|crowded|too |little|less /i.test(text);
  return critical ? 4 : 5;
}

function reviewsPage() {
  const cards = reviews
    .map(([name, avatar, , text], i) => {
      const meta = HOME_REVIEW_META[name];
      const gradYear = meta ? meta[0] : FALLBACK_CLASSES[i % FALLBACK_CLASSES.length];
      const rating = meta ? meta[1] : reviewRating(text);
      return `            <article class="rv-card" data-reveal data-review-rating="${rating}" data-review-year="${gradYear}">
              <div class="rv-person">
                <img src="/images/pfps/${avatar}.webp" width="46" height="46" alt="" loading="lazy" draggable="false" />
                <div><strong>${name}</strong><span>Class of ${gradYear}</span></div>
              </div>
              <div class="rv-rating review-card__rating" data-rating="${rating}" aria-label="${rating} out of 5 stars">${reviewStars(rating)}</div>
              <p class="rv-text">${text}</p>
            </article>`;
    })
    .join("\n");
  const main = `        <section class="rv-hero">
          <div class="container" data-reveal>
            <p class="eyebrow">Reviews</p>
            <h1>What students say about [[mark:Arthic]].</h1>
            <p>Honest notes about Final Read, the shortlist, costs and deadlines.</p>
            <a class="btn btn--primary btn--lg" href="https://discord.gg/Ercenz4v8u" target="_blank" rel="noopener">Join our Discord</a>
          </div>
        </section>
        <section class="fp-section" style="padding-top:10px">
          <div class="container">
            <div class="rv-toolbar" data-reveal>
              <div class="rv-filters" role="group" aria-label="Filter reviews by rating">
                <button class="pill is-active" type="button" data-review-rating-filter="All">All</button>
                <button class="pill" type="button" data-review-rating-filter="5">5 stars</button>
                <button class="pill" type="button" data-review-rating-filter="4">4 stars</button>
                <button class="pill" type="button" data-review-rating-filter="3">3 stars</button>
              </div>
              <select id="review-year" aria-label="Filter reviews by class year">
                <option value="All">All classes</option>
                <option value="2030">Class of 2030</option>
                <option value="2029">Class of 2029</option>
                <option value="2028">Class of 2028</option>
              </select>
              <span class="rv-status muted small" id="review-count" role="status" aria-live="polite">${reviews.length} reviews</span>
            </div>
            <div class="rv-grid" aria-label="Student reviews">
${cards}
            </div>
            <p class="rv-empty" id="review-empty" hidden>No reviews match these filters.</p>
          </div>
        </section>
${faqBlock(
  "Common questions",
  "FAQ",
  [
    { q: "Are these reviews from real students?", a: "These notes are example feedback shared with Arthic. As more students send feedback in our Discord, we update this page." },
    { q: "Do you only show positive reviews?", a: "No. We mix honest notes, including critical ones, so new students can see what worked and what still needs work." },
    { q: "How can I share a review?", a: "Join our Discord and tell us what helped and what did not." }
  ]
)}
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
  const groupSlugs = ["using", "tools", "privacy"];
  const totalItems = groups.reduce((total, group) => total + group.items.length, 0);
  const groupsHtml = groups
    .map(
      (group, gi) => `            <div class="fp-group" id="faq-${groupSlugs[gi]}" data-faq-group>
              <p class="fp-group__title"><span class="fp-group__num">0${gi + 1}</span>${group.title}<span class="fp-group__count">${group.items.length} answers</span></p>
              <div class="fp-faq">
                <div class="faq-list">
${group.items
  .map(
    (item, i) => `                  <details data-faq-item data-reveal style="--delay:${i * 50}ms">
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
  const main = `        <section class="fp-hero">
          <div class="container fp-hero__grid">
            <div class="fp-hero__copy" data-reveal>
              <p class="eyebrow">FAQ</p>
              <h1>Questions students actually [[mark:ask]].</h1>
              <p class="fp-lead">Short answers about the tools, your data and what Arthic does not do.</p>
              <div class="fp-actions">
                <a class="btn btn--primary btn--lg" href="/#/signup">Start for free</a>
                <a class="btn btn--soft btn--lg" href="https://discord.gg/Ercenz4v8u" target="_blank" rel="noopener">Ask in Discord</a>
              </div>
              <ul class="fp-points"><li>Free for students</li><li>No paid tiers</li><li>Clear limits on AI</li></ul>
            </div>
            <div class="fp-art" data-reveal style="--delay:90ms">
              <div class="fp-art__frame" style="--frame:#fbf3e6">
                <img src="/images/features/guide-score.webp" alt="Arthic owl reading a book in a classroom" loading="eager" decoding="async" draggable="false" />
              </div>
            </div>
          </div>
        </section>
        <section class="fp-section" style="padding-top:10px">
          <div class="container">
            <div class="faq-toolbar" data-reveal>
              <label class="faq-search">
                <svg class="faq-search__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m16.5 16.5 4 4"></path></svg>
                <input id="faq-search" class="faq-search__input" type="search" placeholder="Search questions" autocomplete="off" aria-label="Search frequently asked questions" />
              </label>
              <nav class="faq-chips" aria-label="FAQ topics">
                <a href="#faq-using">Using Arthic</a>
                <a href="#faq-tools">Tools and limits</a>
                <a href="#faq-privacy">Privacy and AI</a>
              </nav>
            </div>
            <p class="faq-status" id="faq-status" role="status" aria-live="polite">${totalItems} answers</p>
${groupsHtml}
            <p class="faq-empty" id="faq-empty" hidden>No answers match “<span id="faq-empty-query"></span>”. Try another word or <a href="mailto:hello@arthic.tech">email us</a>.</p>
          </div>
        </section>
        <section class="fp-section">
          <div class="container">
            <div class="fp-head" data-reveal><p class="eyebrow">Still stuck?</p><h2>Ask us directly.</h2><p>Discord is fastest. Email works too.</p></div>
            <div class="fp-contact">
              <a class="fp-contact__card" href="https://discord.gg/Ercenz4v8u" target="_blank" rel="noopener" data-reveal>
                <img src="/images/discord.png" width="36" height="36" alt="" loading="lazy" />
                <div><strong>Join our Discord</strong><span>Ask questions and share feedback.</span></div>
              </a>
              <a class="fp-contact__card" href="mailto:hello@arthic.tech" data-reveal style="--delay:80ms">
                <img src="/images/gmail.svg?v=2" width="36" height="36" alt="" loading="lazy" />
                <div><strong>Email hello@arthic.tech</strong><span>For account and private questions.</span></div>
              </a>
            </div>
          </div>
        </section>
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
              <p class="fp-lead">Arthic gives your child one free workspace for universities, deadlines, costs and essays.</p>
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
${stepsBlock("What Arthic does for your child", "One place for the plan, from first shortlist to final essay check.", [
  { t: "One plan, not ten tabs", d: "Search universities, build a shortlist, track deadlines and compare costs in one free workspace." },
  { t: "Clear tools for hard decisions", d: "Chance Me shows how a profile reads at each school. Cost planner shows the yearly price. Final Read checks the essay without writing it." },
  { t: "Honest about its limits", d: "Arthic does not make admission decisions or replace a counselor. It is a planning guide." }
])}
        <section class="fp-section">
          <div class="container fp-split">
            <div class="fp-split__copy" data-reveal>
              <p class="eyebrow">Together at home</p>
              <h2>What you can look at together</h2>
              <p>The workspace is for students. The plan is easier when families can see the same facts.</p>
              <ul class="fp-checks">
                <li>The balance of the shortlist: reaches, targets and likelies</li>
                <li>The real yearly cost after aid, and the four-year total</li>
                <li>The deadline plan, starting from the earliest date</li>
                <li>What Final Read flagged in the essay, and what your child fixed</li>
              </ul>
            </div>
            <div class="fp-panel" data-reveal style="--delay:100ms">
${dashPreview("For parents", `                <div class="card">
                  <div class="card__head"><div><h2>Three things to look at</h2><p class="muted small">Saved to your child's account</p></div></div>
                  <ul class="balance-list">
                    <li><span>Shortlist</span><strong>8 schools · 2 likely</strong></li>
                    <li><span>Net price</span><strong>2 schools compared</strong></li>
                    <li><span>Next deadline</span><strong>Nov 1 · Early action</strong></li>
                  </ul>
                  <p class="muted small">Ask your child to show you their screen rather than sharing a login.</p>
                </div>`)}
            </div>
          </div>
        </section>
${faqBlock("Common questions", "FAQ", [
  { q: "How much does Arthic cost?", a: "Arthic is free for students. There are no paid tiers." },
  { q: "Can parents see my child's data?", a: "Data is saved to your child's account. Ask your child to show you their screen." },
  { q: "Does Arthic guarantee admission?", a: "No. Arthic is a planning guide. It does not make admission decisions and is not linked to any university." },
  { q: "Is AI writing my child's essay?", a: "No. Final Read does not write or rewrite the essay. It shows what to fix, and the student edits." },
  { q: "Where do costs and deadlines come from?", a: "Cost and deadline tools use numbers you enter from official university pages. Confirm them on the university's website." }
])}
${CTA}`;
  return shell(
    { slug: "parents", title: "For parents — Arthic College Planning", desc: "Clear planning, at no cost. Here is what Arthic does for your child, and what it does not do." },
    main
  );
}

function blogCard(post, i) {
  return `              <a class="fp-guide fp-guide--link" href="/pages/blog-${post.slug}.html" data-reveal style="--delay:${i * 60}ms">
                <span class="fp-guide__meta"><span class="fp-guide__tag">${post.tag}</span><span class="fp-guide__time">${readMinutes(post)} min read</span></span>
                <h3>${post.title}</h3>
                <p>${post.excerpt}</p>
                <span class="fp-guide__foot"><span>Read guide</span><span aria-hidden="true">→</span></span>
              </a>`;
}

function blogPage() {
  const cards = posts.map(blogCard).join("\n");
  const main = `        <section class="fp-hero fp-hero--center">
          <div class="container">
            <div class="fp-hero__copy" data-reveal>
              <p class="eyebrow">Blog</p>
              <h1>Guides for your [[mark:application]].</h1>
              <p class="fp-lead">Full guides on shortlists, essays, deadlines, costs, scholarships and family talks. Written in plain English, with no filler.</p>
              <div class="fp-actions">
                <a class="btn btn--primary btn--lg" href="/#/signup">Start for free</a>
                <a class="btn btn--soft btn--lg" href="/pages/faq.html">Read the FAQ</a>
              </div>
              <ul class="fp-points"><li>${posts.length} full guides</li><li>Free to read</li><li>Each links to a tool</li></ul>
            </div>
          </div>
        </section>
        <section class="fp-section" style="padding-top:14px">
          <div class="container">
            <div class="fp-head" data-reveal><p class="eyebrow">All guides</p><h2>Start with the part you need</h2><p>Each guide is a full article. Use the tool at the end when you want to put it to work.</p></div>
            <div class="fp-guides">
${cards}
            </div>
          </div>
        </section>
${CTA}`;
  return shell(
    { slug: "blog", title: "Guides for your application. — Arthic College Planning", desc: "Practical full guides on balanced shortlists, essays, deadlines, real costs, scholarships and talking about the plan at home." },
    main
  );
}

function blogPostPage(post) {
  const sections = post.sections
    .map(
      (sec) => `        <section class="article-block" data-reveal>
          <h2>${sec.h}</h2>
${sec.p.map((p) => `          <p>${p}</p>`).join("\n")}
${sec.ul ? `          <ul>\n${sec.ul.map((li) => `            <li>${li}</li>`).join("\n")}\n          </ul>` : ""}
        </section>`,
    )
    .join("\n");
  const main = `        <article class="article">
          <div class="container">
            <a class="article-back" href="/pages/blog.html">← All guides</a>
            <header class="article-head" data-reveal>
              <p class="eyebrow">${post.tag}</p>
              <h1>${post.title}</h1>
              <p class="article-lead">${post.excerpt}</p>
              <p class="article-meta">${readMinutes(post)} min read</p>
            </header>
            <div class="article-body">
${sections}
              <aside class="article-tool" data-reveal>
                <div>
                  <p class="eyebrow">Tool</p>
                  <h2>${post.tool.label}</h2>
                  <p>${post.tool.text}</p>
                </div>
                <a class="btn btn--primary" href="${post.tool.href}">${post.tool.label}</a>
              </aside>
            </div>
          </div>
        </article>
${CTA}`;
  return shell(
    { slug: `blog-${post.slug}`, title: `${post.title} — Arthic Guides`, desc: post.excerpt },
    main
  );
}

// Write all pages
const outputs = [];
writeFileSync(path.join(frontend, "src/uni-rankings.json"), JSON.stringify(buildRankingIndex(), null, 2) + "\n");

for (const page of featurePages) outputs.push([page.slug, featurePage(page)]);
for (const page of rankingPages) outputs.push([page.slug, rankingPage(page)]);
outputs.push(["reviews", reviewsPage()]);
outputs.push(["faq", faqPage()]);
outputs.push(["parents", parentsPage()]);
outputs.push(["blog", blogPage()]);
for (const post of posts) outputs.push([`blog-${post.slug}`, blogPostPage(post)]);

for (const [slug, html] of outputs) {
  writeFileSync(path.join(pagesDir, `${slug}.html`), html, "utf8");
}
console.log(`Wrote ${outputs.length} pages. Reviews: ${reviews.length}.`);
