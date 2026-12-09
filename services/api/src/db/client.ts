import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";

import * as schema from "./schema.ts";

export { readDatabaseUrl } from "./environment.ts";

export function createDatabase(databaseUrl: string) {
  const pool = new pg.Pool({ connectionString: databaseUrl, connectionTimeoutMillis: 3000 });
  const db = drizzle(pool, { schema });

  pool.on("error", () => {
    console.error("An idle PostgreSQL connection failed.");
  });

  return {
    db,
    async checkConnection() {
      await db.execute(sql`select 1`);
    },
    close: () => pool.end(),
  };
}

export type Database = ReturnType<typeof createDatabase>["db"];
