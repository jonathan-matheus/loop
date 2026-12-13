/**
 * Runs once when the Next.js server starts, before it answers any request:
 * brings the database schema up to date (drizzle/ migrations).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs" && process.env.DATABASE_URL) {
    const { runMigrations } = await import("./lib/server/migrate");
    await runMigrations();
  }
}
