"use server";

import { getSuperAdminSession } from "@/features/auth/session";
import { ApiRequestError } from "@/lib/api";
import type { Hospital } from "./model";
import { listHospitals, validSlug, writeHospital } from "./registry";

export async function managedHospitals(): Promise<{ hospitals: Hospital[] } | { error: string }> {
  if (!await getSuperAdminSession()) return { error: "Sign in as Super Admin to view hospitals." };
  try {
    return { hospitals: await listHospitals() };
  } catch {
    return { error: "The hospital directory could not be loaded. Try again." };
  }
}

export async function saveManagedHospital(hospital: Hospital, create: boolean): Promise<{ hospital: Hospital } | { error: string }> {
  const session = await getSuperAdminSession();
  if (!session) return { error: "Sign in as Super Admin to save the workspace." };
  if (typeof create !== "boolean" || typeof hospital?.id !== "string" || !validSlug(hospital.id)) {
    return { error: "Enter a valid workspace slug." };
  }
  try {
    return { hospital: await writeHospital(hospital, create, session.token) };
  } catch (error) {
    return { error: error instanceof ApiRequestError && error.status && error.status < 500
      ? error.message : "The workspace could not be saved. Try again." };
  }
}
