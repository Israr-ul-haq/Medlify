"use server";

import { getSuperAdminSession } from "@/features/auth/session";
import { ApiRequestError } from "@/lib/api";
import { adminPlatformApi, ensurePlatformInitialized } from "@/lib/platform-api";
import type { AccountProfile } from "./queries";

export async function managedProfile(): Promise<{ profile: AccountProfile } | { error: string }> {
  const session = await getSuperAdminSession();
  if (!session) return { error: "Sign in as Super Admin to view this profile." };
  try {
    await ensurePlatformInitialized();
    return { profile: await adminPlatformApi(session.token).get<AccountProfile>("/super-admin/profile") };
  } catch {
    return { error: "The Super Admin profile could not be loaded." };
  }
}

export async function saveManagedProfile(profile: AccountProfile): Promise<{ profile: AccountProfile } | { error: string }> {
  const session = await getSuperAdminSession();
  if (!session) return { error: "Sign in as Super Admin to save this profile." };
  try {
    await ensurePlatformInitialized();
    return { profile: await adminPlatformApi(session.token).put<AccountProfile>("/super-admin/profile", profile) };
  } catch (error) {
    return { error: error instanceof ApiRequestError && error.status && error.status < 500
      ? error.message : "The Super Admin profile could not be saved. Try again." };
  }
}
