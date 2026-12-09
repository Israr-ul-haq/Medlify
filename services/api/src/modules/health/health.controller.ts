import type { ServerResponse } from "node:http";

import { sendError, sendSuccess } from "../../http/response.ts";
import { isDatabaseReady, readHealth } from "./health.model.ts";

export function getHealth(response: ServerResponse): void {
  sendSuccess(response, 200, readHealth());
}

export async function getReadiness(response: ServerResponse, checkConnection: (() => Promise<void>) | undefined) {
  let ready = false;
  try {
    ready = await isDatabaseReady(checkConnection);
  } catch {
    // The probe reports availability without exposing database connection details.
  }

  if (ready) {
    sendSuccess(response, 200, { status: "ready" });
  } else {
    sendError(response, 503, { code: "DATABASE_UNAVAILABLE", message: "The database is not ready." });
  }
}
