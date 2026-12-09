"use server";

import { getDemoAccount } from "@/features/auth/session";
import { hasValidCoordinates, type HospitalAddressMatch } from "./location-types";

type SearchRow = {
  display_name?: unknown;
  lat?: unknown;
  lon?: unknown;
  address?: Record<string, unknown>;
};

export async function findHospitalAddress(search: string): Promise<{ results: HospitalAddressMatch[]; message?: string }> {
  if ((await getDemoAccount())?.role !== "Super Admin") return { results: [], message: "Sign in as Super Admin to look up an address." };
  const q = typeof search === "string" ? search.trim() : "";
  if (q.length < 4 || q.length > 180) return { results: [], message: "Enter a hospital name or address between 4 and 180 characters." };
  const endpoint = process.env.MEDLIFY_GEOCODER_URL;
  if (!endpoint) return { results: [], message: "Address search is unavailable in this environment. Enter the address below or capture its coordinates." };

  try {
    const url = new URL(endpoint);
    if (url.hostname === "nominatim.openstreetmap.org") return { results: [], message: "Configure a private address search provider." };
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("limit", "5");
    url.searchParams.set("q", q);
    const response = await fetch(url, { signal: AbortSignal.timeout(5000), headers: { Accept: "application/json" }, redirect: "error" });
    if (!response.ok) throw new Error("Lookup failed");
    const rows: SearchRow[] = await response.json();
    const text = (value: unknown) => typeof value === "string" ? value : "";
    return {
      results: rows.slice(0, 5).flatMap((row) => {
        if (typeof row.display_name !== "string") return [];
        const address = row.address ?? {};
        const coordinates = {
          latitude: typeof row.lat === "number" || (typeof row.lat === "string" && row.lat.trim()) ? Number(row.lat) : NaN,
          longitude: typeof row.lon === "number" || (typeof row.lon === "string" && row.lon.trim()) ? Number(row.lon) : NaN,
        };
        return [{
          label: row.display_name,
          street: [text(address.house_number), text(address.road || address.pedestrian)].filter(Boolean).join(" "),
          city: text(address.city || address.town || address.village || address.municipality),
          postcode: text(address.postcode),
          country: text(address.country),
          coordinates: hasValidCoordinates(coordinates) ? coordinates : undefined,
        }];
      }),
    };
  } catch {
    return { results: [], message: "Address search is temporarily unavailable. You can still enter it manually." };
  }
}
