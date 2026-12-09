import type { CSSProperties } from "react";
import type { Hospital } from "@/features/hospitals/model";
import { cn } from "@/lib/utils";

export type LoginBranding = { name: string; id: string; theme: Pick<Hospital["theme"], "primary" | "logo" | "colorMode"> };

export function LoginBrand({ hospital, compact = false }: { hospital?: LoginBranding; compact?: boolean }) {
  return (
    <div
      style={hospital ? { "--login-brand": hospital.theme.primary } as CSSProperties : undefined}
      className={cn("login-brand relative flex flex-col justify-between overflow-hidden px-6 py-8 text-white", compact ? "min-h-44 rounded-lg" : "min-h-48 sm:px-12 lg:min-h-dvh lg:px-15 lg:py-14")}
    >
      <div className="relative z-10 flex items-center gap-3">
        {hospital?.theme.logo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={hospital.theme.logo} alt="" className="size-12 shrink-0 rounded-lg bg-white object-contain p-1" />
        ) : hospital ? (
          <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-lg border border-white/35 bg-white/10 text-lg font-semibold">
            {hospital.name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase()}
          </span>
        ) : <span className="medlify-mark" aria-hidden="true"><i /><i /><i /><i /></span>}
        <span className="min-w-0 break-words text-xl font-semibold tracking-tight">{hospital?.name ?? "Medlify"}</span>
      </div>
      <p className={cn("relative z-10 mt-8 max-w-md", compact ? "font-serif text-3xl tracking-tight" : "portal-title lg:mb-16")}>
        {hospital ? "Hospital portal" : "Your care workspace"}
      </p>
    </div>
  );
}
