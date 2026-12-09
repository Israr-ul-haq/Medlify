import { readFile } from "node:fs/promises";
import { join } from "node:path";

import { ApiRequestError } from "@/lib/api";
import { adminPlatformApi, ensurePlatformInitialized, platformApi } from "@/lib/platform-api";
import { initialHospitals, type Hospital } from "./model";

const location = process.env.MEDLIFY_HOSPITAL_REGISTRY ?? join(process.cwd(), ".medlify", "hospitals.json");
export const validSlug = (slug: string) => slug.length <= 63 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);

export async function readLegacyHospitals(): Promise<Hospital[]> {
  try {
    return JSON.parse(await readFile(location, "utf8")) as Hospital[];
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return initialHospitals;
    throw error;
  }
}

export async function listHospitals(): Promise<Hospital[]> {
  await ensurePlatformInitialized();
  return platformApi.get<Hospital[]>("/super-admin/hospitals");
}

export async function findHospital(slug: string) {
  if (!validSlug(slug)) return undefined;
  await ensurePlatformInitialized();
  try {
    return await platformApi.get<Hospital>(`/super-admin/hospitals/${encodeURIComponent(slug)}`);
  } catch (error) {
    if (error instanceof ApiRequestError && error.status === 404) return undefined;
    throw error;
  }
}

export async function writeHospital(hospital: Hospital, create: boolean, token: string): Promise<Hospital> {
  await ensurePlatformInitialized();
  const api = adminPlatformApi(token);
  return create
    ? api.post<Hospital>("/super-admin/hospitals", hospital)
    : api.put<Hospital>(`/super-admin/hospitals/${encodeURIComponent(hospital.id)}`, hospital);
}
