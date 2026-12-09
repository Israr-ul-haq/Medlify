import { z } from "zod";

const billingCurrencies = [
  "USD", "EUR", "PKR", "GBP", "CAD", "AUD", "AED", "SAR", "INR", "CHF", "JPY", "KRW",
  "SGD", "NZD", "SEK", "NOK", "DKK", "PLN", "MXN", "BRL", "ZAR",
] as const;
const maxUnits = 10_000;
const maxAmount = 99_999_999;

function resourceLimit(minimum = 0) {
  const included = z.number().int().min(minimum).max(maxUnits);
  return z.discriminatedUnion("mode", [
    z.strictObject({ mode: z.literal("unlimited") }),
    z.strictObject({ mode: z.literal("fixed"), included, extraAmount: z.literal(0) }),
    z.strictObject({ mode: z.literal("add-on"), included, extraAmount: z.number().int().min(1).max(maxAmount) }),
  ]);
}

const planLimits = z.strictObject({
  doctors: resourceLimit(),
  pharmacy: resourceLimit(),
  coordinators: resourceLimit(),
  admins: resourceLimit(1),
  patients: resourceLimit(),
});

export const createPlanSchema = z.strictObject({
  name: z.string().trim().min(1).max(80),
  description: z.string().trim().max(500),
  currency: z.enum(billingCurrencies),
  interval: z.enum(["month", "year"]),
  baseAmount: z.number().int().min(1).max(maxAmount),
  limits: planLimits,
});

export const legacyPlanSchema = createPlanSchema.extend({
  id: z.string().trim().min(1).max(128),
  limits: planLimits.optional(),
  includedDoctors: z.number().int().min(0).max(maxUnits),
  extraDoctorAmount: z.number().int().min(0).max(maxAmount),
});

export type CreatePlan = z.output<typeof createPlanSchema>;
