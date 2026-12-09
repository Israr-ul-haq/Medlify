import { timingSafeEqual } from "node:crypto";
import type { IncomingMessage } from "node:http";

import type { Database } from "../db/client.ts";
import { authenticateSession, readBearerToken } from "../modules/platform-auth/platform-auth.model.ts";
import { HttpError } from "./error.ts";

const prefix = "/api/v1/super-admin";

function isServiceToken(presented: string, configured: string | undefined) {
  if (!configured || configured.length < 32) return false;
  const candidate = Buffer.from(presented);
  const expected = Buffer.from(configured);
  return candidate.length === expected.length && timingSafeEqual(candidate, expected);
}

export async function verifyPlatformAccess(request: IncomingMessage, pathname: string, db: Database, serviceToken?: string) {
  // Login and session management authenticate their own credentials in their handlers.
  if (pathname === `${prefix}/login` || pathname === `${prefix}/session`) return;

  const token = readBearerToken(request);
  if (!token) throw new HttpError(401, "UNAUTHORIZED", "Sign in to use the Super Admin API.");

  const bootstrap = pathname === `${prefix}/bootstrap`;
  if (isServiceToken(token, serviceToken)) {
    const catalogRead = (request.method === "GET" || request.method === "HEAD") && (
      pathname === `${prefix}/plans` ||
      pathname === `${prefix}/hospitals` ||
      /^\/api\/v1\/super-admin\/hospitals\/[^/]+$/.test(pathname)
    );
    if (bootstrap || catalogRead) return;
    throw new HttpError(403, "USER_SESSION_REQUIRED", "A Super Admin user session is required for this request.");
  }

  if (!(await authenticateSession(db, token))) {
    throw new HttpError(401, "UNAUTHORIZED", "The session is missing, invalid, or expired.");
  }
  if (bootstrap) throw new HttpError(403, "FORBIDDEN", "This endpoint is reserved for server initialization.");
}
