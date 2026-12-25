/**
 * Builds the revision-note pages from the question bank takeaways.
 *
 * Writes revision.html (the hub) and one printable page per exam track:
 * revision-lcat.html, revision-net.html, revision-css.html, revision-mdcat.html.
 * Every takeaway is grouped by subject and topic. No answers are included.
 *
 *   node scripts/gen-revision-notes.mjs
 */
import { writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const SUBJECT_LABELS = {
  BIO: "Biology",
  CHEM: "Chemistry",
  PHY: "Physics",
  MATH: "Mathematics",
  CS: "Computer science",
  ENGLISH: "English",
  VERBAL: "Verbal reasoning",
  LOGIC: "Logical reasoning",
  GENERAL: "General studies",
  ANALYTICAL: "Analytical reasoning",
  PAKISTAN: "Pakistan studies",
  ECONOMICS: "Economics",
  INTERNATIONAL: "International relations",
  URDU: "Urdu",
  ISLAMIC: "Islamic studies",
  CIVICS: "Civics & ethics",
  GENERAL_ABILITIES: "General abilities",
  GENERAL_KNOWLEDGE: "General knowledge",
  ENVIRONMENT: "Environment",
  GEOGRAPHY: "Geography",
  DEVELOPMENT: "Development studies",
  SCIENCE: "General science",
  GOVERNANCE: "Governance",
};

const EXAMS = [
  {
    code: "LCAT",
    slug: "lcat",
    name: "LCAT",
    label: "LUMS LCAT",
    subjects: ["MATH", "VERBAL", "LOGIC", "ENGLISH", "ANALYTICAL"],
    blurb: "Mathematics, verbal reasoning, English, logical reasoning and analytical reasoning.",
  },
  {
    code: "NET",
    slug: "net",
    name: "NUST NET",
    label: "NUST NET",
    subjects: ["MATH", "PHY", "CHEM", "CS", "ENGLISH", "BIO"],
    blurb: "Mathematics, physics, chemistry, computer science, English and biology.",
  },
  {
    code: "CSS",
    slug: "css",
    name: "CSS MPT",
    label: "CSS MPT",
    subjects: [
      "ENGLISH", "ANALYTICAL", "GENERAL", "GENERAL_ABILITIES", "GENERAL_KNOWLEDGE",
      "PAKISTAN", "ECONOMICS", "INTERNATIONAL", "CIVICS", "GOVERNANCE",
      "ENVIRONMENT", "GEOGRAPHY", "DEVELOPMENT", "SCIENCE", "MATH", "LOGIC",
      "URDU", "ISLAMIC",
    ],
    blurb: "CSS MPT (MCQ screening): English, analytical reasoning, general knowledge, Pakistan studies, current affairs and Urdu.",
  },
  {
    code: "MDCAT",
    slug: "mdcat",
    name: "MDCAT",
    label: "MDCAT",
    subjects: ["BIO", "CHEM", "PHY", "ENGLISH", "LOGIC"],
    blurb: "Biology, chemistry, physics, English and logical reasoning.",
  },
];

const HEADER = `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
<meta name="color-scheme" content="light" />
<script>document.documentElement.setAttribute("data-theme", "light");</script>`;

const FAVICONS = `  <link rel="icon" href="/favicon.ico" sizes="any" />
  <link rel="icon" href="/favicon-rock-a.svg" type="image/svg+xml" />
  <link rel="icon" href="/favicon-rock-a-32.png" sizes="32x32" type="image/png" />
  <link rel="icon" href="/favicon-rock-a-48.png" sizes="48x48" type="image/png" />
  <link rel="icon" href="/favicon-rock-a-192.png" sizes="192x192" type="image/png" />
  <link rel="apple-touch-icon" href="/apple-touch-icon-180.png" sizes="180x180" />
  <link rel="manifest" href="/site.webmanifest" />
  <link rel="preload" href="/fonts/dm-sans-latin.woff2" as="font" type="font/woff2" crossorigin />`;

const NAV = `<a class="skip-link" href="#main">Skip to content</a>

<header class="op-header" data-header data-nav>
  <div class="op-header__inner">
    <a class="op-brand" href="/" aria-label="Arthic home"><img src="/arthic-rock-a.svg" alt="" width="34" height="34" /></a>
    <nav class="op-nav" aria-label="Primary navigation">
      <a href="/practice.html" data-nav-link>Practice</a>
      <a href="/subjects.html" data-nav-link>Exams</a>
      <a href="/method.html" data-nav-link>How it works</a>
      <a href="/#tools" data-nav-link>Free tools</a>
    </nav>
    <div class="op-actions">
      <a class="op-btn op-btn--solid" href="/practice.html">Start practising</a>
    </div>
    <button class="op-menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu"
      aria-label="Open menu" data-menu-toggle data-nav-toggle>
      <span></span><span></span>
    </button>
  </div>
</header>
<div class="mobile-menu" id="mobile-menu" data-mobile-menu data-mobile-nav hidden aria-hidden="true">
  <nav aria-label="Mobile navigation">
    <a href="/practice.html" data-nav-link>Practice</a>
    <a href="/subjects.html" data-nav-link>Exams</a>
    <a href="/method.html" data-nav-link>How it works</a>
    <a href="/#tools" data-nav-link>Free tools</a>
  </nav>
  <div class="mobile-menu__actions">
    <a class="op-btn op-btn--solid" href="/practice.html">Start practising</a>
  </div>
</div>`;

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function cleanText(value) {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function jsonForScript(value) {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

function head({ title, description, canonicalUrl, jsonLd }) {
  const safeTitle = escapeHtml(title);
  const safeDescription = escapeHtml(description);
  return `${HEADER}
<title>${safeTitle}</title>
<meta name="description" content="${safeDescription}" />
<meta name="theme-color" content="#f7f6f2" />
${FAVICONS}
<link rel="canonical" href="${canonicalUrl}" />
<meta property="og:type" content="website" />
<meta property="og:site_name" content="Arthic" />
<meta property="og:title" content="${safeTitle}" />
<meta property="og:description" content="${safeDescription}" />
<meta property="og:image" content="https://www.arthic.tech/og-image.png" />
<meta property="og:url" content="${canonicalUrl}" />
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${safeTitle}" />
<meta name="twitter:description" content="${safeDescription}" />
<meta name="twitter:image" content="https://www.arthic.tech/og-image.png" />
<script type="application/ld+json">
${jsonForScript(jsonLd)}
</script>
</head>`;
}

function pageWebJsonLd({ name, url, description, crumbs }) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        name,
        url,
        description,
        isPartOf: { "@type": "WebSite", name: "Arthic", url: "https://www.arthic.tech/" },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((crumb, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: crumb.name,
          item: crumb.url,
        })),
      },
    ],
  };
}

function groupExamQuestions(questions) {
  const bySubject = new Map();
  for (const question of questions) {
    const takeaway = cleanText(question.takeaway);
    const topic = cleanText(question.topic);
    if (!takeaway || !topic) continue;
    if (!bySubject.has(question.subjectCode)) bySubject.set(question.subjectCode, new Map());
    const topics = bySubject.get(question.subjectCode);
    if (!topics.has(topic)) topics.set(topic, []);
    const list = topics.get(topic);
    const key = takeaway.toLowerCase();
    if (!list.some((entry) => entry.key === key)) list.push({ key, text: takeaway });
  }
  return bySubject;
}

function subjectPracticeHref(examCode, subjectCode) {
  // LCAT practice groups English, logic and analytical under the verbal filter.
  const practiceSubject = examCode === "LCAT" && subjectCode !== "MATH" ? "VERBAL" : subjectCode;
  return "/practice.html?exam=" + encodeURIComponent(examCode) + "&subject=" + encodeURIComponent(practiceSubject);
}

function renderTrackPage(exam, questions, stats) {
  const title = exam.name + " revision notes from takeaways | Arthic";
  const description = exam.name + " revision notes with " + stats.takeawayCount +
    " one-line takeaways grouped by subject and topic. Read on your phone or print the sheet.";
  const url = "https://www.arthic.tech/revision-" + exam.slug + ".html";
  const jsonLd = pageWebJsonLd({
    name: title,
    url,
    description,
    crumbs: [
      { name: "Arthic", url: "https://www.arthic.tech/" },
      { name: "Revision notes", url: "https://www.arthic.tech/revision.html" },
      { name: exam.name + " revision notes", url },
    ],
  });

  const bySubject = groupExamQuestions(questions);
  const orderedSubjectCodes = [
    ...exam.subjects.filter((code) => bySubject.has(code)),
    ...[...bySubject.keys()].filter((code) => !exam.subjects.includes(code)).sort(),
  ];

  const jump = orderedSubjectCodes.map((code) => {
    const topics = bySubject.get(code);
    const count = [...topics.values()].reduce((sum, list) => sum + list.length, 0);
    return `<a href="#subject-${escapeHtml(code)}">${escapeHtml(SUBJECT_LABELS[code] ?? code)} (${count})</a>`;
  }).join("\n        ");

  const sections = orderedSubjectCodes.map((code) => {
    const label = SUBJECT_LABELS[code] ?? code;
    const topics = [...bySubject.get(code).entries()].sort((a, b) => a[0].localeCompare(b[0]));
    const takeawayCount = topics.reduce((sum, [, list]) => sum + list.length, 0);
    const topicCards = topics.map(([topic, list]) => `        <article class="revision-topic">
          <h3>${escapeHtml(topic)}</h3>
          <ul>
${list.map((entry) => `            <li>${escapeHtml(entry.text)}</li>`).join("\n")}
          </ul>
        </article>`).join("\n");

    return `    <section class="revision-subject" id="subject-${escapeHtml(code)}" aria-labelledby="subject-title-${escapeHtml(code)}">
      <div class="revision-subject__head">
        <div>
          <h2 id="subject-title-${escapeHtml(code)}">${escapeHtml(label)}</h2>
          <p>${takeawayCount} ${takeawayCount === 1 ? "takeaway" : "takeaways"} across ${topics.length} ${topics.length === 1 ? "topic" : "topics"}.</p>
        </div>
        <a class="home-button home-button--secondary" href="${escapeHtml(subjectPracticeHref(exam.code, code))}">Practise ${escapeHtml(label)}</a>
      </div>
      <div class="revision-topics">
${topicCards}
      </div>
    </section>`;
  }).join("\n\n");

  return `<!doctype html>
<html lang="en">
<head>
${head({ title, description, canonicalUrl: url, jsonLd }).replace(/^<!doctype html>\n<html lang="en">\n<head>\n/, "")}
<body class="content-page exam-landing-page revision-page exam-landing-page--${exam.slug}">
${NAV}
<main id="main" class="content-main">
  <section class="content-hero content-container exam-landing-hero" id="top">
    <div class="content-hero__topline"><span>Revision notes</span><span>${escapeHtml(exam.name)}</span></div>
    <h1>${escapeHtml(exam.name)} revision notes, by subject and topic.</h1>
    <p class="content-hero__lede">One-line takeaways from the ${stats.questionCount.toLocaleString("en-US")} original Arthic ${escapeHtml(exam.name)} questions. Read them on your phone or print the sheet.</p>
    <div class="content-hero__actions exam-landing-hero__actions">
      <button class="home-button" type="button" data-print-revision>Print this sheet</button>
      <a class="home-button home-button--secondary" href="/practice.html?exam=${exam.code}&amp;type=READINESS">Try a readiness check</a>
      ${exam.code === "CSS" ? '<a class="home-button home-button--secondary" href="/css-mpt.html">CSS MPT home</a>' : ""}
      <a class="home-button home-button--secondary" href="/revision.html">All revision notes</a>
    </div>
  </section>

  <section class="content-container exam-landing-section" id="notes">
    <div class="revision-summary">
      <span><strong>${orderedSubjectCodes.length}</strong> subjects</span>
      <span><strong>${stats.topicCount}</strong> topics</span>
      <span><strong>${stats.takeawayCount}</strong> takeaways</span>
    </div>
    <nav class="revision-jump" aria-label="Jump to a subject">
        ${jump}
    </nav>
    <p class="method-note">These notes are short study hints from the Arthic question bank. They do not cover the full syllabus.</p>

${sections}

    <p class="method-note">Open your <a href="/progress.html">progress report</a> to see weak topics, or the <a href="/plan.html">exam-date study plan</a> to turn these notes into daily tasks.</p>
  </section>

  <section class="content-cta">
    <div class="content-container content-cta__inner">
      <div class="content-cta__copy">
        <div class="content-hero__topline"><span>Next step</span></div>
        <h2>Practise what you just read.</h2>
        <p>Answer 10 ${escapeHtml(exam.name)} questions and read the reason for each answer.</p>
      </div>
      <a class="home-button" href="/practice.html?exam=${exam.code}">Start ${escapeHtml(exam.name)} practice</a>
    </div>
  </section>
</main>

  <!-- site-footer -->

<script type="module" src="/src/revision.ts"></script>
</body>
</html>
`;
}

function renderHubPage(examStats) {
  const title = "Revision notes from takeaways | Arthic";
  const description = "Free revision notes for LCAT, NUST NET and MDCAT, plus the separate CSS MPT track. One-line takeaways from every Arthic question, grouped by subject and topic to read or print.";
  const url = "https://www.arthic.tech/revision.html";
  const jsonLd = pageWebJsonLd({
    name: title,
    url,
    description,
    crumbs: [
      { name: "Arthic", url: "https://www.arthic.tech/" },
      { name: "Revision notes", url },
    ],
  });

  const totalQuestions = examStats.reduce((sum, entry) => sum + entry.stats.questionCount, 0);
  const totalTakeaways = examStats.reduce((sum, entry) => sum + entry.stats.takeawayCount, 0);
  const cardFor = ({ exam, stats }) => `        <article class="revision-track">
          <span class="revision-track__tag">${escapeHtml(exam.label)}</span>
          <h3>${escapeHtml(exam.name)} revision notes</h3>
          <p>${escapeHtml(exam.blurb)}</p>
          <p class="revision-track__meta">${stats.takeawayCount} takeaways across ${stats.subjectCount} subjects and ${stats.topicCount} topics.</p>
          <a class="home-button home-button--secondary" href="/revision-${exam.slug}.html">Open notes</a>
        </article>`;
  const schoolCards = examStats.filter(({ exam }) => exam.code !== "CSS").map(cardFor).join("\n");
  const cssCards = examStats.filter(({ exam }) => exam.code === "CSS").map(cardFor).join("\n");

  return `<!doctype html>
<html lang="en">
<head>
${head({ title, description, canonicalUrl: url, jsonLd }).replace(/^<!doctype html>\n<html lang="en">\n<head>\n/, "")}
<body class="content-page exam-landing-page revision-page">
${NAV}
<main id="main" class="content-main">
  <section class="content-hero content-container exam-landing-hero" id="top">
    <div class="content-hero__topline"><span>Revision notes</span><span>No account needed</span></div>
    <h1>Revision notes, by subject and topic.</h1>
    <p class="content-hero__lede">${totalTakeaways.toLocaleString("en-US")} one-line takeaways from ${totalQuestions.toLocaleString("en-US")} original Arthic questions, grouped by subject and topic. Print any sheet or read it on your phone.</p>
    <div class="content-hero__actions exam-landing-hero__actions">
      <a class="home-button" href="/practice.html?type=READINESS">Try a readiness check</a>
      <a class="home-button home-button--secondary" href="/plan.html">Open the study plan</a>
    </div>
  </section>

  <section class="content-container exam-landing-section" id="tracks">
    <h2>School exams.</h2>
    <p class="exam-landing-lede">LCAT, NUST NET and MDCAT. Each sheet groups takeaways by subject and topic. Print it or save it as a PDF.</p>
    <div class="revision-track-grid">
${schoolCards}
    </div>
    <h2>CSS MPT (separate track).</h2>
    <p class="exam-landing-lede">CSS MPT notes for graduate applicants. <a href="/css-mpt.html">Open the CSS MPT home</a> for CSS practice, subjects and study tools.</p>
    <div class="revision-track-grid">
${cssCards}
    </div>
    <p class="method-note">Every takeaway comes from an original Arthic practice question. The notes do not include answer keys.</p>
  </section>

  <section class="content-cta">
    <div class="content-container content-cta__inner">
      <div class="content-cta__copy">
        <div class="content-hero__topline"><span>Next step</span></div>
        <h2>Turn notes into practice.</h2>
        <p>Answer 10 questions to find your weak topics. The study plan then gives them more time.</p>
      </div>
      <a class="home-button" href="/practice.html">Start practising</a>
    </div>
  </section>
</main>

  <!-- site-footer -->

<script type="module" src="/src/revision.ts"></script>
</body>
</html>
`;
}

const server = await createServer({
  root,
  configFile: path.join(root, "vite.config.ts"),
  server: { middlewareMode: true },
  appType: "custom",
});

try {
  const { SAMPLE_QUESTIONS } = await server.ssrLoadModule("/api/study/_sample-content.ts");
  const examStats = [];

  for (const exam of EXAMS) {
    const questions = SAMPLE_QUESTIONS.filter((question) => question.examCode === exam.code);
    const bySubject = groupExamQuestions(questions);
    const topics = new Set();
    let takeawayCount = 0;
    for (const topicMap of bySubject.values()) {
      for (const [topic, list] of topicMap) {
        topics.add(topic);
        takeawayCount += list.length;
      }
    }
    const stats = {
      questionCount: questions.length,
      subjectCount: bySubject.size,
      topicCount: topics.size,
      takeawayCount,
    };
    const html = renderTrackPage(exam, questions, stats);
    writeFileSync(path.join(root, "revision-" + exam.slug + ".html"), html, "utf8");
    examStats.push({ exam, stats });
  }

  writeFileSync(path.join(root, "revision.html"), renderHubPage(examStats), "utf8");
  console.log(
    "revision-notes: " + examStats.length + " exam sheets, " +
      examStats.reduce((sum, entry) => sum + entry.stats.takeawayCount, 0) +
      " unique takeaways across " + examStats.reduce((sum, entry) => sum + entry.stats.topicCount, 0) + " topics",
  );
} finally {
  await server.close();
}
