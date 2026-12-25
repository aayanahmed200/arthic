/**
 * Secret hygiene check.
 *
 * Fails when a real-looking credential is committed, or when a local .env file
 * is tracked by git. Test fixtures such as "sb_secret_test_key" are ignored.
 */
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function git(args) {
  return execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
}

let tracked;
try {
  tracked = git(["ls-files"]).split(/\r?\n/).filter(Boolean);
} catch {
  console.log("Secret check skipped: git is not available.");
  process.exit(0);
}

const failures = [];

// Local environment files must never be tracked.
for (const file of tracked) {
  const base = path.basename(file);
  if (base === ".env" || base.startsWith(".env.") && base !== ".env.example") {
    failures.push(`tracked environment file: ${file}`);
  }
}

const PATTERNS = [
  ["Resend API key", /\bre_[A-Za-z0-9]{20,}\b/g],
  ["Stripe secret key", /\bsk_(?:live|test)_[A-Za-z0-9]{16,}\b/g],
  ["OpenAI-style key", /\bsk-[A-Za-z0-9_-]{24,}\b/g],
  ["GitHub token", /\bgh[pousr]_[A-Za-z0-9]{24,}\b/g],
  ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/g],
  ["private key block", /-----BEGIN [A-Z ]*PRIVATE KEY-----/g],
  ["Postgres URL with a password", /\bpostgres(?:ql)?:\/\/[^:\s]+:(?!\[YOUR-PASSWORD\]|password\b|pass\b)[^@\s]+@/gi],
];

const SKIP = /^(node_modules|dist|\.git|backups)\//;
for (const file of tracked) {
  if (SKIP.test(file) || file.endsWith(".png") || file.endsWith(".woff2") || file.endsWith(".ico")) continue;
  let text;
  try {
    if (statSync(path.join(root, file)).size > 2 * 1024 * 1024) continue;
    text = readFileSync(path.join(root, file), "utf8");
  } catch {
    continue;
  }
  for (const [label, pattern] of PATTERNS) {
    pattern.lastIndex = 0;
    const match = pattern.exec(text);
    if (!match) continue;
    // Example placeholders and test doubles are safe.
    if (/example|your[-_]|placeholder|test[-_]|fake|dummy/i.test(match[0])) continue;
    const line = text.slice(0, match.index).split(/\r?\n/).length;
    failures.push(`${label} in ${file}:${line}`);
  }
}

if (failures.length) {
  console.error("Secret check failed:");
  for (const line of failures) console.error("  " + line);
  process.exit(1);
}
console.log(`Secret check passed (${tracked.length} tracked files, no live-looking keys, no tracked .env).`);
