import { randomUUID } from "node:crypto";

import type { Database } from "../../db/client.ts";
import { platformPlans } from "../../db/schema.ts";
import { legacyPlanSchema, type CreatePlan } from "./plan.schema.ts";

export async function listPlans(db: Database) {
  const rows = await db.select({ payload: platformPlans.payload }).from(platformPlans)
    .orderBy(platformPlans.createdAt, platformPlans.id);
  return rows.map(({ payload }) => {
    const result = legacyPlanSchema.safeParse(payload);
    if (!result.success) throw new Error("Invalid plan in storage.");
    return result.data;
  });
}

export async function createPlan(db: Database, input: CreatePlan) {
  const doctorLimit = input.limits.doctors;
  const plan = {
    ...input,
    id: randomUUID(),
    includedDoctors: doctorLimit.mode === "unlimited" ? 0 : doctorLimit.included,
    extraDoctorAmount: doctorLimit.mode === "add-on" ? doctorLimit.extraAmount : 0,
  };

  await db.insert(platformPlans).values({ id: plan.id, payload: plan });
  return plan;
}
