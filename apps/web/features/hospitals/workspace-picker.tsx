import { Building2, ClipboardList, HeartPulse, Pill, ShieldCheck, Stethoscope } from "lucide-react";

import { OptionPicker } from "@/components/ui/option-picker";
import { portalRoles, type Hospital, type PortalRole } from "./model";

const roleDetails = {
  "Hospital Admin": { icon: ShieldCheck, description: "Workspace, staff, and patient enrollment" },
  Doctor: { icon: Stethoscope, description: "Care plans and appointments" },
  Pharmacist: { icon: Pill, description: "Prescriptions and dispensing" },
  "Care Coordinator": { icon: ClipboardList, description: "Follow-ups and appointments" },
  Patient: { icon: HeartPulse, description: "Daily care and appointments" },
};

export function WorkspacePicker({ hospitals, hospitalId, role, onHospitalChange, onRoleChange }: {
  hospitals: Hospital[];
  hospitalId: string;
  role: PortalRole;
  onHospitalChange: (id: string) => void;
  onRoleChange: (role: PortalRole) => void;
}) {
  return (
    <div className="grid max-w-2xl gap-3 sm:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
      <OptionPicker
        label="Workspace"
        value={hospitalId}
        options={hospitals.map((hospital) => ({
          value: hospital.id,
          name: hospital.name,
          description: [hospital.city, hospital.country].filter(Boolean).join(", ") || hospital.facility,
          icon: Building2,
          accent: hospital.theme.primary,
        }))}
        onChange={onHospitalChange}
      />
      <OptionPicker
        label="Portal role"
        value={role}
        options={portalRoles.map((name) => ({ value: name, name, ...roleDetails[name] }))}
        onChange={onRoleChange}
      />
    </div>
  );
}
