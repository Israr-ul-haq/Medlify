import { Mail, UserRound } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Input } from "@/components/ui/input";
import { AuthLayout } from "@/features/auth/auth-layout";
import { customDomainHospital } from "@/features/auth/domains";
import { brandedLoginPath } from "@/features/auth/login-url";
import { registerEmail } from "@/features/auth/registration-actions";
import { AuthSubmit } from "@/features/auth/submit-button";
import { findHospital } from "@/features/hospitals/registry";

export const metadata = { title: "Register | Medlify" };

const errors: Record<string, string> = {
  details: "Enter your name and a valid email address.",
  wait: "A code was requested recently or the send limit was reached. Check your inbox or try again later.",
  delivery: "We couldn’t send a code. Try again in a moment.",
  verified: "This request couldn’t be started. If you already verified your email, contact the hospital about access.",
};

export default async function RegisterPage({ searchParams }: { searchParams: Promise<{ hospital?: string; error?: string }> }) {
  const [params, domain] = await Promise.all([searchParams, customDomainHospital()]);
  const scope = domain ?? params.hospital;
  const hospital = typeof scope === "string" && scope ? await findHospital(scope) : undefined;
  if (scope && !hospital) notFound();
  const login = hospital && !domain ? brandedLoginPath(hospital.id) : "/login";
  const error = params.error && Object.hasOwn(errors, params.error) ? errors[params.error] : undefined;

  return (
    <AuthLayout hospital={hospital}>
      <h1 className="font-serif text-4xl tracking-tight">Register your email</h1>
      <p className="mt-2 mb-6 text-sm leading-relaxed text-muted-foreground">We’ll send a six-digit code to confirm your email address{hospital ? ` for ${hospital.name}` : ""}.</p>
      <form action={registerEmail.bind(null, hospital?.id)} className="grid gap-4">
        <label className="grid gap-1.5 text-sm font-medium">Full name
          <span className="relative"><UserRound aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input name="name" autoComplete="name" placeholder="Your full name" className="h-10 pl-9" required maxLength={100} /></span>
        </label>
        <label className="grid gap-1.5 text-sm font-medium">Email address
          <span className="relative"><Mail aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" /><Input name="email" type="email" autoComplete="email" placeholder="you@example.com" className="h-10 pl-9" required maxLength={254} /></span>
        </label>
        {error && <p role="alert" className="text-sm text-muted-foreground">{error}</p>}
        <AuthSubmit pendingLabel="Sending code…">Send verification code</AuthSubmit>
      </form>
      <Link href={login} className="mt-5 inline-block text-sm font-medium underline underline-offset-4">Back to sign-in</Link>
    </AuthLayout>
  );
}
