"use client";

import { Crosshair, MapPin, Search, X } from "lucide-react";
import { useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Spinner } from "@/components/ui/spinner";
import { findHospitalAddress } from "./location-actions";
import type { Coordinates, HospitalAddressMatch } from "./location-types";

export function LocationPicker({ coordinates, onSelect, onCoordinates }: {
  coordinates?: Coordinates;
  onSelect: (value: HospitalAddressMatch) => void;
  onCoordinates: (value: Coordinates | undefined) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<HospitalAddressMatch[]>([]);
  const [message, setMessage] = useState("");
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const coordinateRequest = useRef(0);

  async function search() {
    setSearching(true);
    setResults([]);
    setMessage("");
    try {
      const result = await findHospitalAddress(query);
      setResults(result.results);
      setMessage(result.message ?? (result.results.length ? "" : "No matching addresses. Try adding the city or postal code."));
    } catch {
      setMessage("Address search is temporarily unavailable. Enter the address manually.");
    } finally {
      setSearching(false);
    }
  }

  function locate() {
    if (!navigator.geolocation) {
      setMessage("Your browser does not support device location. Enter the address manually.");
      return;
    }
    const request = ++coordinateRequest.current;
    setLocating(true);
    setMessage("");
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (request !== coordinateRequest.current) return;
      onCoordinates({ latitude: Number(coords.latitude.toFixed(6)), longitude: Number(coords.longitude.toFixed(6)) });
      setLocating(false);
      setMessage("Coordinates added. Confirm that the street address below matches the hospital.");
    }, () => {
      if (request !== coordinateRequest.current) return;
      setLocating(false);
      setMessage("Location is unavailable. Check browser permission or enter the address manually.");
    }, { timeout: 10000 });
  }

  return (
    <div className="space-y-3 rounded-lg border border-border bg-background p-3 sm:col-span-2">
      <label className="grid gap-1.5 text-sm font-semibold">
        <span className="flex items-center gap-2"><MapPin className="size-4 text-primary" aria-hidden="true" /> Find the hospital address</span>
        <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} maxLength={180} placeholder="Hospital name, street, or postal code" onKeyDown={(event) => {
          if (event.key !== "Enter") return;
          event.preventDefault();
          if (!searching && query.trim().length >= 4) void search();
        }} />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" disabled={searching || query.trim().length < 4} onClick={() => void search()}>{searching ? <Spinner size="sm" label="Searching addresses" /> : <Search />} Search address</Button>
        <Button type="button" variant="ghost" size="sm" disabled={locating} onClick={locate}><Crosshair /> {locating ? "Locating…" : "Use device location"}</Button>
      </div>
      {message && <p role="status" className="text-xs text-muted-foreground">{message}</p>}
      {results.length > 0 && <ul className="divide-y divide-border rounded-md border border-border bg-card">
        {results.map((result, index) => (
          <li key={`${result.label}-${index}`}>
            <button type="button" className="w-full px-3 py-2 text-left text-sm hover:bg-muted focus-visible:outline focus-visible:outline-2" onClick={() => {
              coordinateRequest.current++;
              setLocating(false);
              onSelect(result);
              setResults([]);
              setMessage("Address filled. You can edit the fields below.");
            }}>{result.label}</button>
          </li>
        ))}
        <li className="px-3 py-2 text-xs text-muted-foreground"><a className="underline" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">© OpenStreetMap contributors</a></li>
      </ul>}
      {coordinates && <div className="flex flex-wrap items-center gap-2 text-xs">
        <a className="font-mono underline" target="_blank" rel="noreferrer" href={`https://www.openstreetmap.org/?mlat=${coordinates.latitude}&mlon=${coordinates.longitude}#map=16/${coordinates.latitude}/${coordinates.longitude}`}>{coordinates.latitude}, {coordinates.longitude}</a>
        <Button type="button" size="sm" variant="ghost" aria-label="Remove coordinates" onClick={() => onCoordinates(undefined)}><X /></Button>
      </div>}
    </div>
  );
}
