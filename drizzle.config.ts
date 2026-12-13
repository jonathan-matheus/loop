import { defineConfig } from "drizzle-kit";

// `npm run db:generate` turns changes in lib/server/schema.ts into a new SQL file in drizzle/.
export default defineConfig({
  dialect: "postgresql",
  schema: "./lib/server/schema.ts",
  out: "./drizzle",
  dbCredentials: { url: process.env.DATABASE_URL ?? "" },
});
