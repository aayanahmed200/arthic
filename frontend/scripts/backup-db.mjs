/**
 * Back up the Postgres database with pg_dump, or explain what is missing.
 *
 *   POSTGRES_URL=postgres://... node scripts/backup-db.mjs
 *
 * Writes a plain SQL file into ../backups (gitignored) and prints the path.
 * Restore with scripts/restore-db.mjs on a scratch database first.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const url = process.env.POSTGRES_URL;
if (!url) {
  console.error("POSTGRES_URL is not set. Export the database connection string first.");
  process.exit(1);
}

const dir = process.env.BACKUP_DIR || path.join(root, "..", "backups");
mkdirSync(dir, { recursive: true });
const stamp = new Date().toISOString().replace(/[:.]/g, "-");
const file = path.join(dir, `arthic-${stamp}.sql`);

const result = spawnSync("pg_dump", ["--no-owner", "--no-privileges", "--format=plain", "--file", file, url], {
  stdio: "inherit",
});

if (result.error) {
  console.error("Could not run pg_dump: " + result.error.message + ". Install the Postgres client tools and retry.");
  process.exit(1);
}
if (result.status !== 0) process.exit(result.status ?? 1);
console.log(`Backup written: ${file} (${Math.round(statSync(file).size / 1024)} KB)`);
