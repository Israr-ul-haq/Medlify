import { createApp } from "./app.ts";
import { readConfig } from "./config.ts";
import { createDatabase, readDatabaseUrl } from "./db/client.ts";

const { host, port } = readConfig(process.env);
const databaseUrl = readDatabaseUrl(process.env);
const database = databaseUrl ? createDatabase(databaseUrl) : undefined;
const server = createApp({
  checkConnection: database?.checkConnection,
  db: database?.db,
  platformToken: process.env.MEDLIFY_PLATFORM_API_TOKEN,
});

server.on("error", (error) => {
  console.error("Medlify API server error", error);
  process.exitCode = 1;
  server.close();
});

server.once("close", () => {
  void database?.close().catch(() => {
    console.error("Could not close the PostgreSQL pool.");
    process.exitCode = 1;
  });
});

server.listen(port, host, () => {
  console.log(`Medlify API listening on ${host}:${port}`);
});

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.once(signal, () => server.close());
}
