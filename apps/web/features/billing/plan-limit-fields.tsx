"use client";

import { useState, type ComponentProps } from "react";
import { ClipboardList, Infinity, Pill, Plus, ShieldCheck, Stethoscope, UserRound, UsersRound } from "lucide-react";

import { Input } from "@/components/ui/input";
import { OptionPicker } from "@/components/ui/option-picker";
import { currencyUnits, maxUnits, planResources, type BillingCurrency, type BillingInterval, type Limit } from "./model";

const resourceIcons = {
  doctors: Stethoscope,
  pharmacy: Pill,
  coordinators: ClipboardList,
  admins: ShieldCheck,
  patients: UserRound,
};

const limitOptions = [
  { value: "unlimited", name: "Unlimited", description: "No cap or extra charge.", icon: Infinity },
  { value: "fixed", name: "Fixed limit", description: "Set the maximum the hospital can use.", icon: UsersRound },
  { value: "add-on", name: "Included + paid extras", description: "Set an included quantity and a price for each extra.", icon: Plus },
] as const;

export function PlanPriceInput({ currency, ...props }: ComponentProps<typeof Input> & { currency: BillingCurrency }) {
  const wholeUnits = currencyUnits(currency) === 1;

  return (
    <span className="flex min-w-0 items-center rounded-lg border border-input bg-card focus-within:ring-2 focus-within:ring-ring">
      <span className="shrink-0 border-r border-border px-3 text-xs font-semibold text-muted-foreground" aria-hidden="true">{currency}</span>
      <Input {...props} inputMode={wholeUnits ? "numeric" : "decimal"}
        pattern={wholeUnits ? "[0-9]{1,8}" : "[0-9]{1,8}([.][0-9]{1,2})?"}
        title={wholeUnits ? "Enter a whole amount using digits." : "Enter an amount with up to two decimal places."}
        className="h-11 border-0 bg-transparent focus-visible:ring-0" />
    </span>
  );
}

export function PlanLimitFields({ currency, interval }: { currency: BillingCurrency; interval: BillingInterval }) {
  return (
    <fieldset className="min-w-0">
      <legend className="text-base font-semibold">Plan limits</legend>
      <p className="mt-1 text-sm text-muted-foreground">Choose what the hospital gets for each role or resource.</p>
      <div className="mt-4 grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
        {planResources.map((resource) => <ResourceFields key={resource.id} resource={resource} currency={currency} interval={interval} />)}
      </div>
    </fieldset>
  );
}

function ResourceFields({ resource, currency, interval }: {
  resource: (typeof planResources)[number];
  currency: BillingCurrency;
  interval: BillingInterval;
}) {
  const [mode, setMode] = useState<Limit["mode"]>(resource.id === "doctors" ? "add-on" : "unlimited");
  const Icon = resourceIcons[resource.id];

  return (
    <div role="group" aria-labelledby={`plan-${resource.id}`} className="grid min-w-0 content-start gap-3 rounded-xl border border-border bg-background p-4">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
          <Icon className="size-4" aria-hidden="true" />
        </span>
        <span id={`plan-${resource.id}`} className="text-sm font-semibold">{resource.label}</span>
      </div>
      <input type="hidden" name={`${resource.id}Mode`} value={mode} />
      <OptionPicker label={`${resource.label} limit type`} value={mode} options={limitOptions} onChange={setMode} />
      {mode !== "unlimited" && (
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="care-field">{mode === "fixed" ? "Maximum allowed" : "Included quantity"}
            <Input name={`${resource.id}Included`} type="number" required min={resource.minimum} max={maxUnits}
              defaultValue={resource.id === "doctors" ? 20 : resource.minimum} className="h-11 rounded-lg" />
          </label>
          {mode === "add-on" && (
            <label className="care-field">Extra price / {interval}
              <PlanPriceInput currency={currency} name={`${resource.id}Extra`} placeholder={currencyUnits(currency) === 1 ? "5" : "5.00"} required />
            </label>
          )}
        </div>
      )}
      {mode === "unlimited" && <p className="text-xs text-muted-foreground">No cap or extra charge.</p>}
    </div>
  );
}
