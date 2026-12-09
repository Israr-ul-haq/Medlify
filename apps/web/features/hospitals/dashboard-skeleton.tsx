import type { CSSProperties } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import type { ColorMode } from "@/lib/color-mode";
import { cn } from "@/lib/utils";
import { foreground, type Theme } from "./model";

export function HospitalPortalLoader({ theme, narrow = false, mode = theme?.colorMode ?? "light" }: { theme?: Theme; narrow?: boolean; mode?: ColorMode }) {
  const variant = theme?.loader ?? "skeleton";
  const style = theme ? {
    "--hospital-surface": theme.surface,
    "--primary": theme.primary,
    "--hospital-surface-text": foreground(theme.surface),
  } as CSSProperties : undefined;

  if (variant !== "skeleton") {
    return (
      <div data-color-mode={mode} aria-busy="true" style={style} className="hospital-workspace grid min-h-52 place-items-center rounded-xl border border-border bg-background">
        <Spinner variant={variant} size="lg" label="Loading hospital workspace" className="rounded-lg bg-card p-3" />
      </div>
    );
  }
  const sidebar = theme?.layout !== "top" && !narrow;
  return (
    <section data-color-mode={mode} style={style} aria-busy="true" aria-label="Hospital workspace" className="hospital-workspace overflow-hidden rounded-xl border border-border bg-card">
      <p role="status" className="sr-only">Loading hospital workspace</p>
      <div className="flex items-center gap-3 border-b border-border px-4 py-3">
        <Skeleton className="size-9 shrink-0" />
        <div className="min-w-0 space-y-2">
          <Skeleton className="h-4 w-32 max-w-full" />
          <Skeleton className="h-3 w-20 max-w-full" />
        </div>
      </div>
      <div className={cn("grid", sidebar && "sm:grid-cols-[minmax(148px,22%)_1fr]")}>
        <div className={cn("space-y-4 border-b border-border p-4", sidebar && "sm:border-b-0 sm:border-r")}>
          <Skeleton className="h-6 w-28 max-w-full" />
          <Skeleton className="h-4 w-20 max-w-full" />
          <Skeleton className="hidden h-4 w-24 max-w-full sm:block" />
        </div>
        <div className="space-y-4 p-5 sm:p-6">
          <Skeleton className="h-7 w-36 max-w-full" />
          <Skeleton className="h-4 w-24 max-w-full" />
          <div className="mt-4 space-y-3 rounded-lg border border-border p-4">
            <Skeleton className="h-4 w-32 max-w-full" />
            <Skeleton className="h-4 w-full max-w-72" />
            <Skeleton className="h-4 w-3/4 max-w-52" />
          </div>
        </div>
      </div>
    </section>
  );
}
