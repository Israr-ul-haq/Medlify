import { Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";
import type { ColorMode } from "@/lib/color-mode";

export function ModeToggle({ mode, onChange, label = "Switch color mode" }: {
  mode: ColorMode;
  onChange: (mode: ColorMode) => void;
  label?: string;
}) {
  const next = mode === "light" ? "dark" : "light";
  const title = `Switch to ${next} mode`;
  return (
    <Button type="button" role="switch" variant="outline" size="icon" aria-label={label} aria-checked={mode === "dark"} title={title} onClick={() => onChange(next)}>
      {mode === "light" ? <Moon aria-hidden="true" /> : <Sun aria-hidden="true" />}
    </Button>
  );
}
