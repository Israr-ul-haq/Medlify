import { eq } from "drizzle-orm";

import type { Database } from "../../db/client.ts";
import { platformProfiles } from "../../db/schema.ts";
import type { PlatformProfile } from "./profile.schema.ts";

const profileId = "super-admin";

const defaultProfile: PlatformProfile = {
  name: "Medlify Administrator",
  email: "admin@medlify.example",
  timezone: "Asia/Karachi",
};

export async function getProfile(db: Database): Promise<PlatformProfile> {
  const [profile] = await db.select({
    name: platformProfiles.name,
    email: platformProfiles.email,
    timezone: platformProfiles.timezone,
  }).from(platformProfiles).where(eq(platformProfiles.id, profileId));

  return profile ?? defaultProfile;
}

export async function saveProfile(db: Database, profile: PlatformProfile): Promise<PlatformProfile> {
  await db.insert(platformProfiles).values({ id: profileId, ...profile })
    .onConflictDoUpdate({ target: platformProfiles.id, set: profile });
  return profile;
}
