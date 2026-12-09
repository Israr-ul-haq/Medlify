import { requireDemoAccount } from "@/features/auth/session";
import { PortalPage } from "@/features/hospitals/portal-page";
import { findHospital } from "@/features/hospitals/registry";
import { SignedInWorkspace } from "@/features/hospitals/signed-in-workspace";

export const dynamic = "force-dynamic";
export const metadata = { title: "My profile | Medlify" };

export default async function ProfilePage() {
  const account = await requireDemoAccount();
  if (account.role === "Super Admin") return <PortalPage initialView="admin" />;
  const hospital = await findHospital(account.hospitalId);
  return <SignedInWorkspace accountId={account.id} hospitalId={account.hospitalId} role={account.role} hospital={hospital ? { ...hospital, draft: undefined, ...(account.role === "Hospital Admin" ? {} : { adminName: "", adminEmail: "" }) } : undefined} profilePage />;
}
