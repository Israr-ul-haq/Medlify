"use client";

import { type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { defaultPortalSettings, type Hospital } from "./model";

export function PortalSettingsScreen({ hospital, saving, onSave }: {
  hospital: Hospital;
  saving: boolean;
  onSave: (hospital: Hospital, message: string) => Promise<boolean>;
}) {
  const settings = hospital.portalSettings ?? defaultPortalSettings;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void onSave({
      ...hospital,
      portalSettings: {
        welcome: String(data.get("welcome") ?? "").trim(),
        supportEmail: String(data.get("supportEmail") ?? "").trim(),
        showSupport: data.has("showSupport"),
      },
    }, "Hospital portal settings saved.");
  }

  return (
    <Card className="ui-enter max-w-2xl">
      <CardHeader><h2 className="font-semibold">Shared portal settings</h2><p className="mt-1 text-sm text-muted-foreground">These settings apply to all portal previews for {hospital.name}.</p></CardHeader>
      <CardContent>
        <form onSubmit={submit} className="grid gap-4">
          <label className="grid gap-1.5 text-sm font-medium">Overview message<Input name="welcome" defaultValue={settings.welcome} maxLength={160} placeholder="Optional welcome message" /></label>
          <label className="grid gap-1.5 text-sm font-medium">Support email<Input name="supportEmail" type="email" defaultValue={settings.supportEmail} placeholder={hospital.email || "support@example.com"} /></label>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" name="showSupport" defaultChecked={settings.showSupport} className="size-4 accent-primary" /> Show support contact in the portal</label>
          <Button type="submit" disabled={saving} className="justify-self-start">Save portal settings</Button>
        </form>
      </CardContent>
    </Card>
  );
}
