import type { Database } from "../../db/client.ts";
import type { ApiRoute } from "../../http/route.ts";
import { handleProfile } from "./profile.controller.ts";

export function profileRoutes(db: Database): ApiRoute[] {
  return [{
    path: "/api/v1/super-admin/profile",
    methods: ["GET", "HEAD", "PUT"],
    handle: (request, response) => handleProfile(db, request, response),
  }];
}
