/**
 * Restore a backup into a scratch database and verify it has tables.
 *
 *   RESTORE_DATABASE_URL=postgres://... node scripts/restore-db.mjs ../backups/arthic-xxxx.sql
 *
 * This refuses to run without a separate RESTORE_DATABASE_URL, so a restore
 * rehearsal can never overwrite the production database by mistake.
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import path from "node:path";

const file = process.argv[2];
if (!file) {
  console.error("Usage: RESTORE_DATABASE_URL=... node scripts/restore-db.mjs <backup.sql>");
  process.exit(1);
}
if (!existsSync(file)) {
  console.error("Backup file not found: " + file);
  process.exit(1);
}

const target = process.env.RESTORE_DATABASE_URL;
if (!target) {
  console.error("RESTORE_DATABASE_URL is not set. Point it at a scratch database, never production.");
  process.exit(1);
}
if (target === process.env.POSTGRES_URL) {
  console.error("RESTORE_DATABASE_URL matches POSTGRES_URL. Use a separate scratch database for a restore test.");
  process.exit(1);
}

const restore = spawnSync("psql", ["--set", "ON_ERROR_STOP=1", "--file", path.resolve(file), target], { stdio: "inherit" });
if (restore.error) {
  console.error("Could not run psql: " + restore.error.message + ". Install the Postgres client tools and retry.");
  process.exit(1);
}
if (restore.status !== 0) process.exit(restore.status ?? 1);

const count = spawnSync(
  "psql",
  [target, "-tAc", "SELECT count(*) FROM information_schema.tables WHERE table_schema = 'public'"],
  { encoding: "utf8" },
);
const tables = Number(String(count.stdout ?? "").trim());
if (!Number.isFinite(tables) || tables < 1) {
  console.error("Restore finished but no public tables were found. Treat this restore as failed.");
  process.exit(1);
}
console.log(`Restore verified: ${tables} public tables found in the scratch database.`);
