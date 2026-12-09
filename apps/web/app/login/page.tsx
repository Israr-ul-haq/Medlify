import { notFound, redirect } from "next/navigation";

import { accountHome } from "@/features/auth/accounts";
import { customDomainHospital } from "@/features/auth/domains";
import { LoginScreen } from "@/features/auth/login-screen";
import { getDemoAccount } from "@/features/auth/session";
import { findHospital } from "@/features/hospitals/registry";

export const metadata = { title: "Sign in | Medlify" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const [account, params, domain] = await Promise.all([getDemoAccount(), searchParams, customDomainHospital()]);
  if (account) redirect(accountHome(account));

  const hospital = domain ? await findHospital(domain) : undefined;
  if (domain && !hospital) notFound();
  return <LoginScreen hospital={hospital} error={params.error} />;
}
