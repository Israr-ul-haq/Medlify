import type { CSSProperties, ReactNode } from "react";

import { Card } from "@/components/ui/card";
import { foreground } from "@/features/hospitals/model";
import { LoginBrand, type LoginBranding } from "./login-brand";

export function AuthLayout({ hospital, children }: { hospital?: LoginBranding; children: ReactNode }) {
  const theme = hospital ? {
    "--primary": hospital.theme.primary,
    "--primary-foreground": foreground(hospital.theme.primary),
  } as CSSProperties : undefined;

  return (
    <main data-color-mode={hospital ? hospital.theme.colorMode ?? "light" : undefined} style={theme} className="grid min-h-dvh bg-background text-foreground lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
      <LoginBrand hospital={hospital} />
      <div className="grid items-center px-5 py-9 sm:px-10">
        <Card className="ui-enter mx-auto w-full max-w-md p-6 sm:p-8">{children}</Card>
      </div>
    </main>
  );
}
