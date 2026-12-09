"use client";

import type { Capacity } from "@/features/billing/model";
import { Building2, LayoutDashboard, UsersRound, UserRound, Settings2, Activity, BookOpen, Utensils, CalendarDays, ClipboardList, Pill, Stethoscope } from "lucide-react";
import { useState, type CSSProperties, type ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { FullViewToggle } from "@/components/ui/full-view-toggle";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { ColorMode } from "@/lib/color-mode";
import { cn } from "@/lib/utils";
import { WorkspaceOverview } from "./overview";
import { CareScreen, isCareSection } from "./care-screens";
import { defaultPortalSettings, foreground, portalLoaderLabels, type Hospital, type PortalRole, type Theme } from "./model";

const adminItems = [
  ["Overview", LayoutDashboard],
  ["Hospital details", Building2],
  ["Staff", UsersRound],
  ["Patient enrollment", UserRound],
] as const;

const roleItems = {
  "Hospital Admin": adminItems,
  "Doctor": [["Overview", LayoutDashboard], ["Care plans", Stethoscope], ["Appointments", CalendarDays], ["Readings", Activity]],
  "Pharmacist": [["Overview", LayoutDashboard], ["Dispensing", Pill]],
  "Care Coordinator": [["Overview", LayoutDashboard], ["Follow-ups", ClipboardList], ["Appointments", CalendarDays]],
  "Patient": [["Overview", LayoutDashboard], ["Today", ClipboardList], ["Appointments", CalendarDays], ["Readings", Activity], ["Diet plan", Utensils], ["Care instructions", BookOpen]],
} as const;

export function HospitalDashboard({ hospital, appearance = hospital.theme, narrow = false, role = "Hospital Admin", mode = appearance.colorMode ?? "light", onModeChange, fullView = false, onFullViewToggle, preview = false, standalone = false, headerAction, fixedPatient = false, capacity, profileContent, initialSection = "Overview", onSectionChange }: {
  hospital: Hospital;
  appearance?: Theme;
  narrow?: boolean;
  role?: PortalRole;
  mode?: ColorMode;
  onModeChange?: (mode: ColorMode) => void;
  fullView?: boolean;
  preview?: boolean;
  standalone?: boolean;
  headerAction?: ReactNode;
  fixedPatient?: boolean;
  capacity?: Capacity;
  profileContent?: ReactNode;
  initialSection?: string;
  onSectionChange?: (section: string) => void;
  onFullViewToggle?: () => void;
}) {
  const [requestedSection, setSection] = useState(initialSection);
  const [selectedPatient, setSelectedPatient] = useState("");
  const items = [...roleItems[role], ["Portal settings", Settings2] as const];
  const section = profileContent ? "My profile" : items.some(([name]) => name === requestedSection) ? requestedSection : "Overview";
  const navigate = onSectionChange ?? setSection;
  const settings = hospital.portalSettings ?? defaultPortalSettings;
  const support = settings.supportEmail || hospital.email;
  const sidebar = appearance.layout === "sidebar" && !narrow;
  const spacing = appearance.density === "compact" ? "p-3" : "p-5 sm:p-6";
  const theme = {
    "--primary": appearance.primary,
    "--primary-foreground": foreground(appearance.primary),
    "--hospital-surface": appearance.surface,
    "--hospital-surface-text": foreground(appearance.surface),
    "--hospital-sidebar": appearance.sidebar,
    "--hospital-sidebar-text": foreground(appearance.sidebar),
  } as CSSProperties;

  return (
    <div
      data-color-mode={mode}
      data-navigation={sidebar ? "sidebar" : "top"}
      data-standalone={standalone || fullView}
      style={theme}
      className={cn("hospital-workspace hospital-portal-frame bg-background text-foreground", standalone || fullView ? "min-h-dvh" : "overflow-clip rounded-xl border border-border")}
    >
      <header className="hospital-topbar flex flex-wrap items-center justify-between gap-3 border-b border-border bg-card px-4 py-3 text-card-foreground sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          {appearance.logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="size-9 shrink-0 rounded-lg object-contain" src={appearance.logo} alt="" />
          ) : (
            <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground"><Building2 className="size-5" /></span>
          )}
          <div className="min-w-0">
            <p className="break-words text-sm font-semibold">{hospital.name}</p>
            <p className="text-xs text-muted-foreground">{role} portal</p>
          </div>
        </div>
        {(onFullViewToggle || onModeChange || headerAction) && (
          <div className="flex flex-wrap items-center gap-2">
            {onFullViewToggle && <FullViewToggle expanded={fullView} onToggle={onFullViewToggle} />}
            {onModeChange && <ModeToggle mode={mode} onChange={onModeChange} label={`Dark mode for ${hospital.name} portal`} />}
            {headerAction}
          </div>
        )}
      </header>

      <div className="hospital-portal-body">
        <nav aria-label="Hospital workspace" className="workspace-navigation hospital-portal-nav border-border">
          {items.map(([title, Icon]) => (
            <button key={title} type="button" aria-current={section === title ? "page" : undefined} onClick={() => navigate(title)} className={cn("workspace-nav-item flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px]", section === title ? "bg-primary text-primary-foreground" : "hover:bg-current/8")}>
              <Icon className="size-4 shrink-0" aria-hidden="true" />{title}
            </button>
          ))}
        </nav>
        <section key={section} className={cn("ui-enter mx-auto w-full min-w-0 max-w-7xl", spacing, standalone && appearance.density !== "compact" && "lg:p-8")}>
          {section === "Overview" ? (
            <WorkspaceOverview hospital={hospital} appearance={appearance} mode={mode} role={role} narrow={narrow} preview={preview} onNavigate={navigate} />
          ) : <h2 className="workspace-title">{section}</h2>}
          {profileContent && <div className="mt-5">{profileContent}</div>}
          {section === "Hospital details" && (
            <Card className="mt-4">
              <CardHeader><h3 className="text-sm font-semibold">Hospital profile</h3></CardHeader>
              <CardContent>
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  {Object.entries({ Name: hospital.name, "Legal name": hospital.legalName, "Facility type": hospital.facility, "Registration reference": hospital.registration, Address: [hospital.address, hospital.city, hospital.postalCode, hospital.country].filter(Boolean).join(", "), "Additional locations": hospital.additionalLocations, Phone: hospital.phone, Email: hospital.email, Website: hospital.website, Hours: hospital.hours, "Time zone": hospital.timezone, Language: hospital.language }).map(([label, value]) => (
                    <div key={label}><dt className="font-medium">{label}</dt><dd className="break-words text-muted-foreground">{value || "—"}</dd></div>
                  ))}
                </dl>
                {hospital.coordinates && <a className="mt-4 inline-block text-sm font-medium underline" href={`https://www.openstreetmap.org/?mlat=${hospital.coordinates.latitude}&mlon=${hospital.coordinates.longitude}#map=16/${hospital.coordinates.latitude}/${hospital.coordinates.longitude}`} target="_blank" rel="noreferrer">Open hospital location on the map</a>}
              </CardContent>
            </Card>
          )}
          {section === "Portal settings" && (
            <Card className="mt-4">
              <CardHeader><h3 className="text-sm font-semibold">Workspace preferences</h3></CardHeader>
              <CardContent>
                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                  <div><dt className="font-medium">Language</dt><dd className="text-muted-foreground">{hospital.language || "—"}</dd></div>
                  <div><dt className="font-medium">Time zone</dt><dd className="text-muted-foreground">{hospital.timezone || "—"}</dd></div>
                  <div><dt className="font-medium">Navigation</dt><dd className="text-muted-foreground">{appearance.layout === "sidebar" ? "Sidebar" : "Top navigation"}</dd></div>
                  <div><dt className="font-medium">Density</dt><dd className="capitalize text-muted-foreground">{appearance.density}</dd></div>
                  <div><dt className="font-medium">Loader</dt><dd className="text-muted-foreground">{portalLoaderLabels[appearance.loader ?? "skeleton"]}</dd></div>
                </dl>
              </CardContent>
            </Card>
          )}
          {isCareSection(section) && (preview ? (
            <Card className="mt-4 p-4 text-sm text-muted-foreground">Open the hospital dashboard to use this screen.</Card>
          ) : (
            <CareScreen hospital={hospital} capacity={capacity} section={section} patientView={role === "Patient"} appearance={appearance} mode={mode} narrow={narrow} selectedPatient={fixedPatient ? "demo-patient" : selectedPatient} onPatientChange={fixedPatient ? undefined : setSelectedPatient} />
          ))}
          {settings.showSupport && support && <div className="mt-4 border-t border-border pt-3 text-xs">
            Support <a href={`mailto:${support}`} className="ml-1 break-all underline underline-offset-2">{support}</a>
          </div>}
        </section>
      </div>
    </div>
  );
}
