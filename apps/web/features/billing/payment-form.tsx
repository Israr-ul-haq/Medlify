"use client";

import { useState } from "react";
import { CreditCard, ReceiptText } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { limitDescription, maxUnits, money, planLimit, planResources, quoteAddOns, quotePlan, type BillingPlan, type Resource } from "./model";
import { recordCashPayment, startStripeCheckout } from "./actions";

export function PaymentForm({ hospitalId, plans, admin, stripeEnabled }: { hospitalId: string; plans: BillingPlan[]; admin: boolean; stripeEnabled: boolean }) {
  const [planId, setPlanId] = useState(plans[0]?.id);
  const plan = plans.find((item) => item.id === planId);
  const [counts, setCounts] = useState<Partial<Record<Resource, string>>>({});
  if (!plan) return null;
  const addOnResources = planResources.flatMap((resource) => {
    const limit = planLimit(plan, resource.id);
    return limit.mode === "add-on" ? [{ ...resource, limit }] : [];
  });
  const quantities = Object.fromEntries(addOnResources.map(({ id, limit }) => [id, counts[id] ?? String(limit.included)]));
  const quote = Object.values(quantities).every((value) => /^\d+$/.test(value))
    ? quotePlan(plan, Object.fromEntries(Object.entries(quantities).map(([id, value]) => [id, Number(value)])))
    : undefined;

  return (
    <div className="space-y-5">
      <form className="space-y-4" action={startStripeCheckout.bind(null, hospitalId)}>
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-semibold">Choose a plan</legend>
          {plans.map((item) => (
            <label key={item.id} className="flex cursor-pointer items-start justify-between gap-3 rounded-lg border border-border p-3 has-[:checked]:border-primary">
              <span className="flex min-w-0 gap-2">
                <input type="radio" name="plan" value={item.id} checked={planId === item.id} onChange={() => { setPlanId(item.id); setCounts({}); }} className="mt-1 accent-primary" required />
                <span><span className="block font-semibold">{item.name}</span><span className="mt-1 block text-xs text-muted-foreground">{limitDescription(item, "doctors")} · Doctors</span>{item.description && <span className="mt-1 block text-xs text-muted-foreground">{item.description}</span>}</span>
              </span>
              <span className="shrink-0 text-right text-sm font-medium">{money(item.baseAmount, item.currency)} / {item.interval}</span>
            </label>
          ))}
        </fieldset>
        <dl className="grid gap-2 rounded-lg border border-border p-3 text-xs sm:grid-cols-2">
          {planResources.map(({ id, label }) => (
            <div key={id} className="min-w-0"><dt className="font-semibold">{label}</dt><dd className="text-muted-foreground">{limitDescription(plan, id)}</dd></div>
          ))}
        </dl>
        {addOnResources.length > 0 && <div className="grid gap-3 sm:grid-cols-2">
          {addOnResources.map(({ id, label, limit }) => (
            <label key={id} className="care-field">{label} needed
              <Input name={id} type="number" min={limit.included} max={maxUnits} required value={quantities[id]} onChange={(event) => setCounts((current) => ({ ...current, [id]: event.target.value }))} />
            </label>
          ))}
        </div>}
        {quote && <div className="flex flex-wrap items-end justify-between gap-2 rounded-lg bg-muted p-3">
          <div className="text-sm">
            <p className="font-semibold">Total per {plan.interval}</p>
            {quoteAddOns(quote).map(({ resource, units, amount }) => (
              <p key={resource} className="text-xs text-muted-foreground">{planResources.find(({ id }) => id === resource)?.label}: {units} additional · {money(units * amount, plan.currency)}</p>
            ))}
          </div>
          <p className="text-xl font-semibold">{money(quote.total, plan.currency)}</p>
        </div>}
        <Button type="submit" disabled={!stripeEnabled || !quote}><CreditCard /> {admin ? "Open Stripe Checkout for hospital" : "Pay with Stripe"}</Button>
        {!stripeEnabled && <p className="text-xs text-muted-foreground">Stripe sandbox checkout needs a key and webhook signing secret.</p>}
      </form>
      {admin && (
        <details className="rounded-lg border border-border">
          <summary className="cursor-pointer px-3 py-2.5 text-sm font-semibold"><ReceiptText className="mr-2 inline size-4" aria-hidden="true" />Record cash payment</summary>
          <form className="grid gap-3 border-t border-border p-3" action={recordCashPayment.bind(null, hospitalId)}>
            <input type="hidden" name="plan" value={plan.id} />
            {Object.entries(quantities).map(([resource, amount]) => <input key={resource} type="hidden" name={resource} value={amount} />)}
            <p className="text-sm text-muted-foreground">{quote ? `Confirm that you received ${money(quote.total, plan.currency)} for one billing period.` : "Choose a plan and valid seat count first."}</p>
            <label className="care-field">Receipt reference<Input name="cashReference" required maxLength={160} placeholder="Receipt number or short payment note" /></label>
            <Button type="submit" className="justify-self-start" disabled={!quote}>Record payment</Button>
          </form>
        </details>
      )}
    </div>
  );
}
