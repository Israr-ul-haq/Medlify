"use client";

import { useState } from "react";
import { useFormStatus } from "react-dom";
import { CalendarDays, Coins, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OptionPicker } from "@/components/ui/option-picker";
import { createBillingPlan } from "./actions";
import { billingCurrencies, currencyUnits, maxAmount, money, parseAmount, type BillingCurrency, type BillingInterval } from "./model";
import { PlanLimitFields, PlanPriceInput } from "./plan-limit-fields";

const currencyNames = new Intl.DisplayNames("en", { type: "currency" });
const currencyOptions = billingCurrencies.map((currency) => ({
  value: currency,
  name: currency,
  description: currencyNames.of(currency) ?? currency,
  icon: Coins,
}));

const billingPeriods = [
  { value: "month", label: "Monthly" },
  { value: "year", label: "Yearly" },
] as const;

function CreatePlanButton() {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" disabled={pending} className="h-11 w-full rounded-lg px-5 sm:w-auto">
      <Plus className="size-4" aria-hidden="true" /> {pending ? "Creating plan…" : "Create plan"}
    </Button>
  );
}

export function PlanForm() {
  const [currency, setCurrency] = useState<BillingCurrency>("USD");
  const [interval, setInterval] = useState<BillingInterval>("month");
  const [basePrice, setBasePrice] = useState("");
  const baseAmount = parseAmount(basePrice, currency);
  const pricePreview = baseAmount && baseAmount <= maxAmount ? money(baseAmount, currency) : undefined;

  return (
    <form action={createBillingPlan} className="grid gap-6">
      <div className="grid gap-5 lg:grid-cols-2">
        <fieldset className="grid min-w-0 content-start gap-3 rounded-xl border border-border bg-background p-4">
          <legend className="px-1 text-sm font-semibold">Plan details</legend>
          <label className="care-field">Plan name
            <Input name="name" placeholder="Clinic Plus" maxLength={80} required className="h-11 rounded-lg" />
          </label>
          <label className="care-field">
            <span>Description <span className="ml-1 text-xs font-normal text-muted-foreground">Optional</span></span>
            <textarea name="description" placeholder="Describe what this plan offers hospitals." maxLength={500} rows={3}
              className="w-full resize-y rounded-lg border border-input bg-card px-3 py-2.5 text-sm outline-none placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring" />
          </label>
        </fieldset>
        <fieldset className="grid min-w-0 content-start gap-3 rounded-xl border border-border bg-background p-4">
          <legend className="px-1 text-sm font-semibold">Recurring price</legend>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
            <input type="hidden" name="currency" value={currency} />
            <OptionPicker label="Currency" value={currency} options={currencyOptions} onChange={setCurrency} />
            <fieldset className="grid min-w-0 gap-1">
              <legend className="mb-1 text-sm font-medium">Billing period</legend>
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-muted p-1">
                {billingPeriods.map(({ value, label }) => (
                  <label key={value} className="cursor-pointer">
                    <input type="radio" name="interval" value={value} checked={interval === value}
                      onChange={() => setInterval(value)} className="peer sr-only" />
                    <span className="grid min-h-9 place-items-center rounded-md px-2 text-sm text-muted-foreground peer-checked:bg-card peer-checked:font-semibold peer-checked:text-foreground peer-checked:shadow-sm peer-focus-visible:ring-2 peer-focus-visible:ring-ring">{label}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          </div>
          <label className="care-field">Base price / {interval}
            <PlanPriceInput currency={currency} name="baseAmount" value={basePrice} onChange={(event) => setBasePrice(event.target.value)}
              placeholder={currencyUnits(currency) === 1 ? "299" : "299.00"} required />
          </label>
        </fieldset>
      </div>
      <PlanLimitFields currency={currency} interval={interval} />
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/20 bg-primary/5 p-4">
        <div className="flex min-w-0 items-center gap-3">
          <CalendarDays className="size-5 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <p className="text-xs font-medium text-muted-foreground">Base subscription price</p>
            <p className="text-sm font-semibold tabular-nums">{pricePreview ? `${pricePreview} / ${interval}` : "Enter a base price"}</p>
          </div>
        </div>
        <CreatePlanButton />
      </div>
    </form>
  );
}
