import { and, asc, eq, inArray, isNotNull } from "drizzle-orm";

import type { Database } from "../../db/client.ts";
import { organizations, platformPlans } from "../../db/schema.ts";
import type { Hospital } from "./hospital.schema.ts";

const profile = { hospital: organizations.platformProfile };

function withHospitalSlug(slug: string) {
  return and(eq(organizations.slug, slug), isNotNull(organizations.platformProfile));
}

export async function listHospitals(db: Database): Promise<Hospital[]> {
  const rows = await db.select(profile).from(organizations)
    .where(isNotNull(organizations.platformProfile))
    .orderBy(asc(organizations.createdAt), asc(organizations.slug));
  return rows.flatMap(({ hospital }) => hospital ? [hospital] : []);
}

export async function findHospital(db: Database, slug: string): Promise<Hospital | undefined> {
  const [row] = await db.select(profile).from(organizations).where(withHospitalSlug(slug));
  return row?.hospital ?? undefined;
}

export async function createHospital(db: Database, hospital: Hospital): Promise<Hospital | undefined> {
  const [row] = await db.insert(organizations)
    .values({ slug: hospital.id, name: hospital.name, platformProfile: hospital })
    .onConflictDoNothing({ target: organizations.slug })
    .returning(profile);
  return row?.hospital ?? undefined;
}

export async function updateHospital(db: Database, hospital: Hospital): Promise<Hospital | undefined> {
  const [row] = await db.update(organizations)
    .set({ name: hospital.name, platformProfile: hospital })
    .where(withHospitalSlug(hospital.id))
    .returning(profile);
  return row?.hospital ?? undefined;
}

export async function billingPlansExist(db: Database, ids: string[]): Promise<boolean> {
  if (ids.length === 0) return true;
  const uniqueIds = [...new Set(ids)];
  const rows = await db.select({ id: platformPlans.id }).from(platformPlans).where(inArray(platformPlans.id, uniqueIds));
  return rows.length === uniqueIds.length;
}
