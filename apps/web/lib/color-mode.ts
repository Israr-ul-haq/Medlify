"use client";

import { useSyncExternalStore } from "react";

export type ColorMode = "light" | "dark";

const preferenceEvent = "medlify:color-mode-change";
const temporaryPreferences = new Map<string, ColorMode>();

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(preferenceEvent, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(preferenceEvent, onChange);
  };
}

export function useColorMode(scope: string, fallback: ColorMode = "light") {
  const key = `medlify-color-mode:${scope}`;

  function read(): ColorMode {
    let saved: string | null | undefined = temporaryPreferences.get(key);
    try {
      saved ??= window.localStorage.getItem(key);
    } catch {
      // Use the session preference when browser storage is unavailable.
    }
    return saved === "light" || saved === "dark" ? saved : fallback;
  }

  const mode = useSyncExternalStore(subscribe, read, () => fallback);

  function setMode(next: ColorMode) {
    try {
      window.localStorage.setItem(key, next);
      temporaryPreferences.delete(key);
    } catch {
      temporaryPreferences.set(key, next);
    }
    window.dispatchEvent(new Event(preferenceEvent));
  }

  return { mode, setMode };
}
