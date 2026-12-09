import { portalRoles, type PortalRole } from "@/features/hospitals/model";

export type DemoAccount = { id: string; role: PortalRole; hospitalId: string };
export type SuperAdminAccount = { id: string; email: string; role: "Super Admin" };

export function hospitalDemoAccounts(hospitalId: string): DemoAccount[] {
  return portalRoles.map((role) => ({ id: `${hospitalId}-${role.toLowerCase().replaceAll(" ", "-")}`, role, hospitalId }));
}

export function lookupDemoAccount(id: string | undefined, hospitalIds: string[]) {
  return hospitalIds.flatMap(hospitalDemoAccounts).find((account) => account.id === id);
}

export function accountHome(account: DemoAccount | SuperAdminAccount) {
  return account.role === "Super Admin" ? "/" : "/workspace";
}
