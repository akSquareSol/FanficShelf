import fs from "fs";
import path from "path";
import url from "url";
import { pool } from "../db/pool.js";

const __dirname = path.dirname(url.fileURLToPath(import.meta.url));

async function ensureTable() {
  await pool.query(
    `CREATE TABLE IF NOT EXISTS _migrations (id SERIAL PRIMARY KEY, name TEXT UNIQUE, run_at TIMESTAMP DEFAULT NOW())`
  );
}

async function main() {
  await ensureTable();
  const dir = path.join(__dirname, "../../migrations");
  const files = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".sql"))
    .sort();
  const ran = new Set(
    (await pool.query("SELECT name FROM _migrations")).rows.map((r) => r.name)
  );
  for (const f of files) {
    if (ran.has(f)) continue;
    const sql = fs.readFileSync(path.join(dir, f), "utf8");
    // naive split
    const statements = sql
      .split(/;\s*\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    try {
      await pool.query("BEGIN");
      for (const s of statements) {
        await pool.query(s);
      }
      await pool.query("INSERT INTO _migrations (name) VALUES ($1)", [f]);
      await pool.query("COMMIT");
      // eslint-disable-next-line no-console
      console.log("Ran migration", f);
    } catch (e) {
      await pool.query("ROLLBACK");
      // eslint-disable-next-line no-console
      console.error("Migration failed", f, e);
      process.exitCode = 1;
      break;
    }
  }
  await pool.end();
}

main();

