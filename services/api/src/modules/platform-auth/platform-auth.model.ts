import { createHash, randomBytes } from "node:crypto";
import type { IncomingMessage } from "node:http";
import { and, eq, gt, lte } from "drizzle-orm";

import type { Database } from "../../db/client.ts";
import { platformSessions, platformUsers } from "../../db/schema.ts";
import { hashPassword, verifyPassword } from "./password.ts";

const expiresIn = 8 * 60 * 60;
const sessionTokenPattern = /^msa_[a-f0-9]{64}$/;
const publicUserFields = { id: platformUsers.id, email: platformUsers.email };

function platformUser(row: { id: string; email: string }) {
  return { ...row, role: "Super Admin" as const };
}

function tokenHash(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

function activeSession(token: string) {
  return and(eq(platformSessions.tokenHash, tokenHash(token)), gt(platformSessions.expiresAt, new Date()));
}

export function readBearerToken(request: IncomingMessage) {
  return request.headers.authorization?.match(/^Bearer ([^\s]+)$/i)?.[1];
}

export async function loginPlatformUser(db: Database, email: string, password: string) {
  const [candidate] = await db.select().from(platformUsers).where(eq(platformUsers.email, email));
  const valid = await verifyPassword(password, candidate?.passwordHash);
  if (!candidate || !valid) return undefined;

  const token = "msa_" + randomBytes(32).toString("hex");
  const now = new Date();
  const expiresAt = new Date(now.getTime() + expiresIn * 1_000);
  await db.transaction(async (tx) => {
    await tx.delete(platformSessions).where(and(
      eq(platformSessions.userId, candidate.id),
      lte(platformSessions.expiresAt, now),
    ));
    await tx.insert(platformSessions).values({ tokenHash: tokenHash(token), userId: candidate.id, expiresAt });
  });

  return {
    accessToken: token,
    tokenType: "Bearer" as const,
    expiresIn,
    user: platformUser({ id: candidate.id, email: candidate.email }),
  };
}

export async function authenticateSession(db: Database, token: string) {
  if (!sessionTokenPattern.test(token)) return undefined;
  const [user] = await db.select(publicUserFields)
    .from(platformSessions)
    .innerJoin(platformUsers, eq(platformUsers.id, platformSessions.userId))
    .where(activeSession(token));
  return user ? platformUser(user) : undefined;
}

export async function revokeSession(db: Database, token: string): Promise<boolean> {
  if (!sessionTokenPattern.test(token)) return false;
  const [session] = await db.delete(platformSessions)
    .where(activeSession(token))
    .returning({ userId: platformSessions.userId });
  return Boolean(session);
}

export async function provisionPlatformUser(db: Database, email: string, password: string) {
  const passwordHash = await hashPassword(password);
  const [created] = await db.insert(platformUsers)
    .values({ email, passwordHash })
    .onConflictDoNothing({ target: platformUsers.email })
    .returning({ id: platformUsers.id });
  if (created) return "created";

  const [existing] = await db.select({ passwordHash: platformUsers.passwordHash })
    .from(platformUsers)
    .where(eq(platformUsers.email, email));
  if (existing && await verifyPassword(password, existing.passwordHash)) return "exists";
  return "conflict";
}
