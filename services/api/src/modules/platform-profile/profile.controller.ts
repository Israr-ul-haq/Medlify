import type { IncomingMessage, ServerResponse } from "node:http";

import type { Database } from "../../db/client.ts";
import { readJson } from "../../http/request.ts";
import { sendSuccess } from "../../http/response.ts";
import { getProfile, saveProfile } from "./profile.model.ts";
import { platformProfileSchema } from "./profile.schema.ts";

export async function handleProfile(db: Database, request: IncomingMessage, response: ServerResponse) {
  if (request.method === "PUT") {
    const input = platformProfileSchema.parse(await readJson(request));
    sendSuccess(response, 200, await saveProfile(db, input));
    return;
  }

  sendSuccess(response, 200, await getProfile(db));
}
