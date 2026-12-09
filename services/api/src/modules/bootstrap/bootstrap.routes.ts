import { eq } from "drizzle-orm";
import { z } from "zod";

import type { Database } from "../../db/client.ts";
import { organizations, platformBootstrap, platformPlans } from "../../db/schema.ts";
import { readJson } from "../../http/request.ts";
import { sendSuccess } from "../../http/response.ts";
import type { ApiRoute } from "../../http/route.ts";
import { hospitalSchema } from "../hospitals/hospital.schema.ts";
import { legacyPlanSchema } from "../plans/plan.schema.ts";

const importId = "legacy-web-storage-v1";
const importRequest = z.discriminatedUnion("kind", [
  z.strictObject({ kind: z.literal("hospital"), data: hospitalSchema }),
  z.strictObject({ kind: z.literal("plan"), data: legacyPlanSchema }),
  z.strictObject({ kind: z.literal("complete") }),
]);

async function isInitialized(db: Database) {
  const [marker] = await db.select().from(platformBootstrap).where(eq(platformBootstrap.id, importId));
  return Boolean(marker);
}

export function platformBootstrapRoutes(db: Database): ApiRoute[] {
  const path = "/api/v1/super-admin/bootstrap";
  return [{
    path,
    methods: ["GET", "POST"],
    async handle(request, response) {
      if (request.method === "GET") {
        sendSuccess(response, 200, { initialized: await isInitialized(db) });
        return;
      }

      const item = importRequest.parse(await readJson(request));
      if (!(await isInitialized(db))) {
        if (item.kind === "hospital") {
          await db.insert(organizations).values({
            slug: item.data.id, name: item.data.name, platformProfile: item.data,
          }).onConflictDoNothing({ target: organizations.slug });
        } else if (item.kind === "plan") {
          await db.insert(platformPlans).values({
            id: item.data.id, payload: item.data,
          }).onConflictDoNothing({ target: platformPlans.id });
        } else {
          await db.insert(platformBootstrap).values({ id: importId }).onConflictDoNothing();
        }
      }

      sendSuccess(response, 200, { imported: true });
    },
  }];
}
