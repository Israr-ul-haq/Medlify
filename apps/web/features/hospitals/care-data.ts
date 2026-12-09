"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type Patient = { id: string; name: string };
export type StaffInvite = { id: string; name: string; email: string; role: string };
export type CarePlan = { id: string; patientId: string; medicine: string; time: string; instructions: string; diet: string; published: boolean; quantity: number; dose: "Taken" | "Skipped" | null; doseAt?: string; doseFromStock?: boolean; doseHistory?: { date: string; status: "Taken" | "Skipped"; time: string }[]; pickups?: { quantity: number; timestamp: string }[] };
export type Appointment = { id: string; patientId: string; day: string; time: string; location: string };
export type Reading = { id: string; patientId: string; kind: "Blood pressure" | "Glucose"; value: string; unit?: string; takenAt: string };

export type CareData = {
  patients: Patient[];
  staff: StaffInvite[];
  plans: CarePlan[];
  appointments: Appointment[];
  readings: Reading[];
  followUp: Record<string, "Claimed" | "Resolved">;
};

export function demoCareData(hospitalId: string): CareData {
  const seeded = hospitalId === "ashford" || hospitalId === "northbank";
  const patient = { id: "demo-patient", name: hospitalId === "ashford" ? "Jamie Morgan" : "Alex Vermeer" };
  const future = new Date();
  future.setDate(future.getDate() + 14);
  const day = dateKey(future);
  return {
    patients: seeded ? [patient] : [],
    staff: [],
    plans: seeded ? [{ id: "demo-plan", patientId: patient.id, medicine: "Demo medication", time: "09:00", instructions: "Record your scheduled dose in Today.", diet: "Your care team can add meal instructions here.", published: true, quantity: 7, dose: null }] : [],
    appointments: seeded ? [{ id: "demo-visit", patientId: patient.id, day, time: "10:30", location: "Outpatient clinic" }] : [],
    readings: [],
    followUp: {},
  };
}

export function useCareData(hospitalId: string, enabled = true) {
  const client = useQueryClient();
  const key = ["hospital", hospitalId, "care-demo"] as const;
  const storageKey = `medlify-care-demo-v1:${hospitalId}`;

  function read(): CareData {
    const stored = localStorage.getItem(storageKey);
    return stored ? JSON.parse(stored) as CareData : demoCareData(hospitalId);
  }

  const query = useQuery({ queryKey: key, queryFn: read, enabled });
  const mutation = useMutation({
    mutationKey: key,
    scope: { id: storageKey },
    mutationFn: async (update: (current: CareData) => CareData) => {
      const next = update(read());
      localStorage.setItem(storageKey, JSON.stringify(next));
      return next;
    },
    onSuccess: (next) => client.setQueryData(key, next),
  });

  return { query, mutation };
}

export function projectedShortfalls(data: CareData, today: string) {
  return data.plans.flatMap((plan) => {
    if (!plan.published) return [];
    const visit = data.appointments
      .filter((item) => item.patientId === plan.patientId && item.day >= today)
      .sort((a, b) => `${a.day}T${a.time}`.localeCompare(`${b.day}T${b.time}`))[0];
    if (!visit) return [];
    const start = Date.parse(`${today}T00:00:00Z`);
    const end = Date.parse(`${visit.day}T00:00:00Z`);
    const days = Math.round((end - start) / 86_400_000);
    const confirmedToday = plan.doseAt?.slice(0, 10) === today && plan.dose !== null;
    const due = days + Number(plan.time < visit.time) - Number(confirmedToday);
    const uncovered = Math.max(0, due - plan.quantity);
    return uncovered ? [{ plan, visit, uncovered }] : [];
  });
}

export function dateKey(value = new Date()) {
  return [value.getFullYear(), String(value.getMonth() + 1).padStart(2, "0"), String(value.getDate()).padStart(2, "0")].join("-");
}
