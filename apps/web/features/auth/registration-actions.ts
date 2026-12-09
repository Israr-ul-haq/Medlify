"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";

import { findHospital } from "@/features/hospitals/registry";
import { customDomainHospital } from "./domains";
import { resendRegistration, startRegistration, verifyRegistration } from "./verification";

import { registrationCookie, registrationToken } from "./registration-session";

function registerPath(scope?: string, error?: string) {
  const params = new URLSearchParams();
  if (scope) params.set("hospital", scope);
  if (error) params.set("error", error);
  return params.size ? `/register?${params}` : "/register";
}

export async function registerEmail(hospitalId: string | undefined, data: FormData) {
  const domain = await customDomainHospital();
  const scope = domain ?? hospitalId;
  if (scope && !await findHospital(scope)) redirect(registerPath());
  const rawName = data.get("name");
  const rawEmail = data.get("email");
  const name = typeof rawName === "string" ? rawName.trim() : "";
  const email = typeof rawEmail === "string" ? rawEmail.trim().toLowerCase() : "";
  if (!name || name.length > 100 || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    redirect(registerPath(!domain ? scope : undefined, "details"));
  }

  const result = await startRegistration(name, email, scope);
  if (!result.ok) redirect(registerPath(!domain ? scope : undefined, result.reason));
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  cookieStore.set(registrationCookie, result.token, { httpOnly: true, sameSite: "lax", secure: requestHeaders.get("x-forwarded-proto") === "https", path: "/", maxAge: 24 * 60 * 60 });
  redirect("/verify-email");
}

export async function confirmEmail(data: FormData) {
  const value = data.get("code");
  const code = typeof value === "string" ? value.trim() : "";
  if (!/^\d{6}$/.test(code)) redirect("/verify-email?status=incorrect");
  const [token, hospital] = await Promise.all([registrationToken(), customDomainHospital()]);
  const result = token ? await verifyRegistration(token, code, hospital) : "missing";
  if (result === "missing") redirect(registerPath());
  redirect(result === "verified" ? "/verify-email" : `/verify-email?status=${result}`);
}

export async function resendEmail() {
  const [token, hospital] = await Promise.all([registrationToken(), customDomainHospital()]);
  if (!token) redirect(registerPath());
  const result = await resendRegistration(token, hospital);
  if (!result.ok && result.reason === "missing") redirect(registerPath());
  redirect(result.ok ? "/verify-email?status=sent" : `/verify-email?status=${result.reason}`);
}
