import { readFileSync } from "node:fs";
import { z } from "zod";

import { createDatabase, readDatabaseUrl } from "../../db/client.ts";
import { provisionPlatformUser } from "./platform-auth.model.ts";

class ProvisioningError extends Error {}

async function main() {
  const parsed = z.string().trim().toLowerCase().max(254).pipe(z.email()).safeParse(process.argv[2]);
  if (!parsed.success || process.argv.length !== 3) throw new ProvisioningError("Provide a single valid email argument.");
  if (process.stdin.isTTY) throw new ProvisioningError("Pipe the password to this command through standard input.");

  const password = readFileSync(0, "utf8").replace(/\r?\n$/, "");
  if (password.length < 8 || password.length > 1024 || /[\r\n]/.test(password)) {
    throw new ProvisioningError("Provide a single password of 8 to 1024 characters through standard input.");
  }

  const databaseUrl = readDatabaseUrl(process.env);
  if (!databaseUrl) throw new ProvisioningError("DATABASE_URL is required.");
  const database = createDatabase(databaseUrl);
  try {
    const result = await provisionPlatformUser(database.db, parsed.data, password);
    if (result === "conflict") throw new ProvisioningError("A Super Admin account already uses that email. Its password was left unchanged.");
    console.log(result === "created" ? "Super Admin account created." : "Super Admin account already exists with the same password.");
  } finally {
    await database.close();
  }
}

try {
  await main();
} catch (error) {
  // Database driver messages may contain SQL parameters. Keep CLI errors free of credentials.
  const message = error instanceof ProvisioningError ? error.message
    : "Could not provision the Super Admin account. Check the database and migrations.";
  console.error(message);
  process.exitCode = 1;
}
