import type { ReactNode } from "react";

import { configuredDomains } from "@/features/auth/domains";
import { listBillingPlans } from "@/features/billing/store";
import { HospitalPortal, type PlatformPage } from "./portal";

export async function PortalPage({ initialView = "list", page, children }: {
  initialView?: "list" | "admin" | "dashboard" | "new";
  page?: PlatformPage;
  children?: ReactNode;
}) {
  const plans = !page && initialView !== "admin" ? await listBillingPlans() : [];
  return <HospitalPortal initialView={initialView} activeDomains={configuredDomains()} plans={plans} page={page}>{children}</HospitalPortal>;
}
