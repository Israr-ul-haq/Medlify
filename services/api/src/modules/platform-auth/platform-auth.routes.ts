import type { IncomingMessage, ServerResponse } from "node:http";
import { z } from "zod";

import type { Database } from "../../db/client.ts";
import { HttpError } from "../../http/error.ts";
import { readJson } from "../../http/request.ts";
import { sendSuccess } from "../../http/response.ts";
import type { ApiRoute } from "../../http/route.ts";
import { authenticateSession, loginPlatformUser, readBearerToken, revokeSession } from "./platform-auth.model.ts";

const loginSchema = z.strictObject({
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z.string().min(1).max(1024),
});

const windowMs = 60_000;
const peerLimit = 12;
const totalLimit = 120;

export function platformAuthRoutes(db: Database): ApiRoute[] {
  const attemptsByPeer = new Map<string, number>();
  let totalAttempts = 0;
  let resetAt = 0;

  // Use the socket peer so a client cannot evade the limit via forwarding headers.
  function limitLoginAttempts(request: IncomingMessage, response: ServerResponse) {
    const now = Date.now();
    if (now >= resetAt) {
      attemptsByPeer.clear();
      totalAttempts = 0;
      resetAt = now + windowMs;
    }
    const peer = request.socket.remoteAddress ?? "unknown";
    const attempts = attemptsByPeer.get(peer) ?? 0;
    if (attempts >= peerLimit || totalAttempts >= totalLimit) {
      response.setHeader("retry-after", Math.ceil((resetAt - now) / 1000));
      throw new HttpError(429, "LOGIN_RATE_LIMITED", "Too many login attempts. Try again later.");
    }
    attemptsByPeer.set(peer, attempts + 1);
    totalAttempts++;
  }

  return [
    {
      path: "/api/v1/super-admin/login",
      methods: ["POST"],
      async handle(request, response) {
        limitLoginAttempts(request, response);
        const { email, password } = loginSchema.parse(await readJson(request));
        const session = await loginPlatformUser(db, email, password);
        if (!session) throw new HttpError(401, "INVALID_CREDENTIALS", "Invalid email or password.");
        sendSuccess(response, 200, session);
      },
    },
    {
      path: "/api/v1/super-admin/session",
      methods: ["GET", "HEAD", "DELETE"],
      async handle(request, response) {
        const token = readBearerToken(request);
        const invalidSession = () => new HttpError(401, "UNAUTHORIZED", "A valid Super Admin session is required.");
        if (!token) throw invalidSession();
        if (request.method === "DELETE") {
          if (!(await revokeSession(db, token))) throw invalidSession();
          sendSuccess(response, 200, null);
          return;
        }
        const user = await authenticateSession(db, token);
        if (!user) throw invalidSession();
        sendSuccess(response, 200, user);
      },
    },
  ];
}
