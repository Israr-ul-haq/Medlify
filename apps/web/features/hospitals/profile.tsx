import { ArrowLeft, ArrowRight, Building2, Check, Globe2, Mail, MapPin, Palette, Phone } from "lucide-react";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { LoginBrand } from "@/features/auth/login-brand";
import { brandedLoginPath, isHospitalHostname } from "@/features/auth/login-url";

import Link from "next/link";
import { limitDescription, money, type BillingPlan } from "@/features/billing/model";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { AppearanceEditor } from "./appearance";
import { LocationPicker } from "./location-picker";
import type { Coordinates, HospitalAddressMatch } from "./location-types";
import { HoursIcon, hoursSummary, OperatingHoursFields, type OperatingHours } from "./operating-hours";
import { defaultTheme, emptyProfile, type Hospital, type Theme } from "./model";

const groups = [
  ["Hospital identity", [["name", "Display name"], ["legalName", "Legal name"], ["facility", "Facility type"], ["registration", "Registration reference"]]],
  ["Location and region", [["address", "Street address"], ["city", "City"], ["postalCode", "Postal code"], ["country", "Country"], ["timezone", "Time zone"], ["language", "Language"], ["additionalLocations", "Additional locations"]]],
  ["Contact and administrator", [["phone", "Public phone"], ["email", "Public email"], ["website", "Website"], ["adminName", "First administrator name"], ["adminEmail", "First administrator email"]]],
] as const;

const steps = [
  { title: "Hospital details", icon: Building2, description: "Add the hospital’s identity and location." },
  { title: "Workspace access", icon: Globe2, description: "Set the address and first administrator." },
  { title: "Appearance", icon: Palette, description: "Choose how the sign-in page and portal look." },
] as const;

const groupSteps = [0, 0, 1] as const;
const suggestions = {
  country: ["Australia", "Canada", "France", "Germany", "India", "Ireland", "Netherlands", "Pakistan", "Saudi Arabia", "United Arab Emirates", "United Kingdom", "United States"],
  timezone: ["UTC", "Africa/Johannesburg", "America/Chicago", "America/Los_Angeles", "America/New_York", "America/Toronto", "Asia/Dubai", "Asia/Karachi", "Asia/Kolkata", "Asia/Riyadh", "Asia/Singapore", "Australia/Sydney", "Europe/Amsterdam", "Europe/Berlin", "Europe/Dublin", "Europe/London", "Europe/Paris"],
  language: ["Arabic", "Dutch", "English", "French", "German", "Hindi", "Spanish", "Urdu"],
  facility: ["Hospital", "Outpatient clinic", "Medical centre", "Specialty practice", "Community clinic", "Pharmacy"],
} as const;

const fieldPlaceholders: Partial<Record<keyof typeof emptyProfile, string>> = {
  name: "North Hospital", legalName: "Registered organization name", registration: "Organization registration number",
  address: "Street and building number", city: "City or town", postalCode: "Postal or ZIP code",
  additionalLocations: "Other campuses or clinics", phone: "+353 1 234 5678", website: "https://northhospital.example",
  email: "reception@northhospital.example", adminEmail: "admin@northhospital.example", adminName: "First and last name",
};

const requiredProfileFields = ["name", "country", "timezone", "adminEmail"];

export function ProfileForm({ hospital, onSave, saving, plans }: {
  hospital?: Hospital;
  saving: boolean;
  plans: BillingPlan[];
  onSave: (profile: typeof emptyProfile & { mode: Hospital["mode"]; id: string; status: Hospital["status"]; requestedDomain: string; operatingHours?: OperatingHours; coordinates?: Coordinates; billingPlanIds: string[] }, initialTheme?: Theme) => void;
}) {
  const values = hospital ?? emptyProfile;
  const [logoPending, setLogoPending] = useState(false);
  const [error, setError] = useState("");
  const [displayName, setDisplayName] = useState(values.name);
  const [address, setAddress] = useState({ address: values.address, city: values.city, postalCode: values.postalCode, country: values.country });
  const [coordinates, setCoordinates] = useState(hospital?.coordinates);
  const [schedule, setSchedule] = useState(hospital?.operatingHours);
  const legacyHours = hospital?.operatingHours ? "" : values.hours;
  const [theme, setTheme] = useState(defaultTheme);
  const [slug, setSlug] = useState(hospital?.id ?? "");
  const [slugEdited, setSlugEdited] = useState(false);
  const [step, setStep] = useState(0);
  const colorMode = theme.colorMode ?? "light";
  const formRef = useRef<HTMLFormElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const create = !hospital;

  function validateStep(index: number) {
    const panel = formRef.current?.querySelector<HTMLElement>(`[data-setup-step="${index}"]`);
    const timezone = panel?.querySelector<HTMLInputElement>('[name="timezone"]');
    if (timezone) checkTimezone(timezone);
    const domain = panel?.querySelector<HTMLInputElement>('[name="domain"]');
    if (domain) {
      const hostname = domain.value.trim().toLowerCase();
      domain.setCustomValidity(hostname && !isHospitalHostname(hostname) ? "Enter only a hostname, such as portal.northhospital.example." : "");
    }
    const invalid = Array.from(panel?.querySelectorAll<HTMLInputElement | HTMLSelectElement>("input, select") ?? []).find((field) => !field.checkValidity());
    if (!invalid && index === 1 && !panel?.querySelector('input[name="billingPlanIds"]:checked')) {
      setStep(index);
      setError("Select at least one subscription plan before continuing.");
      requestAnimationFrame(() => panel?.querySelector<HTMLElement>("[data-plan-choice]")?.focus());
      return false;
    }
    if (!invalid) return true;
    setStep(index);
    requestAnimationFrame(() => invalid.reportValidity());
    return false;
  }

  function checkTimezone(input: HTMLInputElement) {
    try {
      new Intl.DateTimeFormat("en", { timeZone: input.value.trim() });
      input.setCustomValidity("");
    } catch {
      input.setCustomValidity(input.value.trim() ? "Choose a valid IANA time zone, such as Europe/Dublin." : "Enter a time zone.");
    }
  }

  function selectAddress(result: HospitalAddressMatch) {
    setAddress((current) => ({
      address: result.street || result.label,
      city: result.city || current.city,
      postalCode: result.postcode || current.postalCode,
      country: result.country || current.country,
    }));
    setCoordinates(result.coordinates);
  }

  function renderField([key, label]: readonly [keyof typeof emptyProfile, string]) {
    const options = key in suggestions ? suggestions[key as keyof typeof suggestions] : undefined;
    const location = key in address ? key as keyof typeof address : undefined;
    const type = key.toLowerCase().endsWith("email") ? "email" : key === "website" ? "url" : key === "phone" ? "tel" : "text";
    const Icon = type === "email" ? Mail : type === "tel" ? Phone : type === "url" ? Globe2 : key === "address" ? MapPin : undefined;

    return (
      <label key={key} className="grid gap-1.5 text-sm font-medium">
        {label}
        <span className="relative">
          {Icon && <Icon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />}
          <Input
            name={key}
            className={cn("h-10", Icon && "pl-9")}
            type={type}
            list={options ? `hospital-${key}-options` : undefined}
            placeholder={fieldPlaceholders[key]}
            required={requiredProfileFields.includes(key)}
            {...(location ? {
              value: address[location],
              onChange: (event: ChangeEvent<HTMLInputElement>) => {
                setAddress((current) => ({ ...current, [location]: event.target.value }));
              },
            } : {
              defaultValue: values[key],
              onChange: key === "name" && create ? (event: ChangeEvent<HTMLInputElement>) => changeName(event.target.value) : undefined,
            })}
            onInput={key === "timezone" ? (event) => event.currentTarget.setCustomValidity("") : undefined}
          />
          {options && <datalist id={`hospital-${key}-options`}>{options.map((choice) => <option key={choice} value={choice} />)}</datalist>}
        </span>
      </label>
    );
  }

  function navigate(next: number) {
    if (saving || logoPending) return;
    setError("");
    for (let index = 0; index < next; index++) {
      if (!validateStep(index)) return;
    }
    setStep(next);
    requestAnimationFrame(() => headingRef.current?.focus());
  }

  function changeName(name: string) {
    setDisplayName(name);
    if (!slugEdited) setSlug(name.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 63).replace(/-$/, ""));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (create && step < steps.length - 1) {
      navigate(step + 1);
      return;
    }
    if (create && !steps.every((_, index) => validateStep(index))) return;
    const timezone = event.currentTarget.querySelector<HTMLInputElement>('[name="timezone"]');
    if (timezone) {
      checkTimezone(timezone);
      if (!timezone.reportValidity()) return;
    }
    const data = new FormData(event.currentTarget);
    const profile = { ...emptyProfile };
    for (const key of Object.keys(profile) as (keyof typeof profile)[]) {
      profile[key] = String(data.get(key) ?? "").trim();
    }
    if (!profile.name || !profile.country || !profile.timezone || logoPending) return;
    const requestedDomain = String(data.get("domain") ?? "").trim().toLowerCase();
    if (requestedDomain && !isHospitalHostname(requestedDomain)) {
      if (create) setStep(1);
      setError("Enter only a hostname, such as portal.northhospital.example.");
      requestAnimationFrame(() => formRef.current?.querySelector<HTMLInputElement>('[name="domain"]')?.focus());
      return;
    }
    setError("");
    onSave({
      ...profile,
      hours: schedule ? hoursSummary(schedule) : legacyHours,
      operatingHours: schedule,
      billingPlanIds: data.getAll("billingPlanIds").filter((id): id is string => typeof id === "string"),
      coordinates,
      requestedDomain,
      id: String(data.get("id")),
      mode: data.get("mode") === "Integrated" ? "Integrated" : "Standalone",
      status: data.get("status") === "Active" ? "Active" : "Onboarding",
    }, create ? theme : undefined);
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate={create} className={cn(create ? "hospital-setup" : "space-y-4", create && step === 2 && "hospital-setup-wide")}>
      <div className="min-w-0 space-y-4">
        {create && (
          <div className="setup-progress" aria-label="Hospital setup progress">
            {steps.map(({ title, icon: Icon }, index) => (
              <button key={title} type="button" aria-current={step === index ? "step" : undefined} onClick={() => navigate(index)}>
                <span className="setup-step-icon" aria-hidden="true">{index < step ? <Check /> : <Icon />}</span>
                <span>{title}</span>
              </button>
            ))}
          </div>
        )}
        {create && (
          <div key={step} className="ui-enter setup-heading">
            <h2 ref={headingRef} tabIndex={-1} className="workspace-title outline-none">{steps[step].title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{steps[step].description}</p>
          </div>
        )}
        <div data-setup-step="0" hidden={create && step !== 0} className="setup-panel space-y-4">
      {groups.map(([title, fields], group) => (!create || groupSteps[group] === 0) && (
        <Card key={title}>
          <CardHeader><h2 className="font-semibold">{title}</h2></CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-2">
            {group === 1 && <LocationPicker coordinates={coordinates} onSelect={selectAddress} onCoordinates={setCoordinates} />}
            {fields.map(renderField)}
          </CardContent>
        </Card>
      ))}
        </div>
        <div data-setup-step="1" hidden={create && step !== 1} className="setup-panel space-y-4">
          {create && <Card>
            <CardHeader><h3 className="font-semibold">{groups[2][0]}</h3></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {groups[2][1].map(renderField)}
            </CardContent>
          </Card>}
      <Card>
        <CardHeader><h2 className="flex items-center gap-2 font-semibold"><HoursIcon /> Operating hours</h2><p className="mt-1 text-sm text-muted-foreground">Hours use the hospital’s local time zone. Add dates when the usual schedule does not apply.</p></CardHeader>
        <CardContent><OperatingHoursFields schedule={schedule} legacy={legacyHours} onChange={setSchedule} /></CardContent>
      </Card>
      <Card>
        <CardHeader><h2 className="font-semibold">Workspace setup</h2></CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <label className="grid gap-1.5 text-sm font-medium">
            Workspace slug
            <Input name="id" value={slug} onChange={(event) => { setSlugEdited(true); setSlug(event.target.value); }} readOnly={!create} maxLength={63} required pattern="[a-z0-9]+(-[a-z0-9]+)*" title="Use lowercase letters, numbers, and single hyphens" />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Setup mode
            <Select name="mode" defaultValue={hospital?.mode ?? "Standalone"}><option>Standalone</option><option>Integrated</option></Select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Status
            <Select name="status" defaultValue={hospital?.status ?? "Onboarding"}><option>Onboarding</option><option>Active</option></Select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">
            Custom login hostname
            <Input name="domain" onInput={(event) => event.currentTarget.setCustomValidity("")} defaultValue={hospital?.requestedDomain} placeholder="portal.northhospital.example" maxLength={253} />
            <span className="text-xs font-normal text-muted-foreground">Optional. Uses your hosting provider’s domain verification before activation.</span>
          </label>
        </CardContent>
      </Card>
        <Card>
          <CardHeader><h2 data-plan-choice tabIndex={-1} className="font-semibold">Available subscription plans</h2><p className="mt-1 text-sm text-muted-foreground">Choose which plans this hospital can purchase. Hospital sign-in opens after a confirmed payment.</p></CardHeader>
          <CardContent className="grid gap-2">
            {plans.map((plan) => (
              <label key={plan.id} className="flex items-start gap-2 rounded-md border border-border p-2.5 text-sm">
                <input name="billingPlanIds" type="checkbox" value={plan.id} defaultChecked={hospital?.billingPlanIds?.includes(plan.id)} className="mt-1 accent-primary" />
                <span><span className="block font-medium">{plan.name} · {money(plan.baseAmount, plan.currency)} / {plan.interval}</span><span className="text-xs text-muted-foreground">Doctors: {limitDescription(plan, "doctors")} · Pharmacy: {limitDescription(plan, "pharmacy")}</span></span>
              </label>
            ))}
            {!plans.length && <p className="text-sm text-muted-foreground">No billing plans available. <Link href="/plans" className="underline">Open Plans</Link> to create one.</p>}
          </CardContent>
        </Card>
        </div>
        {create && step === 2 && (
          <div data-setup-step="2">
            <AppearanceEditor
              hospital={{ ...emptyProfile, id: slug, name: displayName.trim() || "Hospital name", mode: "Standalone", status: "Onboarding", theme }}
              theme={theme}
              setTheme={setTheme}
              readingLogo={logoPending}
              setReadingLogo={setLogoPending}
            />
          </div>
        )}
        {error && <p role="alert" className="text-sm">{error}</p>}
        <div className={cn("flex items-center justify-between gap-3", create && "setup-actions")}>
          {create && step > 0 ? <Button type="button" variant="outline" onClick={() => navigate(step - 1)}><ArrowLeft /> Back</Button> : <span />}
          <Button type="submit" disabled={saving || logoPending}>
            {saving ? "Saving…" : !create ? "Save hospital details" : step === steps.length - 1 ? "Create hospital" : "Continue"}
            {create && step < steps.length - 1 && <ArrowRight />}
          </Button>
        </div>
      </div>

      {create && step !== 2 && (
        <aside className="setup-preview">
          <Card className="overflow-hidden">
            <CardHeader><h2 className="font-semibold">Sign-in preview</h2></CardHeader>
            <CardContent className="space-y-4">
              <div data-color-mode={colorMode} className="overflow-hidden rounded-lg border border-border bg-card text-card-foreground">
                <LoginBrand compact hospital={{ id: slug, name: displayName.trim() || "Hospital name", theme }} />
                <div className="px-4 py-3">
                  <p className="font-serif text-xl">Sign in</p>
                  <div aria-hidden="true" className="mt-2 h-1.5 w-14 rounded-full" style={{ backgroundColor: theme.primary }} />
                </div>
              </div>
              <div className="border-t border-border pt-3">
                <p className="text-xs font-semibold text-muted-foreground">Medlify sign-in URL</p>
                <p className="mt-1 break-all font-mono text-xs text-foreground">{brandedLoginPath(slug || "hospital-slug")}</p>
              </div>
            </CardContent>
          </Card>
        </aside>
      )}
    </form>
  );
}
