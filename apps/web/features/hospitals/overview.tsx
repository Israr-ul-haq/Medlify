"use client";

import { ArrowDownRight, ArrowRight, Building2, CalendarDays, ClipboardList, HeartPulse, Pill, Stethoscope, UsersRound, type LucideIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { dateKey, demoCareData, projectedShortfalls, useCareData, type CareData } from "./care-data";
import { HospitalPortalLoader } from "./dashboard-skeleton";
import type { Hospital, PortalRole, Theme } from "./model";
import type { ColorMode } from "@/lib/color-mode";

type Metric = { label: string; value: number; section: string; icon: LucideIcon };
type Row = { id: string; title: string; detail: string; tag?: string };
type Overview = { title: string; description: string; section: string; action: string; listTitle: string; empty: string; metrics: Metric[]; rows: Row[] };

function describe(data: CareData, role: PortalRole, date: string): Overview {
  const patient = data.patients[0];
  const published = data.plans.filter((plan) => plan.published);
  const personal = published.filter((plan) => plan.patientId === patient?.id);
  const visits = data.appointments
    .filter((visit) => visit.day >= date && (role !== "Patient" || visit.patientId === patient?.id))
    .sort((a, b) => `${a.day}T${a.time}`.localeCompare(`${b.day}T${b.time}`));
  const visitRows = visits.map((visit) => ({
    id: visit.id, title: visit.location, detail: `${visit.day} · ${visit.time}`, tag: "Booked",
  }));
  const cases = projectedShortfalls(data, date).filter(({ plan }) => data.followUp[plan.id] !== "Resolved");
  const metrics = {
    visits: { label: "Upcoming visits", value: visits.length, section: "Appointments", icon: CalendarDays },
    patients: { label: "Enrolled patients", value: data.patients.length, section: "Patient enrollment", icon: UsersRound },
    staff: { label: "Staff invitations", value: data.staff.length, section: "Staff", icon: ClipboardList },
    published: { label: "Published plans", value: published.length, section: "Care plans", icon: Stethoscope },
    drafts: { label: "Plan drafts", value: data.plans.length - published.length, section: "Care plans", icon: ClipboardList },
    dispenses: { label: "Recorded pickups", value: published.reduce((total, plan) => total + (plan.pickups?.length ?? 0), 0), section: "Dispensing", icon: Pill },
    supply: { label: "Linked medications", value: published.length, section: "Dispensing", icon: ClipboardList },
    pending: { label: "Open follow-ups", value: cases.filter(({ plan }) => !data.followUp[plan.id]).length, section: "Follow-ups", icon: ClipboardList },
    claimed: { label: "Claimed follow-ups", value: cases.filter(({ plan }) => data.followUp[plan.id] === "Claimed").length, section: "Follow-ups", icon: UsersRound },
    scheduled: { label: "Scheduled doses", value: personal.length, section: "Today", icon: Pill },
    confirmed: { label: "Taken today", value: personal.filter((plan) => plan.dose === "Taken" && plan.doseAt?.slice(0, 10) === date).length, section: "Today", icon: HeartPulse },
  };
  switch (role) {
    case "Hospital Admin": return {
      title: "Hospital operations", description: "Manage your team and enroll patients in the workspace.",
      section: "Patient enrollment", action: "Manage enrollment", listTitle: "Recent enrollments", empty: "No patients have been enrolled yet.",
      metrics: [metrics.patients, metrics.staff], rows: [...data.patients].reverse().map(({ id, name }) => ({ id, title: name, detail: "Patient enrollment", tag: "Enrolled" })),
    };
    case "Doctor": return {
      title: "Clinical workspace", description: "Review published care plans and prepare for upcoming visits.",
      section: "Care plans", action: "Review care plans", listTitle: "Upcoming appointments", empty: "No upcoming appointments.",
      metrics: [metrics.published, metrics.drafts, metrics.visits], rows: visitRows,
    };
    case "Pharmacist": return {
      title: "Pharmacy workspace", description: "Record pickups and see estimated supply for each medication.",
      section: "Dispensing", action: "Open dispensing", listTitle: "Medication supply", empty: "No published plans are ready for dispensing.",
      metrics: [metrics.supply, metrics.dispenses], rows: published.map((plan) => ({ id: plan.id, title: plan.medicine, detail: data.patients.find(({ id }) => id === plan.patientId)?.name ?? "Patient", tag: `${plan.quantity} units estimated` })),
    };
    case "Care Coordinator": return {
      title: "Care follow-up", description: "Review supply gaps ahead of booked visits.",
      section: "Follow-ups", action: "Open follow-up queue", listTitle: "Upcoming supply gaps", empty: "No open supply gaps before booked visits.",
      metrics: [metrics.pending, metrics.claimed, metrics.visits], rows: cases.map(({ plan, visit, uncovered }) => ({ id: plan.id, title: plan.medicine, detail: `Before ${visit.day}`, tag: `${uncovered} uncovered` })),
    };
    case "Patient": return {
      title: "Your care today", description: "See your scheduled doses and upcoming appointments.",
      section: "Today", action: "Open today's schedule", listTitle: "Upcoming appointments", empty: "No upcoming appointments.",
      metrics: [metrics.scheduled, metrics.confirmed, metrics.visits], rows: visitRows,
    };
  }
}

export function WorkspaceOverview({ hospital, appearance, mode, role, preview, narrow, onNavigate }: {
  hospital: Hospital;
  appearance: Theme;
  mode: ColorMode;
  role: PortalRole;
  preview: boolean;
  narrow: boolean;
  onNavigate: (section: string) => void;
}) {
  const { query } = useCareData(hospital.id, !preview);
  const data = preview ? demoCareData(hospital.id) : query.data;
  if (!data && query.isError) return <p role="alert">The workspace overview could not be loaded.</p>;
  if (!data) return <HospitalPortalLoader theme={appearance} mode={mode} narrow={narrow} />;

  const overview = describe(data, role, dateKey());
  const listSection = role === "Doctor" || role === "Patient" ? "Appointments" : overview.section;

  return (
    <div className="workspace-overview">
      <div className="workspace-hero">
        <div className="relative z-10 min-w-0">
          <p className="flex items-center gap-2 text-xs font-semibold"><Building2 className="size-4 shrink-0" aria-hidden="true" />{hospital.name}</p>
          <h2 className="workspace-hero-title">{overview.title}</h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed">{hospital.portalSettings?.welcome || overview.description}</p>
          <Button className="workspace-hero-action mt-5" onClick={() => onNavigate(overview.section)}>{overview.action}<ArrowRight aria-hidden="true" /></Button>
        </div>
      </div>

      <div className="workspace-metrics">
        {overview.metrics.map(({ section, value, label, icon: Icon }) => (
          <button type="button" key={label} className="workspace-metric" onClick={() => onNavigate(section)}>
            <span className="workspace-metric-icon"><Icon className="size-4" aria-hidden="true" /></span>
            <ArrowDownRight className="ml-auto size-4 text-muted-foreground" aria-hidden="true" />
            <span className="workspace-metric-number">{value}</span>
            <span className="col-span-2 text-sm font-medium text-muted-foreground">{label}</span>
          </button>
        ))}
      </div>

      <Card className="workspace-overview-list overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-5">
          <h3 className="font-semibold">{overview.listTitle}</h3>
          <Button variant="ghost" size="sm" onClick={() => onNavigate(listSection)}>View all <ArrowRight aria-hidden="true" /></Button>
        </div>
        {overview.rows.length ? <ul className="divide-y divide-border">
          {overview.rows.slice(0, 3).map(({ id, title, detail, tag }) => (
            <li key={id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5">
              <div className="min-w-0"><p className="break-words text-sm font-medium">{title}</p><p className="mt-0.5 break-words text-xs text-muted-foreground">{detail}</p></div>
              {tag && <span className="rounded-full bg-muted px-2.5 py-1 text-xs text-muted-foreground">{tag}</span>}
            </li>
          ))}
        </ul> : <p className="px-4 py-5 text-sm text-muted-foreground sm:px-5">{overview.empty}</p>}
      </Card>
    </div>
  );
}
