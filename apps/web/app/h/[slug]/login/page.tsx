import { notFound, redirect } from "next/navigation";

import { customDomainHospital } from "@/features/auth/domains";
import { LoginScreen } from "@/features/auth/login-screen";
import { getDemoAccount } from "@/features/auth/session";
import { findHospital } from "@/features/hospitals/registry";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const [{ slug }, domain] = await Promise.all([params, customDomainHospital()]);
  const hospital = !domain || domain === slug ? await findHospital(slug) : undefined;
  return { title: hospital ? `Sign in | ${hospital.name}` : "Hospital not found | Medlify" };
}

export default async function BrandedLoginPage({ params, searchParams }: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ error?: string }>;
}) {
  const [{ slug }, query, domain, account] = await Promise.all([params, searchParams, customDomainHospital(), getDemoAccount()]);
  if (domain) {
    if (domain !== slug) notFound();
    redirect("/login");
  }
  const hospital = await findHospital(slug);
  if (!hospital) notFound();
  if (!query.error && account && account.role !== "Super Admin" && account.hospitalId === slug) redirect("/workspace");
  return <LoginScreen hospital={hospital} error={query.error} />;
}
