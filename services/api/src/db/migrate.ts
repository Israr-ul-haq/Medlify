import { fileURLToPath } from "node:url";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import pg from "pg";

import { readDatabaseUrl } from "./environment.ts";

const migrationsFolder = fileURLToPath(new URL("../../drizzle/", import.meta.url));

async function applyMigrations() {
  const connectionString = readDatabaseUrl(process.env);
  if (!connectionString) throw new Error("Set DATABASE_URL before applying migrations.");

  const client = new pg.Client({ connectionString, connectionTimeoutMillis: 5000 });
  try {
    await client.connect();
    // Hold the lock on the same PostgreSQL session until migration is complete.
    await client.query("select pg_advisory_lock(hashtextextended('medlify:drizzle:migrate', 0))");
    await migrate(drizzle(client), { migrationsFolder });
    console.log("Database migrations are up to date.");
  } finally {
    await client.end();
  }
}

applyMigrations().catch((error: unknown) => {
  console.error("Database migration failed:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
