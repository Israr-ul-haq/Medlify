import { randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

import { findHospital } from "@/features/hospitals/registry";
import { ensurePlatformInitialized, platformApi } from "@/lib/platform-api";
import { quoteCapacity, type BillingPlan, type Quote } from "./model";

export type BillingRecord = {
  hospitalId: string;
  id: string;
  quote: Quote;
  method: "cash" | "stripe";
  state: "pending" | "paid" | "past_due" | "stopped" | "review";
  createdAt: number;
  paidThrough?: number;
  stripeSession?: string;
  stripeSubscription?: string;
  checkoutUrl?: string;
  checkoutExpiresAt?: number;
  lastInvoice?: string;
  lastSubscriptionEvent?: number;
  note?: string;
};

type BillingData = { plans: BillingPlan[]; records: BillingRecord[]; events: string[] };
const file = process.env.MEDLIFY_BILLING_STORE ?? join(process.cwd(), ".medlify", "billing.json");
let pending = Promise.resolve();

export async function readLegacyBilling(): Promise<BillingData> {
  try {
    return JSON.parse(await readFile(file, "utf8")) as BillingData;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return { plans: [], records: [], events: [] };
    throw error;
  }
}

export async function listBillingPlans(): Promise<BillingPlan[]> {
  await ensurePlatformInitialized();
  return platformApi.get<BillingPlan[]>("/super-admin/plans");
}

export async function readBilling(): Promise<BillingData> {
  const [billing, plans] = await Promise.all([readLegacyBilling(), listBillingPlans()]);
  return { ...billing, plans };
}

export function changeBilling<T>(change: (data: Omit<BillingData, "plans">) => Promise<T> | T) {
  const job = pending.then(async () => {
    const data = await readLegacyBilling();
    const result = await change(data);
    await mkdir(dirname(file), { recursive: true });
    const staging = `${file}.${randomUUID()}.tmp`;
    try {
      await writeFile(staging, JSON.stringify(data), { mode: 0o600 });
      await rename(staging, file);
    } finally {
      await rm(staging, { force: true });
    }
    return result;
  });
  pending = job.then(() => {}, () => {});
  return job;
}

export function currentBilling(data: Pick<BillingData, "records">, hospitalId: string) {
  return data.records.findLast((record) => record.hospitalId === hospitalId);
}

export function hasPaidAccess(record?: BillingRecord, now = Date.now()) {
  return Boolean(record && (record.state === "paid" || record.state === "past_due") && (record.paidThrough ?? 0) > now);
}

export function mayStartCheckout(record?: BillingRecord, now = Date.now()) {
  if (!record || record.state === "stopped") return true;
  if (record.state === "review" || hasPaidAccess(record, now)) return false;
  if (record.method === "cash") return true;
  return record.state === "pending" && !record.stripeSubscription;
}

export async function hospitalBillingAccess(hospitalId: string) {
  const hospital = await findHospital(hospitalId);
  if (!hospital?.billingPlanIds?.length) return { allowed: true };
  const record = currentBilling(await readLegacyBilling(), hospitalId);
  return { allowed: hasPaidAccess(record), capacity: record ? quoteCapacity(record.quote) : undefined };
}

export function billingPath(hospitalId: string) {
  return `/billing?hospital=${encodeURIComponent(hospitalId)}`;
}
