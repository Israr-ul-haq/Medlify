import type { Health } from "@medlify/api-client";

export function readHealth(): Health {
  return { status: "ok" };
}

export async function isDatabaseReady(checkConnection: (() => Promise<void>) | undefined) {
  if (!checkConnection) return false;
  await checkConnection();
  return true;
}
