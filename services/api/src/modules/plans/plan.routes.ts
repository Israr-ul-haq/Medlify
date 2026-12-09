import type { Database } from "../../db/client.ts";
import type { ApiRoute } from "../../http/route.ts";
import { handlePlans } from "./plan.controller.ts";

export function planRoutes(db: Database): ApiRoute[] {
  return [{
    path: "/api/v1/super-admin/plans",
    methods: ["GET", "HEAD", "POST"],
    handle: (request, response) => handlePlans(db, request, response),
  }];
}
