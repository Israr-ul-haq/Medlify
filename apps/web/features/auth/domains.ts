import { headers } from "next/headers";

import { isHospitalHostname } from "./login-url";

export async function customDomainHospital() {
  const host = (await headers()).get("host")?.toLowerCase().replace(/:\d+$/, "").replace(/\.$/, "");
  if (!host) return undefined;
  return Object.entries(configuredDomains()).find(([name]) => name.toLowerCase() === host)?.[1];
}

export function configuredDomains(): Record<string, string> {
  const mapping: unknown = JSON.parse(process.env.MEDLIFY_HOSPITAL_DOMAINS || "{}");
  if (!mapping || typeof mapping !== "object" || Array.isArray(mapping)) throw new Error("MEDLIFY_HOSPITAL_DOMAINS must be a JSON object.");
  return Object.fromEntries(Object.entries(mapping).filter(([host, slug]) =>
    isHospitalHostname(host) &&
    typeof slug === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug),
  ));
}
