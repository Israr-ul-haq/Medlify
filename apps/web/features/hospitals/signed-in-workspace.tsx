"use client";

import type { Capacity } from "@/features/billing/model";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { AccountProfileScreen } from "@/features/auth/account-profile";
import { signOut } from "@/features/auth/actions";
import { useFullView } from "@/lib/full-view";
import { useColorMode } from "@/lib/color-mode";
import { AccountMenu } from "./account-menu";
import { HospitalDashboard } from "./dashboard";
import type { Hospital, PortalRole } from "./model";
import { useAccountProfile, type AccountProfile } from "./queries";

export function SignedInWorkspace({ accountId, hospitalId, hospital, role, initialSection, capacity, profilePage = false }: {
  accountId: string;
  hospitalId: string;
  hospital?: Hospital;
  role: PortalRole;
  initialSection?: string;
  capacity?: Capacity;
  profilePage?: boolean;
}) {
  const router = useRouter();
  const { fullView, toggleFullView } = useFullView();
  const { mode, setMode } = useColorMode(`hospital:${hospitalId}`, hospital?.theme.colorMode ?? "light");
  const defaults: AccountProfile = {
    name: (role === "Hospital Admin" && hospital?.adminName) || (role === "Patient" ? (hospitalId === "ashford" ? "Jamie Morgan" : "Alex Vermeer") : role),
    email: (role === "Hospital Admin" && hospital?.adminEmail) || `${accountId}@medlify.example`,
    timezone: hospital?.timezone || "UTC",
  };
  const profile = useAccountProfile(accountId, defaults, Boolean(hospital));
  const exit = <form action={signOut}><Button type="submit" variant="outline" size="sm"><LogOut /> Sign out</Button></form>;

  return (
    <main data-color-mode={mode} className="min-h-dvh bg-background text-foreground">
      <div>
        {hospital ? (
          <HospitalDashboard standalone hospital={hospital} role={role} mode={mode} onModeChange={setMode} headerAction={<AccountMenu profile={profile.query.data ?? defaults} current={profilePage} role={role} mode={mode} />}
            initialSection={initialSection} capacity={capacity}
            onSectionChange={profilePage ? (section) => router.push(`/workspace?section=${encodeURIComponent(section)}`) : undefined}
            profileContent={profilePage ? <AccountProfileScreen accountId={accountId} defaults={defaults} role={role} workspace={hospital.name} /> : undefined}
            fullView={fullView} onFullViewToggle={toggleFullView} fixedPatient={role === "Patient"} />
        ) : (
          <section className="space-y-4 p-6">
            <h1 className="text-xl font-semibold">Hospital workspace unavailable</h1>
            {exit}
          </section>
        )}
      </div>
    </main>
  );
}
