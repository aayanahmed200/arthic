/**
 * Keeps the question numbers in the page copy equal to the question bank.
 *
 * The hero, the stats row, the method page and the practice total used to be
 * typed by hand, so they drifted from the bank (1,060 shipped while the bank
 * held 1,128). This runs before every build and rewrites the numbers from
 * SAMPLE_QUESTIONS, then prints what it changed.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PAGES = ["index.html", "method.html", "study-preview.html"];

const server = await createServer({
  root,
  configFile: path.join(root, "vite.config.ts"),
  server: { middlewareMode: true },
  appType: "custom",
});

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

  for (const page of PAGES) {
    const file = path.join(root, page);
    const before = readFileSync(file, "utf8");
    const after = before
      .replace(/\b\d{1,3}(?:,\d{3})+(?= questions?)/g, format(total))
      .replace(/data-bank-total>\s*[\d,]+/g, `data-bank-total>${format(total)}`)
      .replace(/(<strong>)[\d,]+(?=<\/strong>\s*<span>original questions)/g, `$1${format(total)}`)
      .replace(/(<strong>)\d+(?=<\/strong>\s*<span>questions per exam)/g, `$1${perExam}`)
      .replace(/\b\d{3}(?= for each exam)/g, String(perExam))
      .replace(/\b\d{3}(?= questions in each exam track)/g, String(perExam))
      .replace(/(data-home-counter>01 \/ )\d+/g, `$1${perExam}`);
    if (after !== before) {
      writeFileSync(file, after);
      changed += 1;
      console.log(`sync-question-counts: updated ${page} (${format(total)} total, ${perExam} per exam)`);
    }
  }

  console.log(
    changed === 0
      ? `sync-question-counts: page copy already matches the bank (${format(total)} total, ${perExam} per exam)`
      : `sync-question-counts: ${changed} page(s) updated`,
  );
} finally {
  await server.close();
}
