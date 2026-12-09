import { Maximize, Minimize } from "lucide-react";

import { Button } from "@/components/ui/button";

export function FullViewToggle({ expanded, onToggle }: { expanded: boolean; onToggle: () => void }) {
  const Icon = expanded ? Minimize : Maximize;
  return (
    <Button type="button" variant="outline" size="sm" aria-label="Full view" aria-pressed={expanded} title={expanded ? "Exit full view" : "Full view"} onClick={onToggle}>
      <Icon aria-hidden="true" />
      <span className="hidden sm:inline">{expanded ? "Exit full view" : "Full view"}</span>
    </Button>
  );
}
