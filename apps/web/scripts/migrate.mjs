// Creates or updates the database: the auth tables first, then the application tables.
// Usage: node --env-file=.env.local scripts/migrate.mjs
import { getMigrations } from "better-auth/db/migration";
const { auth } = await import("../lib/server/auth.ts");
const { pool, APP_SCHEMA } = await import("../lib/server/db.ts");
const { backendEnabled } = await import("../lib/server/env.ts");
if (!backendEnabled) { console.error("Set DATABASE_URL and BETTER_AUTH_SECRET first."); process.exit(1); }
const { toBeCreated, toBeAdded, runMigrations } = await getMigrations(auth.options);
console.log(`auth: ${toBeCreated.length} table(s) to create, ${toBeAdded.length} to alter`);
await runMigrations();
await pool().query(APP_SCHEMA);
console.log("application tables ready");
await pool().end();
