import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const here = fileURLToPath(new URL(".", import.meta.url));

// Tests of the API routes. They need a Postgres database: see test/setup.ts.
export default defineConfig({
  root: here,
  resolve: { alias: [{ find: /^@\//, replacement: here }] },
  test: { include: ["test/**/*.test.ts"], setupFiles: ["test/setup.ts"], fileParallelism: false, testTimeout: 60_000, hookTimeout: 60_000 },
});
