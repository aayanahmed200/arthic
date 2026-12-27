/**
 * Keeps the question numbers in page copy equal to the question bank.
 *
 * The hero, stats, exam pages, subject guides and practice total were typed
 * by hand, so they drifted from the bank. This runs before every build and
 * rewrites counts, topic cards and count copy from SAMPLE_QUESTIONS.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CORE_PAGES = ["index.html", "method.html", "practice.html"];
const EXAM_PAGES = {
  "lcat.html": "LCAT",
  "net.html": "NET",
  "css-mpt.html": "CSS",
  "mdcat.html": "MDCAT",
};
const GUIDE_PAGES = {
  "css-analytical-reasoning.html": ["CSS", "ANALYTICAL"],
  "css-civics-and-ethics.html": ["CSS", "CIVICS"],
  "css-economics.html": ["CSS", "ECONOMICS"],
  "css-english.html": ["CSS", "ENGLISH"],
  "css-general-studies.html": ["CSS", "GENERAL"],
  "css-governance.html": ["CSS", "GOVERNANCE"],
  "css-international-relations.html": ["CSS", "INTERNATIONAL"],
  "css-pakistan-studies.html": ["CSS", "PAKISTAN"],
  "lcat-analytical-reasoning.html": ["LCAT", "ANALYTICAL"],
  "lcat-english.html": ["LCAT", "ENGLISH"],
  "lcat-logical-reasoning.html": ["LCAT", "LOGIC"],
  "lcat-mathematics.html": ["LCAT", "MATH"],
  "lcat-verbal-reasoning.html": ["LCAT", "VERBAL"],
  "mdcat-biology.html": ["MDCAT", "BIO"],
  "mdcat-chemistry.html": ["MDCAT", "CHEM"],
  "mdcat-english.html": ["MDCAT", "ENGLISH"],
  "mdcat-logical-reasoning.html": ["MDCAT", "LOGIC"],
  "mdcat-physics.html": ["MDCAT", "PHY"],
  "net-biology.html": ["NET", "BIO"],
  "net-chemistry.html": ["NET", "CHEM"],
  "net-computer-science.html": ["NET", "CS"],
  "net-english.html": ["NET", "ENGLISH"],
  "net-mathematics.html": ["NET", "MATH"],
  "net-physics.html": ["NET", "PHY"],
};

const server = await createServer({
  root,
  configFile: path.join(root, "vite.config.ts"),
  server: { middlewareMode: true },
  appType: "custom",
});

function plural(count, one, many) {
  return count === 1 ? one : many;
}

try {
  const { SAMPLE_QUESTIONS } = await server.ssrLoadModule("/api/study/_sample-content.ts");
  const total = SAMPLE_QUESTIONS.length;
  const exams = new Map();
  for (const question of SAMPLE_QUESTIONS) {
    exams.set(question.examCode, (exams.get(question.examCode) || 0) + 1);
  }
  const perExam = Math.min(...exams.values());
  if (new Set(exams.values()).size !== 1) {
    console.warn("sync-question-counts: exam tracks are uneven:", Object.fromEntries(exams));
  }

  const format = (value) => value.toLocaleString("en-US");
  let changed = 0;

  const bySubject = (examCode, subjectCode) => {
    const list = SAMPLE_QUESTIONS.filter((question) =>
      question.examCode === examCode && question.subjectCode === subjectCode);
    return list;
  };
  const topicRows = (list) => {
    const counts = new Map();
    for (const question of list) counts.set(question.topic, (counts.get(question.topic) || 0) + 1);
    return [...counts.entries()]
      .map(([topic, count]) => ({ topic, count }))
      .sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic));
  };
  const cardsFor = (rows) => rows.slice(0, 12).map((row) =>
    "      <article class=\"exam-subject-card\">\n" +
    "        <span class=\"exam-subject-card__count\">" + format(row.count) + " " + plural(row.count, "question", "questions") + "</span>\n" +
    "        <h3>" + row.topic + "</h3>\n" +
    "      </article>"
  ).join("\n");

  const cleanCopy = (html) => html
    .replace(/ with a clear explanation and a key takeaway/g, " with a clear explanation")
    .replace(/ with an explanation and a key takeaway/g, " with an explanation")
    .replace(/ with a worked explanation and a key takeaway/g, " with a worked explanation")
    .replace(/a worked explanation and a key takeaway/g, "a worked explanation")
    .replace(/explanation and key takeaway/g, "explanation");

  for (const page of CORE_PAGES) {
    const file = path.join(root, page);
    const before = readFileSync(file, "utf8");
    let after = cleanCopy(before)
      .replace(/\b\d{1,3}(?:,\d{3})+(?= questions?)/g, format(total))
      .replace(/\b\d{1,3}(?:,\d{3})+(?= (?:original|exam-aligned) questions)/g, format(total))
      .replace(/data-bank-total>\s*[\d,]+/g, `data-bank-total>${format(total)}`)
      .replace(/(<strong>)[\d,]+(?=<\/strong>\s*<span>(?:original|exam-aligned) questions)/g, `$1${format(total)}`)
      .replace(/(<strong>)[\d,]+(?=<\/strong>\s*<span>questions per exam)/g, `$1${format(perExam)}`)
      .replace(/\bEach exam has [\d,]+(?= questions)/g, `Each exam has ${format(perExam)}`)
      .replace(/\bEach track has [\d,]+(?= (?:original|exam-aligned) questions)/g, `Each track has ${format(perExam)}`)
      .replace(/\b\d[\d,]*(?= for each exam)/g, format(perExam))
      .replace(/\b\d[\d,]*(?= questions in each exam track)/g, format(perExam))
      .replace(/(data-home-counter>01 \/ )[\d,]+/g, `$1${perExam}`);
    // Topic counts inside guide/landing cards are handled below; leave the rest.
    if (after !== before) {
      writeFileSync(file, after);
      changed += 1;
      console.log(`sync-question-counts: updated ${page} (${format(total)} total, ${format(perExam)} per exam)`);
    }
  }

  for (const [page, examCode] of Object.entries(EXAM_PAGES)) {
    const file = path.join(root, page);
    const before = readFileSync(file, "utf8");
    let after = cleanCopy(before)
      .replace(/(<span>)[\d,]+(?= questions<\/span>)/g, `$1${format(perExam)}`)
      .replace(/(<span class="career-intro__aside-label">[^<]*<\/span>\s*<strong>)[\d,]+(?=<\/strong>)/g, `$1${format(perExam)}`)
      .replace(/(\bFrom the )[\d,]+(?=-question )/g, `$1${format(perExam)}`)
      .replace(/(<span>[^<]*· )[\d,]+(?= questions<\/span>)/g, `$1${format(perExam)}`)
      .replace(/(\bwith )[\d,]+(?= (?:original|exam-aligned) practice questions)/g, `$1${format(perExam)}`);
    after = after.replace(/<article class="exam-subject-card">[\s\S]*?<\/article>/g, (article) => {
      const href = /href="\/([^"]+\.html)"/.exec(article)?.[1];
      if (!href || !GUIDE_PAGES[href] || GUIDE_PAGES[href][0] !== examCode) return article;
      const count = bySubject(examCode, GUIDE_PAGES[href][1]).length;
      return article.replace(
        /(<span class="exam-subject-card__count">)[\d,]+ questions?(<\/span>)/,
        `$1${format(count)} ${plural(count, "question", "questions")}$2`,
      );
    });
    if (after !== before) {
      writeFileSync(file, after);
      changed += 1;
      console.log(`sync-question-counts: updated ${page} (${format(perExam)} questions)`);
    }
  }

  for (const [page, [examCode, subjectCode]] of Object.entries(GUIDE_PAGES)) {
    const file = path.join(root, page);
    const before = readFileSync(file, "utf8");
    const list = bySubject(examCode, subjectCode);
    const count = list.length;
    const rows = topicRows(list);
    const topicCount = rows.length;
    let after = cleanCopy(before)
      .replace(/\b\d[\d,]* (original|exam-aligned) practice questions/g, `${format(count)} $1 practice questions`)
      .replace(/(<span class="career-intro__aside-label">[^<]*<\/span>\s*<strong>)[\d,]+(?=<\/strong>)/g, `$1${format(count)}`)
      .replace(/(<span>[^<]*· )[\d,]+(?= questions<\/span>)/g, `$1${format(count)}`)
      .replace(/[\d,]+ topics at easy/g, `${format(topicCount)} topics at easy`)
      .replace(/[\d,]+ topics in the bank/g, `${format(topicCount)} topics in the bank`)
      .replace(/<p>[\d,]+ topics across three difficulty levels\.<\/p>/g, `<p>${format(topicCount)} topics across three difficulty levels.</p>`);
    const shown = Math.min(12, topicCount);
    const more = Math.max(0, topicCount - shown);
    after = after.replace(
      /The \d+ largest topics are shown\.[^<]*/,
      more > 0
        ? `The ${shown} largest topics are shown. ${more} more ${plural(more, "topic is", "topics are")} in practice sets too.`
        : `The ${shown} largest ${plural(shown, "topic is", "topics are")} shown.`,
    );
    after = after.replace(/<div class="exam-subject-grid">[\s\S]*?<\/div>/,
      `<div class="exam-subject-grid">\n${cardsFor(rows)}\n    </div>`);
    if (after !== before) {
      writeFileSync(file, after);
      changed += 1;
      console.log(`sync-question-counts: updated guide ${page} (${format(count)} questions, ${topicCount} topics)`);
    }
  }

  // Remove stale "key takeaway" wording from the other public pages too.
  for (const page of ["pricing.html", "privacy.html", "sample-questions.html", "subjects.html", "progress.html", "plan.html"]) {
    const file = path.join(root, page);
    const before = readFileSync(file, "utf8");
    const after = cleanCopy(before);
    if (after !== before) {
      writeFileSync(file, after);
      changed += 1;
      console.log(`sync-question-counts: cleaned copy on ${page}`);
    }
  }

  console.log(
    changed === 0
      ? `sync-question-counts: page copy already matches the bank (${format(total)} total, ${format(perExam)} per exam)`
      : `sync-question-counts: ${changed} page(s) updated`,
  );
} finally {
  await server.close();
}
