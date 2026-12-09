import "server-only";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { resourceForRole } from "@/features/billing/model";
import { billingPath, hospitalBillingAccess } from "@/features/billing/store";
import { listHospitals } from "@/features/hospitals/registry";
import { adminPlatformApi } from "@/lib/platform-api";
import { customDomainHospital } from "./domains";
import { lookupDemoAccount, type SuperAdminAccount } from "./accounts";

export const demoSessionCookie = "medlify_demo_account";
export const superAdminSessionCookie = "medlify_super_admin_session";
export const superAdminSessionPath = "/super-admin/session";

export async function getSuperAdminSession() {
  const token = (await cookies()).get(superAdminSessionCookie)?.value;
  if (!token || await customDomainHospital()) return undefined;
  try {
    const account = await adminPlatformApi(token).get<SuperAdminAccount>(superAdminSessionPath);
    if (account.role === "Super Admin") return { account, token };
  } catch {
    // Treat expired, revoked, and unverifiable tokens as signed out.
  }
}

export async function getDemoAccount() {
  const superAdmin = await getSuperAdminSession();
  if (superAdmin) return superAdmin.account;

  const cookieStore = await cookies();
  const id = cookieStore.get(demoSessionCookie)?.value;
  if (!id || id === "super-admin") return undefined;
  const domain = await customDomainHospital();
  const account = lookupDemoAccount(id, (await listHospitals()).map((hospital) => hospital.id));
  if (domain && account?.hospitalId !== domain) return undefined;
  return account;
}

export async function requireDemoAccount() {
  const account = await getDemoAccount();
  if (!account) redirect("/login");
  if (account.role !== "Super Admin") {
    const access = await hospitalBillingAccess(account.hospitalId);
    if (!access.allowed) redirect(billingPath(account.hospitalId));
    if (access.capacity?.[resourceForRole[account.role]] === 0) redirect(`${billingPath(account.hospitalId)}&status=role-limit`);
  }
  return account;
}
