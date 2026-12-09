import type { ApiRoute } from "../../http/route.ts";
import { getHealth, getReadiness } from "./health.controller.ts";

export function healthRoutes(checkConnection?: () => Promise<void>): ApiRoute[] {
  return [
    {
      path: "/api/v1/health",
      methods: ["GET", "HEAD"],
      handle: (_request, response) => getHealth(response),
    },
    {
      path: "/api/v1/health/ready",
      methods: ["GET", "HEAD"],
      handle: (_request, response) => getReadiness(response, checkConnection),
    },
  ];
}
