import { createServer } from "node:http";
import { ZodError } from "zod";

import type { Database } from "./db/client.ts";
import { HttpError } from "./http/error.ts";
import { verifyPlatformAccess } from "./http/platform-auth.ts";
import { sendError } from "./http/response.ts";
import { matchRoute } from "./http/route.ts";
import { readRequestUrl, validationDetails } from "./http/validation.ts";
import { platformBootstrapRoutes } from "./modules/bootstrap/bootstrap.routes.ts";
import { healthRoutes } from "./modules/health/health.routes.ts";
import { hospitalRoutes } from "./modules/hospitals/hospital.routes.ts";
import { platformAuthRoutes } from "./modules/platform-auth/platform-auth.routes.ts";
import { planRoutes } from "./modules/plans/plan.routes.ts";
import { profileRoutes } from "./modules/platform-profile/profile.routes.ts";

export function createApp({ checkConnection, db, platformToken }: {
  checkConnection?: () => Promise<void>;
  db?: Database;
  platformToken?: string;
} = {}) {
  const routes = [
    ...healthRoutes(checkConnection),
    ...(db ? [...platformAuthRoutes(db), ...hospitalRoutes(db), ...planRoutes(db), ...profileRoutes(db), ...platformBootstrapRoutes(db)] : []),
  ];

  return createServer(async (request, response) => {
    try {
      const url = readRequestUrl(request.url);
      if (url.pathname.startsWith("/api/v1/super-admin/")) {
        if (!db) throw new HttpError(503, "DATABASE_UNAVAILABLE", "The platform database is not configured.");
        await verifyPlatformAccess(request, url.pathname, db, platformToken);
      }

      const matched = matchRoute(routes, url.pathname);
      if (!matched) throw new HttpError(404, "NOT_FOUND", "Route not found.");

      const { route, params } = matched;
      if (!request.method || !route.methods.includes(request.method)) {
        response.setHeader("allow", route.methods.join(", "));
        throw new HttpError(405, "METHOD_NOT_ALLOWED", "Method not allowed.");
      }
      await route.handle(request, response, url, params);
    } catch (error) {
      if (response.headersSent || response.destroyed) {
        response.destroy();
        return;
      }
      if (error instanceof HttpError) {
        sendError(response, error.status, { code: error.code, message: error.message });
        return;
      }
      if (error instanceof ZodError) {
        sendError(response, 400, { code: "VALIDATION_ERROR", message: "Invalid request.", details: validationDetails(error) });
        return;
      }
      console.error("Medlify API request failed", error instanceof Error ? error.name : "Unknown error");
      sendError(response, 500, { code: "INTERNAL_ERROR", message: "An unexpected error occurred." });
    }
  });
}
