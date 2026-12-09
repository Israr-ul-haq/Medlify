import type { ColorMode } from "@/lib/color-mode";
import type { Coordinates } from "./location-types";
import type { OperatingHours } from "./operating-hours";

export const portalRoles = ["Hospital Admin", "Doctor", "Pharmacist", "Care Coordinator", "Patient"] as const;
export type PortalRole = (typeof portalRoles)[number];

export const portalLoaderLabels = {
  skeleton: "Skeleton",
  ring: "Ring spinner",
  dots: "Dots spinner",
  pulse: "Pulse",
} as const;
export type PortalLoaderStyle = keyof typeof portalLoaderLabels;

export function isPortalLoaderStyle(value: string): value is PortalLoaderStyle {
  return Object.prototype.hasOwnProperty.call(portalLoaderLabels, value);
}

export type Theme = {
  primary: string;
  surface: string;
  sidebar: string;
  layout: "sidebar" | "top";
  density: "comfortable" | "compact";
  logo: string;
  loader?: PortalLoaderStyle;
  colorMode?: ColorMode;
};

export type PortalSettings = {
  welcome: string;
  supportEmail: string;
  showSupport: boolean;
};

export const defaultPortalSettings: PortalSettings = {
  welcome: "",
  supportEmail: "",
  showSupport: true,
};

export type Hospital = {
  id: string;
  name: string;
  legalName: string;
  facility: string;
  address: string;
  city: string;
  postalCode: string;
  country: string;
  timezone: string;
  language: string;
  phone: string;
  email: string;
  website: string;
  hours: string;
  operatingHours?: OperatingHours;
  coordinates?: Coordinates;
  adminName: string;
  adminEmail: string;
  registration: string;
  additionalLocations: string;
  mode: "Standalone" | "Integrated";
  status: "Active" | "Onboarding";
  theme: Theme;
  draft?: Theme;
  publishedAt?: string;
  requestedDomain?: string;
  billingPlanIds?: string[];
  portalSettings?: PortalSettings;
};

export const defaultTheme: Theme = {
  primary: "#125a52",
  surface: "#f7f8fa",
  sidebar: "#ffffff",
  layout: "sidebar",
  density: "comfortable",
  logo: "",
  loader: "skeleton",
  colorMode: "light",
};

export const emptyProfile = {
  name: "", legalName: "", facility: "Hospital", address: "", city: "", postalCode: "",
  country: "Ireland", timezone: "Europe/Dublin", language: "English", phone: "", email: "",
  website: "", hours: "", adminName: "", adminEmail: "", registration: "", additionalLocations: "",
};

export const initialHospitals: Hospital[] = [
  {
    ...emptyProfile,
    id: "ashford",
    name: "Ashford Medical Centre",
    legalName: "Ashford Medical Centre Ltd",
    facility: "Outpatient clinic",
    city: "Dublin",
    adminName: "Avery Walsh",
    adminEmail: "admin@ashford.example",
    mode: "Standalone",
    status: "Active",
    theme: { ...defaultTheme },
  },
  {
    ...emptyProfile,
    id: "northbank",
    name: "Northbank Hospital",
    city: "Amsterdam",
    country: "Netherlands",
    timezone: "Europe/Amsterdam",
    adminName: "Robin de Boer",
    adminEmail: "admin@northbank.example",
    mode: "Integrated",
    status: "Onboarding",
    theme: { ...defaultTheme, primary: "#394b92", surface: "#f5f6fc", layout: "top" },
  },
];

export function foreground(hex: string) {
  const rgb = [1, 3, 5].map((index) => parseInt(hex.slice(index, index + 2), 16) / 255);
  const [red, green, blue] = rgb.map((channel) =>
    channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
  );
  const luminance = red * 0.2126 + green * 0.7152 + blue * 0.0722;
  return luminance > 0.179 ? "#000000" : "#ffffff";
}
