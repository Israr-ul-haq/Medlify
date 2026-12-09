"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { resourceForRole } from "@/features/billing/model";
import { billingPath, hospitalBillingAccess } from "@/features/billing/store";
import { listHospitals } from "@/features/hospitals/registry";
import { api, ApiRequestError } from "@/lib/api";
import { adminPlatformApi } from "@/lib/platform-api";
import { customDomainHospital } from "./domains";
import { brandedLoginPath } from "./login-url";
import { accountHome, lookupDemoAccount } from "./accounts";
import { demoSessionCookie, getDemoAccount, superAdminSessionCookie, superAdminSessionPath } from "./session";

export async function signIn(formData: FormData) {
  return startSession(undefined, formData);
}

export async function signInForHospital(hospitalId: string, formData: FormData) {
  return startSession(hospitalId, formData);
}

export async function signInSuperAdmin(formData: FormData) {
  if (await customDomainHospital()) redirect("/login");

  const email = formData.get("email");
  const password = formData.get("password");
  if (typeof email !== "string" || typeof password !== "string" || !email.trim() || !password) {
    redirect("/login?error=credentials");
  }

  let session: { accessToken: string; expiresIn: number };
  try {
    session = await api.post("/super-admin/login", { email: email.trim(), password });
  } catch (error) {
    const status = error instanceof ApiRequestError ? error.status : undefined;
    const reason = status === 400 || status === 401 ? "credentials" : status === 429 ? "throttled" : "unavailable";
    redirect(`/login?error=${reason}`);
  }

  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  await revokeSuperAdminToken(cookieStore.get(superAdminSessionCookie)?.value);
  cookieStore.delete(demoSessionCookie);
  cookieStore.set(superAdminSessionCookie, session.accessToken, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: process.env.NODE_ENV === "production" || requestHeaders.get("x-forwarded-proto") === "https",
    maxAge: session.expiresIn,
  });
  redirect("/");
}

async function startSession(hospitalId: string | undefined, formData: FormData) {
  const id = formData.get("account");
  const domain = await customDomainHospital();
  const scope = domain ?? hospitalId;
  const account = lookupDemoAccount(typeof id === "string" ? id : undefined, (await listHospitals()).map((hospital) => hospital.id));
  if (!account || (scope && account.hospitalId !== scope)) {
    const login = !domain && hospitalId ? brandedLoginPath(hospitalId) : "/login";
    redirect(`${login}?error=account`);
  }

  const access = await hospitalBillingAccess(account.hospitalId);
  if (!access.allowed) redirect(billingPath(account.hospitalId));
  if (access.capacity?.[resourceForRole[account.role]] === 0) redirect(`${billingPath(account.hospitalId)}&status=role-limit`);

  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  await revokeSuperAdminToken(cookieStore.get(superAdminSessionCookie)?.value);
  cookieStore.delete(superAdminSessionCookie);
  cookieStore.set(demoSessionCookie, account.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: requestHeaders.get("x-forwarded-proto") === "https",
    maxAge: 60 * 60 * 8,
  });
  redirect(accountHome(account));
}

export async function signOut() {
  const cookieStore = await cookies();
  const token = cookieStore.get(superAdminSessionCookie)?.value;
  const [account, domain] = await Promise.all([token ? undefined : getDemoAccount(), customDomainHospital()]);
  await revokeSuperAdminToken(token);
  cookieStore.delete(superAdminSessionCookie);
  cookieStore.delete(demoSessionCookie);
  redirect(account && account.role !== "Super Admin" && !domain ? brandedLoginPath(account.hospitalId) : "/login");
}

async function revokeSuperAdminToken(token: string | undefined) {
  if (!token) return;
  try {
    await adminPlatformApi(token).delete(superAdminSessionPath);
  } catch {
    // Clear the local cookie even if the session is expired or the API is unavailable.
  }
}
