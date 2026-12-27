import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";

/**
 * Runs once, before all test files: brings the test database up to date.
 * (Two files migrating an empty database at the same time would clash.)
 * Without DATABASE_URL the database tests are skipped, except on CI, where that is an error.
 */
export default async function setup() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    if (process.env.CI) throw new Error("CI sem DATABASE_URL: os testes de banco seriam pulados.");
    console.warn("⚠ Sem DATABASE_URL: os testes de banco serão PULADOS.");
    return;
  }
  const pool = new Pool({ connectionString: url, max: 1 });
  try {
    await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
  } finally {
    await pool.end();
  }
}
