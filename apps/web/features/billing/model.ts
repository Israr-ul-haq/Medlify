import type { PortalRole } from "@/features/hospitals/model";

export const billingCurrencies = ["USD", "EUR", "PKR", "GBP", "CAD", "AUD", "AED", "SAR", "INR", "CHF", "JPY", "KRW", "SGD", "NZD", "SEK", "NOK", "DKK", "PLN", "MXN", "BRL", "ZAR"] as const;
export type BillingCurrency = (typeof billingCurrencies)[number];
export type BillingInterval = "month" | "year";

export const planResources = [
  { id: "doctors", label: "Doctors", unit: "doctor seat", minimum: 0 },
  { id: "pharmacy", label: "Pharmacy staff", unit: "pharmacy seat", minimum: 0 },
  { id: "coordinators", label: "Care coordinators", unit: "coordinator seat", minimum: 0 },
  { id: "admins", label: "Hospital admins", unit: "admin seat", minimum: 1 },
  { id: "patients", label: "Patient enrollments", unit: "patient enrollment", minimum: 0 },
] as const;

export type Resource = (typeof planResources)[number]["id"];
export const resourceForRole: Record<PortalRole, Resource> = {
  Doctor: "doctors", Pharmacist: "pharmacy", "Care Coordinator": "coordinators",
  "Hospital Admin": "admins", Patient: "patients",
};

export type Limit = { mode: "fixed" | "add-on"; included: number; extraAmount: number } | { mode: "unlimited" };
export type PlanLimits = Record<Resource, Limit>;
export type Capacity = Record<Resource, number | null>;
type AddOn = { resource: Resource; units: number; amount: number };

export type BillingPlan = {
  id: string;
  name: string;
  description: string;
  currency: BillingCurrency;
  interval: BillingInterval;
  baseAmount: number;
  includedDoctors: number;
  extraDoctorAmount: number;
  limits?: PlanLimits;
};

export type Quote = { plan: BillingPlan; doctors: number; extras: number; total: number; capacity?: Capacity; addOns?: AddOn[] };

export const maxUnits = 10_000;
export const maxAmount = 99_999_999;

export function planLimit(plan: BillingPlan, resource: Resource): Limit {
  return plan.limits?.[resource] ?? (resource === "doctors"
    ? { mode: "add-on", included: plan.includedDoctors, extraAmount: plan.extraDoctorAmount }
    : { mode: "unlimited" });
}

export function quoteCapacity(quote: Quote): Capacity {
  return quote.capacity ?? { doctors: quote.doctors, pharmacy: null, coordinators: null, admins: null, patients: null };
}

export function quoteAddOns(quote: Quote): AddOn[] {
  return quote.addOns ?? (quote.extras > 0
    ? [{ resource: "doctors", units: quote.extras, amount: quote.plan.extraDoctorAmount }]
    : []);
}

export function limitDescription(plan: BillingPlan, resource: Resource) {
  const limit = planLimit(plan, resource);
  if (limit.mode === "unlimited") return "Unlimited";
  if (limit.mode === "fixed") return `${limit.included} max`;
  return `${limit.included} included · ${money(limit.extraAmount, plan.currency)} per extra`;
}

export function currencyUnits(currency: BillingCurrency) {
  return currency === "JPY" || currency === "KRW" ? 1 : 100;
}

export function parseAmount(input: string, currency: BillingCurrency) {
  const value = input.trim();
  const pattern = currencyUnits(currency) === 1 ? /^\d{1,8}$/ : /^\d{1,8}(?:\.\d{1,2})?$/;
  if (!pattern.test(value)) return undefined;
  return Math.round(Number(value) * currencyUnits(currency));
}

export function money(amount: number, currency: BillingCurrency) {
  return new Intl.NumberFormat("en", { style: "currency", currency, currencyDisplay: "code" }).format(amount / currencyUnits(currency));
}

export function quotePlan(plan: BillingPlan, requested: Partial<Record<Resource, number>> | number): Quote | undefined {
  const quantities = typeof requested === "number" ? { doctors: requested } : requested;
  const capacity: Capacity = { doctors: null, pharmacy: null, coordinators: null, admins: null, patients: null };
  const addOns: AddOn[] = [];
  let total = plan.baseAmount;
  for (const { id } of planResources) {
    const limit = planLimit(plan, id);
    if (limit.mode === "unlimited") continue;
    const units = quantities[id] ?? limit.included;
    if (!Number.isInteger(units) || units < 0 || units > maxUnits) return undefined;
    if (limit.mode === "fixed" && units > limit.included) return undefined;
    capacity[id] = Math.max(units, limit.included);
    const extras = Math.max(0, units - limit.included);
    if (extras) {
      total += extras * limit.extraAmount;
      addOns.push({ resource: id, units: extras, amount: limit.extraAmount });
    }
  }
  if (total <= 0 || total > maxAmount) return undefined;
  return { plan, capacity, addOns, doctors: capacity.doctors ?? 0, extras: addOns.find((item) => item.resource === "doctors")?.units ?? 0, total };
}

export function nextBillingDate(now: number, interval: BillingInterval) {
  const date = new Date(now);
  const day = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + (interval === "year" ? 12 : 1));
  const lastDay = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(day, lastDay));
  return date.getTime();
}
