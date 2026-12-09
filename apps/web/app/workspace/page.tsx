import { redirect } from "next/navigation";

import { hospitalBillingAccess } from "@/features/billing/store";
import { requireDemoAccount } from "@/features/auth/session";
import { findHospital } from "@/features/hospitals/registry";
import { SignedInWorkspace } from "@/features/hospitals/signed-in-workspace";

export const metadata = { title: "Hospital workspace | Medlify" };

export default async function WorkspacePage({ searchParams }: { searchParams: Promise<{ section?: string }> }) {
  const account = await requireDemoAccount();
  if (account.role === "Super Admin") redirect("/");
  const [{ section }, hospital, billing] = await Promise.all([searchParams, findHospital(account.hospitalId), hospitalBillingAccess(account.hospitalId)]);
  return <SignedInWorkspace key={`${account.id}:${section ?? ""}`} accountId={account.id} hospitalId={account.hospitalId} role={account.role} hospital={hospital ? { ...hospital, draft: undefined, ...(account.role === "Hospital Admin" ? {} : { adminName: "", adminEmail: "" }) } : undefined} capacity={billing.capacity} initialSection={typeof section === "string" ? section : undefined} />;
}
