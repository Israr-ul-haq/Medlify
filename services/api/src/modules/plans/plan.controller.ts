import type { IncomingMessage, ServerResponse } from "node:http";

import type { Database } from "../../db/client.ts";
import { readJson } from "../../http/request.ts";
import { sendSuccess } from "../../http/response.ts";
import { createPlan, listPlans } from "./plan.model.ts";
import { createPlanSchema } from "./plan.schema.ts";

export async function handlePlans(db: Database, request: IncomingMessage, response: ServerResponse) {
  if (request.method === "POST") {
    const input = createPlanSchema.parse(await readJson(request));
    sendSuccess(response, 201, await createPlan(db, input));
    return;
  }

  sendSuccess(response, 200, await listPlans(db));
}
