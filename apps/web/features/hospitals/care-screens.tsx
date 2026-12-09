"use client";

import { planResources, type Capacity, type Resource } from "@/features/billing/model";
import { useState, type FormEvent, type ReactNode } from "react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { HospitalPortalLoader } from "./dashboard-skeleton";
import { dateKey, projectedShortfalls, useCareData, type Appointment, type CareData, type CarePlan } from "./care-data";
import type { Hospital, Theme } from "./model";
import type { ColorMode } from "@/lib/color-mode";

export type CareSection = "Staff" | "Patient enrollment" | "Care plans" | "Appointments" | "Dispensing" | "Follow-ups" | "Today" | "Readings" | "Diet plan" | "Care instructions";

const staffResources: Record<string, Resource> = { Doctor: "doctors", Pharmacist: "pharmacy", "Care Coordinator": "coordinators", "Hospital Admin": "admins" };

class SeatLimitError extends Error {}

export function isCareSection(section: string): section is CareSection {
  return ["Staff", "Patient enrollment", "Care plans", "Appointments", "Dispensing", "Follow-ups", "Today", "Readings", "Diet plan", "Care instructions"].includes(section);
}

export function CareScreen({ hospital, section, patientView, appearance, mode, narrow, selectedPatient, onPatientChange, capacity }: {
  hospital: Hospital;
  section: CareSection;
  patientView: boolean;
  appearance: Theme;
  mode: ColorMode;
  narrow: boolean;
  selectedPatient: string;
  onPatientChange?: (id: string) => void;
  capacity?: Capacity;
}) {
  const { query, mutation } = useCareData(hospital.id);
  const [notice, setNotice] = useState("");
  if (query.isError) return <p role="alert" className="mt-5 text-sm">Could not load the demo records. Reload this page to retry.</p>;
  if (!query.data) return <div className="mt-4"><HospitalPortalLoader theme={appearance} mode={mode} narrow={narrow} /></div>;

  const data = query.data;
  const selected = data.patients.find((patient) => patient.id === selectedPatient);
  const examplePatient = patientView && !onPatientChange ? selected : selected ?? data.patients[0];
  const patientPlans = data.plans.filter((item) => item.published && item.patientId === examplePatient?.id);
  const name = (id: string) => data.patients.find((item) => item.id === id)?.name ?? "Patient";
  const saving = mutation.isPending;
  const today = dateKey();

  async function save(update: (current: CareData) => CareData, message: string) {
    setNotice("");
    try {
      await mutation.mutateAsync(update);
      setNotice(message);
      return true;
    } catch (error) {
      setNotice((error instanceof SeatLimitError || (error instanceof Error && error.message === "This email is already invited.")) ? error.message : "Changes could not be saved in this browser.");
      return false;
    }
  }

  function form(write: (fields: FormData, current: CareData) => CareData, message: string) {
    return async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      const target = event.currentTarget;
      const fields = new FormData(target);
      if (await save((current) => write(fields, current), message)) target.reset();
    };
  }

  function text(fields: FormData, key: string) {
    return String(fields.get(key) ?? "").trim();
  }

  function staffCount(current: CareData, role: string) {
    return current.staff.filter((item) => item.role === role).length + Number(role === "Hospital Admin");
  }

  function enforceCapacity(resource: Resource, occupied: number) {
    const limit = capacity?.[resource];
    if (typeof limit === "number" && occupied >= limit) {
      const label = planResources.find(({ id }) => id === resource)?.label ?? resource;
      throw new SeatLimitError(`${label}: the plan limit of ${limit} has been reached.`);
    }
  }

  function newPlan(fields: FormData, current: CareData): CareData {
    const plan: CarePlan = {
      id: crypto.randomUUID(), patientId: text(fields, "patient"), medicine: text(fields, "medicine"),
      time: text(fields, "time"), instructions: text(fields, "instruction"), diet: text(fields, "diet"),
      published: false, quantity: 0, dose: null,
    };
    return { ...current, plans: [...current.plans, plan] };
  }

  function newVisit(fields: FormData, current: CareData): CareData {
    const id = text(fields, "visit");
    const visit: Appointment = { id: id || crypto.randomUUID(), patientId: text(fields, "patient"), day: text(fields, "date"), time: text(fields, "time"), location: text(fields, "location") };
    const appointments = id ? current.appointments.map((item) => item.id === id ? visit : item) : [...current.appointments, visit];
    return { ...current, appointments };
  }

  function report(planId: string, dose: "Taken" | "Skipped") {
    void save((current) => ({
      ...current,
      plans: current.plans.map((plan) => {
        if (plan.id !== planId) return plan;
        const correctedStock = plan.quantity + Number(plan.doseAt?.slice(0, 10) === today && plan.doseFromStock === true);
        const doseFromStock = dose === "Taken" && correctedStock > 0;
        const quantity = correctedStock - Number(doseFromStock);
        const time = new Date().toTimeString().slice(0, 8);
        const doseHistory = [{ date: today, status: dose, time }, ...(plan.doseHistory ?? []).filter((event) => event.date !== today)];
        return { ...plan, dose, quantity, doseFromStock, doseAt: `${today}T${time}`, doseHistory };
      }),
    }), `Dose marked ${dose.toLowerCase()}.`);
  }

  let content: ReactNode;
  switch (section) {
    case "Staff":
      content = <>
        <Panel title="Staff and invitations">
          {hospital.adminName && <Row title={hospital.adminName} detail={hospital.adminEmail} status="Hospital Admin" />}
          {data.staff.map((item) => <Row key={item.id} title={item.name} detail={item.email} status={`${item.role} · Invited`} />)}
          {!hospital.adminName && !data.staff.length && <Empty>No staff invitations yet.</Empty>}
        </Panel>
        <Panel title="Invite staff">
          {capacity && <dl className="mb-3 grid gap-2 rounded-lg bg-muted p-3 text-xs sm:grid-cols-2">
            {Object.entries(staffResources).map(([role, resource]) => (
              <div key={role}><dt className="font-semibold">{role}</dt><dd className="text-muted-foreground">{staffCount(data, role)} assigned · {capacity[resource] ?? "Unlimited"}</dd></div>
            ))}
          </dl>}
          <form className="care-form" onSubmit={form((fields, current) => {
            const email = text(fields, "email");
            const role = text(fields, "role");
            const resource = staffResources[role];
            if (resource) enforceCapacity(resource, staffCount(current, role));
            if (current.staff.some((item) => item.email.toLowerCase() === email.toLowerCase())) throw new Error("This email is already invited.");
            return { ...current, staff: [...current.staff, { id: crypto.randomUUID(), name: text(fields, "name"), email, role }] };
          }, "Demo invitation recorded.")}>
            <Field label="Name" name="name" /><Field label="Email" name="email" type="email" />
            <label className="care-field">Role<Select name="role">{Object.keys(staffResources).map((role) => <option key={role}>{role}</option>)}</Select></label>
            <Button disabled={saving}>Record invitation</Button>
          </form>
        </Panel>
      </>;
      break;
    case "Patient enrollment":
      content = <>
        <Panel title="Enrolled patients">{data.patients.length ? data.patients.map((patient) => <Row key={patient.id} title={patient.name} status="Enrolled" />) : <Empty>No patients enrolled.</Empty>}</Panel>
        <Panel title="Enroll a demo patient">
          {capacity && <p className="mb-3 text-sm text-muted-foreground">{data.patients.length} enrolled · {capacity.patients ?? "Unlimited"}</p>}
          <form className="care-form" onSubmit={form((fields, current) => {
            enforceCapacity("patients", current.patients.length);
            return { ...current, patients: [...current.patients, { id: crypto.randomUUID(), name: text(fields, "name") }] };
          }, "Demo patient enrolled.")}>
            <Field label="Patient name" name="name" /><Button disabled={saving}>Enroll patient</Button>
          </form>
        </Panel>
      </>;
      break;
    case "Care plans":
      content = <>
        <Panel title="Patient care plans">
          {data.plans.length ? data.plans.map((plan) => (
            <div key={plan.id}>
              <Row title={plan.medicine} detail={`${name(plan.patientId)} · ${plan.time} · ${plan.instructions || "No instructions added"}`} status={plan.published ? (plan.doseAt?.slice(0, 10) === today ? plan.dose ?? "Unconfirmed" : "Unconfirmed today") : "Draft"}>
                {!plan.published && <Button size="sm" disabled={saving} onClick={() => void save((current) => ({ ...current, plans: current.plans.map((item) => item.id === plan.id ? { ...item, published: true } : item) }), "Care plan published.")}>Publish</Button>}
              </Row>
              {Boolean(plan.doseHistory?.length) && <details className="pb-3 text-sm"><summary className="cursor-pointer text-muted-foreground">Dose history</summary><ul className="mt-2 space-y-1">{plan.doseHistory?.map((dose) => <li key={dose.date}>{dose.date} · {dose.time} · {dose.status}</li>)}</ul></details>}
            </div>
          )) : <Empty>No plans yet.</Empty>}
        </Panel>
        <Panel title="Create a medication plan">
          {data.patients.length ? <form className="care-form" onSubmit={form(newPlan, "Care plan draft saved.")}>
            <PatientField data={data} /><Field label="Medication label" name="medicine" /><Field label="Daily time" name="time" type="time" />
            <Field label="Care instructions" name="instruction" required={false} /><Field label="Diet instructions" name="diet" required={false} />
            <Button disabled={saving}>Save draft</Button>
          </form> : <Empty>Enroll a patient in the Hospital Admin portal first.</Empty>}
        </Panel>
      </>;
      break;
    case "Appointments": {
      const visits = data.appointments.filter((visit) => !patientView || visit.patientId === examplePatient?.id);
      content = <>
        <Panel title="Booked visits">{visits.length ? visits.map((visit) => <Row key={visit.id} title={visit.location} detail={`${patientView ? "" : name(visit.patientId) + " · "}${visit.day} at ${visit.time}`} status="Booked" />) : <Empty>No booked visits.</Empty>}</Panel>
        {!patientView && data.patients.length > 0 && <Panel title="Book a visit">
          <form className="care-form" onSubmit={form(newVisit, "Appointment booked.")}>
            <PatientField data={data} /><Field label="Date" name="date" type="date" /><Field label="Time" name="time" type="time" /><Field label="Location" name="location" />
            <Button disabled={saving}>Book visit</Button>
          </form>
        </Panel>}
        {!patientView && visits.length > 0 && <Panel title="Reschedule a visit">
          {visits.map((visit) => <details key={visit.id} className="border-b border-border py-3 last:border-0">
            <summary className="cursor-pointer text-sm font-medium">{name(visit.patientId)} · {visit.day} at {visit.time}</summary>
            <form className="care-form mt-3" onSubmit={form(newVisit, "Appointment rescheduled.")}>
              <input type="hidden" name="visit" value={visit.id} /><input type="hidden" name="patient" value={visit.patientId} />
              <Field label="Date" name="date" type="date" value={visit.day} /><Field label="Time" name="time" type="time" value={visit.time} /><Field label="Location" name="location" value={visit.location} />
              <Button disabled={saving}>Save new time</Button>
            </form>
          </details>)}
        </Panel>}
      </>;
      break;
    }
    case "Dispensing": {
      const plans = data.plans.filter((plan) => plan.published);
      content = <>
        <Panel title="Medication supply">{plans.length ? plans.map((plan) => <Row key={plan.id} title={plan.medicine} detail={name(plan.patientId)} status={`${plan.quantity} units estimated`} />) : <Empty>No published plans to dispense.</Empty>}</Panel>
        {plans.some((plan) => plan.pickups?.length) && <Panel title="Pickup history">
          {plans.flatMap((plan) => (plan.pickups ?? []).map((pickup, index) => <Row key={`${plan.id}:${index}`} title={plan.medicine} detail={`${name(plan.patientId)} · ${new Date(pickup.timestamp).toLocaleString()}`} status={`${pickup.quantity} units`} />))}
        </Panel>}
        {plans.length > 0 && <Panel title="Record a pickup">
          <form className="care-form" onSubmit={form((fields, current) => {
            const quantity = Number(fields.get("quantity"));
            return { ...current, plans: current.plans.map((plan) => plan.id === text(fields, "plan") ? { ...plan, quantity: plan.quantity + quantity, pickups: [...(plan.pickups ?? []), { quantity, timestamp: new Date().toISOString() }] } : plan) };
          }, "Pickup recorded.")}>
            <label className="care-field">Medication<Select name="plan">{plans.map((plan) => <option key={plan.id} value={plan.id}>{name(plan.patientId)} · {plan.medicine}</option>)}</Select></label>
            <Field label="Quantity dispensed" name="quantity" type="number" min={1} />
            <Button disabled={saving}>Record pickup</Button>
          </form>
        </Panel>}
      </>;
      break;
    }
    case "Follow-ups": {
      const cases = projectedShortfalls(data, today);
      content = <Panel title="Supply follow-up queue">
        {cases.length ? cases.map(({ plan, visit, uncovered }) => {
          const status = data.followUp[plan.id];
          return <Row key={plan.id} title={name(plan.patientId)} detail={`${plan.medicine} · ${uncovered} projected uncovered doses before ${visit.day}`} status={status ?? "Open"}>
            {status !== "Resolved" && <Button size="sm" disabled={saving} onClick={() => void save((current) => ({ ...current, followUp: { ...current.followUp, [plan.id]: status === "Claimed" ? "Resolved" : "Claimed" } }), status === "Claimed" ? "Follow-up resolved." : "Follow-up claimed.")}>{status === "Claimed" ? "Resolve" : "Claim"}</Button>}
          </Row>;
        }) : <Empty>No projected supply gaps before booked visits.</Empty>}
      </Panel>;
      break;
    }
    case "Today":
      content = <Panel title={examplePatient ? `Daily schedule · ${examplePatient.name}` : "Daily schedule"}>
        {patientPlans.length ? patientPlans.map((plan) => {
          const dose = plan.doseAt?.slice(0, 10) === today ? plan.dose : null;
          return <Row key={plan.id} title={plan.medicine} detail={`Daily at ${plan.time} · ${plan.instructions || "Scheduled dose"}`} status={dose ?? "Unconfirmed"}>
            <Button size="sm" variant={dose === "Taken" ? "default" : "outline"} disabled={saving || dose === "Taken"} onClick={() => report(plan.id, "Taken")}>Taken</Button>
            <Button size="sm" variant={dose === "Skipped" ? "default" : "outline"} disabled={saving || dose === "Skipped"} onClick={() => report(plan.id, "Skipped")}>Skipped</Button>
          </Row>;
        }) : <Empty>No scheduled tasks.</Empty>}
      </Panel>;
      break;
    case "Readings": {
      const readings = data.readings.filter((item) => item.patientId === examplePatient?.id);
      content = <>
        <Panel title="Reading history">{readings.length ? readings.map((reading) => <Row key={reading.id} title={reading.kind} detail={reading.takenAt.replace("T", " at ")} status={`${reading.value}${reading.unit ? ` ${reading.unit}` : ""}`} />) : <Empty>No readings logged.</Empty>}</Panel>
        {patientView && examplePatient && <ReadingForm disabled={saving} onSave={form((fields, current) => {
          const kind = text(fields, "kind") === "Glucose" ? "Glucose" : "Blood pressure";
          const value = kind === "Glucose" ? text(fields, "glucose") : `${text(fields, "systolic")}/${text(fields, "diastolic")}`;
          return { ...current, readings: [{ id: crypto.randomUUID(), patientId: examplePatient.id, kind, value, unit: kind === "Glucose" ? text(fields, "unit") : "mmHg", takenAt: text(fields, "takenAt") }, ...current.readings] };
        }, "Reading logged.")} />}
      </>;
      break;
    }
    case "Diet plan":
    case "Care instructions": {
      const instructions = patientPlans.map((plan) => ({ ...plan, copy: section === "Diet plan" ? plan.diet : plan.instructions })).filter((plan) => plan.copy);
      content = <Panel title={section === "Diet plan" ? "Published meal instructions" : "Published plan instructions"}>
        {instructions.length ? instructions.map((plan) => <Row key={plan.id} title={plan.medicine} detail={plan.copy} />) : <Empty>No instructions published.</Empty>}
      </Panel>;
      break;
    }
  }

  return <div className="mt-5 grid gap-4">
    {onPatientChange && (patientView || section === "Readings") && examplePatient && data.patients.length > 1 && (
      <label className="care-field max-w-xs">Demo patient
        <Select value={examplePatient.id} onChange={(event) => onPatientChange?.(event.target.value)}>
          {data.patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.name}</option>)}
        </Select>
      </label>
    )}
    {content}{notice && <p role="status" className="text-sm font-medium">{notice}</p>}</div>;
}

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <Card><CardHeader><h3 className="font-semibold">{title}</h3></CardHeader><CardContent>{children}</CardContent></Card>;
}

function Empty({ children }: { children: ReactNode }) {
  return <p className="py-3 text-sm text-muted-foreground">{children}</p>;
}

function Row({ title, detail, status, children }: { title: string; detail?: string; status?: string; children?: ReactNode }) {
  return <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border py-3 last:border-0"><div className="min-w-0"><p className="break-words text-sm font-semibold">{title}</p>{detail && <p className="mt-0.5 break-words text-xs text-muted-foreground">{detail}</p>}</div><div className="flex flex-wrap items-center gap-2">{status && <Badge>{status}</Badge>}{children}</div></div>;
}

function Field({ label, name, type = "text", required = true, value, min, step }: { label: string; name: string; type?: string; required?: boolean; value?: string; min?: number; step?: number | "any" }) {
  return <label className="care-field">{label}<Input name={name} type={type} required={required} defaultValue={value} min={min} step={step} maxLength={type === "text" ? 300 : undefined} pattern={type === "text" ? ".*\\S.*" : undefined} /></label>;
}

function PatientField({ data }: { data: CareData }) {
  return <label className="care-field">Patient<Select name="patient" required>{data.patients.map((patient) => <option key={patient.id} value={patient.id}>{patient.name}</option>)}</Select></label>;
}

function ReadingForm({ disabled, onSave }: { disabled: boolean; onSave: (event: FormEvent<HTMLFormElement>) => void }) {
  const [kind, setKind] = useState("Blood pressure");

  return <Panel title="Log a reading">
    <form className="care-form" onSubmit={onSave}>
      <label className="care-field">Measurement<Select name="kind" value={kind} onChange={(event) => setKind(event.target.value)}><option>Blood pressure</option><option>Glucose</option></Select></label>
      {kind === "Glucose" ? <>
        <Field label="Glucose" name="glucose" type="number" min={0.1} step="any" />
        <label className="care-field">Unit<Select name="unit"><option>mg/dL</option><option>mmol/L</option></Select></label>
      </> : <><Field label="Systolic (mmHg)" name="systolic" type="number" min={1} /><Field label="Diastolic (mmHg)" name="diastolic" type="number" min={1} /></>}
      <Field label="Measured at" name="takenAt" type="datetime-local" /><Button disabled={disabled}>Save reading</Button>
    </form>
  </Panel>;
}
