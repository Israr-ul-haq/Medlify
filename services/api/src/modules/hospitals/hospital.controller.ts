import type { IncomingMessage, ServerResponse } from "node:http";

import type { Database } from "../../db/client.ts";
import { HttpError } from "../../http/error.ts";
import { readJson } from "../../http/request.ts";
import { sendSuccess } from "../../http/response.ts";
import { billingPlansExist, createHospital, findHospital, listHospitals, updateHospital } from "./hospital.model.ts";
import { createHospitalSchema, hospitalSchema, hospitalSlugSchema } from "./hospital.schema.ts";

export const hospitalsPath = "/api/v1/super-admin/hospitals";

function hospitalNotFound() {
  return new HttpError(404, "HOSPITAL_NOT_FOUND", "Hospital workspace not found.");
}

async function validateBillingPlans(db: Database, ids: string[]) {
  if (!await billingPlansExist(db, ids)) {
    throw new HttpError(400, "INVALID_BILLING_PLAN", "Choose valid subscription plans for this hospital.");
  }
}

export async function listHospitalDirectory(db: Database, response: ServerResponse) {
  sendSuccess(response, 200, await listHospitals(db));
}

export async function getHospitalWorkspace(db: Database, response: ServerResponse, pathSlug: string | undefined) {
  const slug = hospitalSlugSchema.parse(pathSlug);
  const hospital = await findHospital(db, slug);
  if (!hospital) throw hospitalNotFound();
  sendSuccess(response, 200, hospital);
}

export async function createHospitalWorkspace(db: Database, request: IncomingMessage, response: ServerResponse) {
  const hospital = createHospitalSchema.parse(await readJson(request));
  if (!hospital.billingPlanIds?.length) {
    throw new HttpError(400, "BILLING_PLAN_REQUIRED", "Assign at least one subscription plan before creating the hospital.");
  }

  await validateBillingPlans(db, hospital.billingPlanIds);
  const saved = await createHospital(db, hospital);
  if (!saved) throw new HttpError(409, "HOSPITAL_SLUG_TAKEN", "That workspace slug is already in use.");
  response.setHeader("location", `${hospitalsPath}/${saved.id}`);
  sendSuccess(response, 201, saved);
}

export async function updateHospitalWorkspace(db: Database, request: IncomingMessage, response: ServerResponse, pathSlug: string | undefined) {
  const slug = hospitalSlugSchema.parse(pathSlug);
  const hospital = hospitalSchema.parse(await readJson(request));
  if (hospital.id !== slug) {
    throw new HttpError(400, "HOSPITAL_SLUG_MISMATCH", "The workspace slug must match the request URL.");
  }

  await validateBillingPlans(db, hospital.billingPlanIds ?? []);
  const saved = await updateHospital(db, hospital);
  if (!saved) throw hospitalNotFound();
  sendSuccess(response, 200, saved);
}
