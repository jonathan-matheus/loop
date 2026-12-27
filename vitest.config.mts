import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname),
      // "server-only" throws outside React Server Components; tests run plain Node.
      "server-only": path.resolve(import.meta.dirname, "test/empty.ts"),
    },
  },
  test: { environment: "node", globalSetup: ["test/setup-db.ts"], include: ["**/*.test.ts"], exclude: ["node_modules/**"] },
});
