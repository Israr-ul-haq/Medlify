import Link from "next/link";

import { AuthLayout } from "./auth-layout";
import type { LoginBranding } from "./login-brand";
import { LoginForm } from "./login-form";

export function LoginScreen({ hospital, error }: { hospital?: LoginBranding; error?: string }) {
  const register = hospital ? `/register?hospital=${encodeURIComponent(hospital.id)}` : "/register";
  return (
    <AuthLayout hospital={hospital}>
      <h1 className="font-serif text-4xl tracking-tight">Sign in</h1>
      <p className="mt-2 mb-6 text-sm text-muted-foreground">
        {hospital ? `Choose a fictional account for ${hospital.name}.` : "Sign in as Super Admin or choose a hospital workspace to try its demo."}
      </p>
      <LoginForm hospitalId={hospital?.id} error={error} />
      <Link href={register} className="mt-5 inline-block text-sm font-medium underline underline-offset-4">Register your email</Link>
    </AuthLayout>
  );
}
