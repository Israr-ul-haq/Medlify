"use client";

import { CalendarDays, Clock3, Plus, X } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";

export const weekDays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;
type Day = (typeof weekDays)[number];
type Period = { opens: string; closes: string };

export type OperatingHours = {
  mode: "weekly" | "always";
  days: Partial<Record<Day, Period>>;
  closures: string[];
};

export function hoursSummary(schedule: OperatingHours) {
  const weekly = schedule.mode === "always" ? "Open 24/7" : weekDays.flatMap((day) => {
    const period = schedule.days[day];
    return period ? [`${day.slice(0, 3)} ${period.opens}–${period.closes}${period.closes < period.opens ? " (next day)" : ""}`] : [];
  }).join("; ");
  const closures = schedule.closures.length ? `Closed on ${schedule.closures.join(", ")}` : "";
  return [weekly, closures].filter(Boolean).join(". ");
}

export function OperatingHoursFields({ schedule, legacy, onChange }: {
  schedule?: OperatingHours;
  legacy: string;
  onChange: (value: OperatingHours | undefined) => void;
}) {
  const [closures, setClosures] = useState(() => (schedule?.closures ?? []).map((date, index) => ({ id: `saved-${index}`, date })));
  const mode = schedule?.mode ?? (legacy ? "legacy" : "unset");
  const days = schedule?.days ?? {};

  function changeClosures(rows: typeof closures) {
    setClosures(rows);
    if (schedule) onChange({ ...schedule, closures: rows.map(({ date }) => date).filter(Boolean).sort() });
  }

  return (
    <div className="grid gap-4">
      <label className="grid max-w-xs gap-1.5 text-sm font-medium">
        Schedule type
        <Select value={mode} onChange={(event) => {
          const next = event.target.value;
          onChange(next === "weekly" || next === "always" ? { mode: next, days, closures: closures.map(({ date }) => date).filter(Boolean).sort() } : undefined);
        }}>
          <option value={legacy ? "legacy" : "unset"}>{legacy ? "Keep existing hours" : "Set later"}</option>
          <option value="weekly">Weekly schedule</option>
          <option value="always">Open 24/7</option>
        </Select>
      </label>
      {mode === "legacy" && <p className="text-sm text-muted-foreground">{legacy}</p>}
      {schedule?.mode === "weekly" && (
        <div className="divide-y divide-border rounded-lg border border-border">
          {weekDays.map((day) => {
            const period = days[day];
            return (
              <div key={day} className="grid items-center gap-2 p-2.5 sm:grid-cols-[minmax(7rem,0.7fr)_1fr_1fr]">
                <label className="flex items-center gap-2 text-sm font-medium">
                  <input type="checkbox" className="size-4 accent-primary" checked={Boolean(period)} onChange={(event) => {
                    const updated = { ...days };
                    if (event.target.checked) updated[day] = { opens: "09:00", closes: "17:00" };
                    else delete updated[day];
                    onChange({ ...schedule, days: updated });
                  }} />
                  {day}
                </label>
                {period ? (["opens", "closes"] as const).map((key) => (
                  <label key={key} className="grid gap-1 text-xs text-muted-foreground">
                    <span>{key === "opens" ? "Opens" : period.closes < period.opens ? "Closes next day" : "Closes"}</span>
                    <Input type="time" aria-label={`${day} ${key}`} required value={period[key]} onChange={(event) => onChange({ ...schedule, days: { ...days, [day]: { ...period, [key]: event.target.value } } })} />
                  </label>
                )) : <span className="text-sm text-muted-foreground sm:col-span-2">Closed</span>}
              </div>
            );
          })}
        </div>
      )}
      {schedule && (
        <div className="space-y-2">
          <p className="flex items-center gap-2 text-sm font-semibold"><CalendarDays className="size-4 text-primary" aria-hidden="true" /> Closure dates</p>
          {closures.map(({ date, id }, index) => (
            <div key={id} className="flex items-center gap-2">
              <Input type="date" className="max-w-xs" required aria-label={`Closure date ${index + 1}`} value={date}
                ref={(input) => input?.setCustomValidity(date && closures.some((row) => row.id !== id && row.date === date) ? "This date is already listed." : "")}
                onChange={(event) => changeClosures(closures.map((row) => row.id === id ? { ...row, date: event.target.value } : row))} />
              <Button type="button" variant="ghost" size="icon" aria-label={`Remove closure date ${index + 1}`} onClick={() => changeClosures(closures.filter((row) => row.id !== id))}><X /></Button>
            </div>
          ))}
          {closures.length < 20 && <Button type="button" variant="outline" size="sm" onClick={() => changeClosures([...closures, { id: crypto.randomUUID(), date: "" }])}><Plus /> Add closure date</Button>}
        </div>
      )}
    </div>
  );
}

export function HoursIcon() {
  return <Clock3 aria-hidden="true" className="size-4 text-primary" />;
}
