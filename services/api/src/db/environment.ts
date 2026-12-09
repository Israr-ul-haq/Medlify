import { z } from "zod";

const databaseUrlSchema = z.url({ protocol: /^postgres(ql)?$/ });

export function readDatabaseUrl(env: NodeJS.ProcessEnv): string | undefined {
  if (env.DATABASE_URL === undefined) return undefined;
  const result = databaseUrlSchema.safeParse(env.DATABASE_URL);
  if (!result.success) throw new Error("DATABASE_URL must be a valid PostgreSQL connection URL.");
  return result.data;
}
