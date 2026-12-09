"use client";

import { Clock3, Mail, ShieldCheck, UserRound } from "lucide-react";
import { type FormEvent, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAccountProfile, type AccountProfile } from "@/features/hospitals/queries";
import { cn } from "@/lib/utils";

export function AccountProfileScreen({ accountId, defaults, role, workspace }: {
  accountId: string;
  defaults: AccountProfile;
  role: string;
  workspace?: string;
}) {
  const { query, mutation } = useAccountProfile(accountId, defaults);

  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const profile = query.data ?? defaults;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const name = String(values.get("name")).trim();
    const email = String(values.get("email")).trim();
    const timezone = String(values.get("timezone")).trim();

    setNotice("");
    setError("");
    if (!name) {
      setError("Enter a display name.");
      return;
    }
    try {
      new Intl.DateTimeFormat(undefined, { timeZone: timezone });
    } catch {
      setError("Enter a valid time zone, such as Asia/Karachi.");
      return;
    }

    try {
      await mutation.mutateAsync({ name, email, timezone });
      setNotice("Profile saved.");
    } catch (failure) {
      setError(role === "Super Admin" && failure instanceof Error ? failure.message : "Profile could not be saved.");
    }
  }

  return (
    <div className="admin-profile-grid grid items-start gap-5 lg:grid-cols-[minmax(14rem,0.8fr)_minmax(0,1.3fr)]">
      <aside className={cn("ui-enter min-w-0 break-words rounded-xl p-6", workspace ? "border border-border border-t-4 border-t-primary bg-card text-card-foreground" : "admin-profile-summary")}>
        <div className={cn(workspace ? "grid size-12 place-items-center rounded-lg bg-primary text-primary-foreground" : "admin-profile-avatar")} aria-hidden="true"><UserRound className="size-6" /></div>
        <Badge className={cn("mt-6", !workspace && "bg-white/13 text-white")}><ShieldCheck className="size-3.5" /> {role}</Badge>
        {workspace && <p className="mt-2 text-sm text-muted-foreground">{workspace}</p>}
        <h2 className="mt-3 break-words font-serif text-3xl tracking-tight">{profile.name}</h2>
        <dl className={cn("mt-5 grid gap-3 border-t pt-4 text-sm", workspace ? "border-border" : "border-white/20")}>
          <div className="flex items-start gap-2"><Mail aria-hidden="true" className="mt-0.5 size-4 shrink-0" /><dt className="sr-only">Contact email</dt><dd className="break-all">{profile.email}</dd></div>
          <div className="flex items-center gap-2"><Clock3 aria-hidden="true" className="size-4 shrink-0" /><dt className="sr-only">Time zone</dt><dd className="break-all">{profile.timezone}</dd></div>
        </dl>
      </aside>

      <Card className="admin-profile-form ui-enter">
        <CardHeader className="border-b border-border"><h2 className="font-semibold">Account details</h2></CardHeader>
        <CardContent className="pt-5">
          <form key={JSON.stringify(profile)} onSubmit={submit} className="grid gap-4" aria-busy={mutation.isPending || query.isPlaceholderData}>
            <label className="grid gap-1.5 text-sm font-medium">Display name<Input name="name" defaultValue={profile.name} required maxLength={100} /></label>
            <label className="grid gap-1.5 text-sm font-medium">Contact email<Input name="email" type="email" defaultValue={profile.email} required /></label>
            <label className="grid gap-1.5 text-sm font-medium">Time zone<Input name="timezone" defaultValue={profile.timezone} required /></label>
            {(error || query.isError) && <p role="alert" className="text-sm text-red-800">{error || "Saved profile could not be loaded."}</p>}
            {notice && <p role="status" className="ui-enter text-sm text-primary">{notice}</p>}
            <Button type="submit" className="justify-self-start" disabled={mutation.isPending || query.isPlaceholderData}>{mutation.isPending ? "Saving profile…" : "Save profile"}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
