import "server-only";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

export type Db = NodePgDatabase<typeof schema>;

// One pool per process. In dev, hot reload re-runs this module, so the pool
// is kept on globalThis to avoid opening new connections on every edit.
const globalForDb = globalThis as unknown as { loopPool?: Pool; loopDb?: Db };

/** The database, created on first use (so `next build` never needs a connection). */
export function getDb(): Db {
  if (!globalForDb.loopDb) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL não definida.");
    globalForDb.loopPool = new Pool({ connectionString: url, max: 5 });
    globalForDb.loopDb = drizzle(globalForDb.loopPool, { schema });
  }
  return globalForDb.loopDb;
}
