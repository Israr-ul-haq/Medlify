"use server";

import { randomUUID } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { configuredDomains, customDomainHospital } from "@/features/auth/domains";
import { registrationToken } from "@/features/auth/registration-session";
import { getDemoAccount, getSuperAdminSession } from "@/features/auth/session";
import { readRegistration } from "@/features/auth/verification";
import { findHospital } from "@/features/hospitals/registry";
import { ApiRequestError } from "@/lib/api";
import { adminPlatformApi, ensurePlatformInitialized } from "@/lib/platform-api";
import { billingCurrencies, maxAmount, maxUnits, nextBillingDate, parseAmount, planResources, quoteCapacity, quotePlan, type BillingInterval, type BillingPlan, type PlanLimits, type Resource } from "./model";
import { billingPath, changeBilling, currentBilling, listBillingPlans, mayStartCheckout, type BillingRecord } from "./store";
import { checkoutIdentifier, checkoutParams, stripeClient } from "./stripe";

const field = (data: FormData, name: string) => {
  const value = data.get(name);
  return typeof value === "string" ? value.trim() : "";
};

export async function createBillingPlan(data: FormData) {
  const session = await getSuperAdminSession();
  if (!session) redirect("/login");
  const name = field(data, "name");
  const description = field(data, "description");
  const currency = billingCurrencies.find((item) => item === field(data, "currency"));
  const interval: BillingInterval = field(data, "interval") === "year" ? "year" : "month";
  const baseAmount = currency ? parseAmount(field(data, "baseAmount"), currency) : undefined;
  if (!name || name.length > 80 || description.length > 500 || !currency || !baseAmount || baseAmount > maxAmount) {
    redirect("/plans/new?status=invalid");
  }

  const limits: PlanLimits = { doctors: { mode: "unlimited" }, pharmacy: { mode: "unlimited" }, coordinators: { mode: "unlimited" }, admins: { mode: "unlimited" }, patients: { mode: "unlimited" } };
  for (const { id, minimum } of planResources) {
    const mode = field(data, `${id}Mode`);
    if (mode === "unlimited") continue;
    const count = field(data, `${id}Included`);
    const included = Number(count);
    const extraAmount = mode === "add-on" ? parseAmount(field(data, `${id}Extra`), currency) : 0;
    if ((mode !== "fixed" && mode !== "add-on") || !/^\d+$/.test(count) || included < minimum ||
        included > maxUnits || extraAmount === undefined || extraAmount > maxAmount || (mode === "add-on" && extraAmount === 0)) {
      redirect("/plans/new?status=invalid");
    }
    limits[id] = { mode, included, extraAmount };
  }
  try {
    await ensurePlatformInitialized();
    await adminPlatformApi(session.token).post<BillingPlan>("/super-admin/plans", { name, description, currency, interval, baseAmount, limits });
  } catch (error) {
    const status = error instanceof ApiRequestError && error.status === 400 ? "invalid" : "unavailable";
    redirect(`/plans/new?status=${status}`);
  }
  revalidatePath("/");
  redirect("/plans?status=created");
}

function pickQuote(hospital: NonNullable<Awaited<ReturnType<typeof findHospital>>>, plans: BillingPlan[], data: FormData) {
  const id = field(data, "plan");
  const plan = hospital.billingPlanIds?.includes(id) ? plans.find((item) => item.id === id) : undefined;
  if (!plan) return undefined;
  const counts: Partial<Record<Resource, number>> = {};
  for (const { id: resource } of planResources) {
    const value = field(data, resource);
    if (!value) continue;
    if (!/^\d+$/.test(value)) return undefined;
    counts[resource] = Number(value);
  }
  return quotePlan(plan, counts);
}

async function verifiedPayer(id: string) {
  const [account, token] = await Promise.all([getDemoAccount(), registrationToken()]);
  if (account?.role === "Super Admin") return { admin: true as const };
  const registration = token ? await readRegistration(token, id) : undefined;
  return registration?.verified && registration.hospitalId === id ? { admin: false as const, email: registration.email } : undefined;
}

async function checkoutOrigin(hospitalId: string) {
  const host = (await headers()).get("host")?.toLowerCase().replace(/:\d+$/, "");
  if (host && Object.entries(configuredDomains()).some(([domain, id]) => domain.toLowerCase() === host && id === hospitalId)) return `https://${host}`;
  const url = new URL(process.env.STRIPE_APP_URL || "http://localhost:3000");
  if (url.protocol !== "https:" && !(url.protocol === "http:" && ["localhost", "127.0.0.1"].includes(url.hostname))) throw new Error("Invalid billing return origin");
  return url.origin;
}

export async function startStripeCheckout(hospitalId: string, data: FormData) {
  const domain = await customDomainHospital();
  if (domain && domain !== hospitalId) redirect("/login");
  const hospital = await findHospital(hospitalId);
  if (!hospital?.billingPlanIds?.length) redirect("/login");
  const path = billingPath(hospitalId);
  const payer = await verifiedPayer(hospitalId);
  if (!payer) redirect(`${path}&status=verify`);
  const stripe = stripeClient();
  if (!stripe) redirect(`${path}&status=unavailable`);
  const quote = pickQuote(hospital, await listBillingPlans(), data);
  if (!quote) redirect(`${path}&status=invalid`);

  const result = await changeBilling(async (billing) => {
    const current = currentBilling(billing, hospitalId);
    if (!mayStartCheckout(current)) return { status: "active" };
    if (current?.method === "stripe" && current.state === "pending" && (current.checkoutExpiresAt ?? 0) > Date.now() && current.checkoutUrl) {
      return current.quote.plan.id === quote.plan.id && planResources.every(({ id }) => quoteCapacity(current.quote)[id] === quoteCapacity(quote)[id]) ? { url: current.checkoutUrl } : { status: "other-checkout" };
    }

    const record: BillingRecord = { hospitalId, id: randomUUID(), quote, method: "stripe", state: "pending", createdAt: Date.now() };
    try {
      const session = await stripe.checkout.sessions.create(checkoutParams({
        quote, reference: record.id, returnUrl: `${await checkoutOrigin(hospitalId)}${path}`,
        email: "email" in payer ? payer.email : undefined, integrationId: checkoutIdentifier(),
      }), { idempotencyKey: record.id });
      if (!session.url) return { status: "unavailable" };
      record.stripeSession = session.id;
      record.checkoutUrl = session.url;
      record.checkoutExpiresAt = session.expires_at * 1000;
      billing.records.push(record);
      return { url: session.url };
    } catch {
      return { status: "stripe-error" };
    }
  });

  if (result.url) redirect(result.url);
  redirect(`${path}&status=${result.status}`);
}

export async function recordCashPayment(hospitalId: string, data: FormData) {
  if ((await getDemoAccount())?.role !== "Super Admin") redirect("/login");
  const hospital = await findHospital(hospitalId);
  if (!hospital?.billingPlanIds?.length) redirect("/");
  const note = field(data, "cashReference");
  const path = billingPath(hospitalId);
  if (!note || note.length > 160) redirect(`${path}&status=receipt`);
  const quote = pickQuote(hospital, await listBillingPlans(), data);
  if (!quote) redirect(`${path}&status=invalid`);

  const result = await changeBilling((billing) => {
    const current = currentBilling(billing, hospitalId);
    if (!mayStartCheckout(current)) return "active";
    if (current?.method === "stripe" && current.state === "pending" && (current.checkoutExpiresAt ?? 0) > Date.now()) return "checkout-open";
    const now = Date.now();
    billing.records.push({
      hospitalId, id: randomUUID(), quote, method: "cash", state: "paid",
      createdAt: now, paidThrough: nextBillingDate(now, quote.plan.interval), note,
    });
    return "cash";
  });
  redirect(`${path}&status=${result}`);
}
