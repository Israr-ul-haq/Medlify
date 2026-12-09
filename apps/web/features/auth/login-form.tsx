"use client";

import { ArrowRight, Building2, ClipboardList, HeartPulse, Pill, ShieldCheck, Stethoscope } from "lucide-react";
import { useState } from "react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { OptionPicker } from "@/components/ui/option-picker";
import { Spinner } from "@/components/ui/spinner";
import { initialHospitals } from "@/features/hospitals/model";
import { hospitalDemoAccounts } from "./accounts";
import { signIn, signInForHospital, signInSuperAdmin } from "./actions";

const groups = [
  { value: "platform", name: "Medlify platform", description: "Manage hospital workspaces", icon: ShieldCheck },
  ...initialHospitals.map((hospital) => ({
    value: hospital.id, name: hospital.name, description: [hospital.city, hospital.country].filter(Boolean).join(", "), icon: Building2,
  })),
];

const roleDetails = {
  "Hospital Admin": { icon: Building2, description: "Manage staff and patient enrollment" },
  Doctor: { icon: Stethoscope, description: "Review patients and publish care plans" },
  Pharmacist: { icon: Pill, description: "Record pharmacy pickups" },
  "Care Coordinator": { icon: ClipboardList, description: "Review and resolve supply follow-ups" },
  Patient: { icon: HeartPulse, description: "View today's care schedule" },
};

export function LoginForm({ error, hospitalId }: { error?: string; hospitalId?: string }) {
  const [group, setGroup] = useState("platform");
  const [accountId, setAccountId] = useState("");
  const platform = !hospitalId && group === "platform";
  const choices = hospitalDemoAccounts(hospitalId ?? group);
  const account = choices.find((item) => item.id === accountId) ?? choices[0];
  const action = platform ? signInSuperAdmin : hospitalId ? signInForHospital.bind(null, hospitalId) : signIn;
  const message = error === "account" ? "Choose a valid demo account and try again."
    : platform && error === "credentials" ? "The email or password is incorrect."
    : platform && error === "throttled" ? "Too many sign-in attempts. Try again later."
    : platform && error === "unavailable" ? "Super Admin sign-in is temporarily unavailable."
    : undefined;

  return (
    <form action={action} className="grid gap-4">
      {!hospitalId && <OptionPicker label="Workspace" value={group} options={groups} onChange={(next) => { setGroup(next); setAccountId(""); }} />}
      {platform ? (
        <>
          <label className="grid gap-1.5 text-sm font-medium">
            Super Admin email
            <Input name="email" type="email" autoComplete="username" maxLength={254} required />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Password
            <Input name="password" type="password" autoComplete="current-password" required />
          </label>
        </>
      ) : (
        <>
          <OptionPicker label="Demo account" value={account.id} options={choices.map((item) => ({
            value: item.id, name: item.role, ...roleDetails[item.role],
          }))} onChange={setAccountId} />
          <input type="hidden" name="account" value={account.id} />
        </>
      )}
      {message && <p role="alert" className="text-sm font-medium">{message}</p>}
      <ContinueButton platform={platform} />
    </form>
  );
}

function ContinueButton({ platform }: { platform: boolean }) {
  const { pending } = useFormStatus();

  return (
    <Button type="submit" className="mt-2 h-11 w-full justify-between" disabled={pending}>
      {pending ? "Signing in…" : platform ? "Sign in as Super Admin" : "Sign in to demo"}
      {pending ? <Spinner size="sm" className="text-current" label="Signing in" /> : <ArrowRight />}
    </Button>
  );
}
