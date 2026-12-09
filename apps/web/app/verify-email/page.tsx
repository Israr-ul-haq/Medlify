import { BadgeCheck, MailCheck } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Input } from "@/components/ui/input";
import { AuthLayout } from "@/features/auth/auth-layout";
import { customDomainHospital } from "@/features/auth/domains";
import { brandedLoginPath } from "@/features/auth/login-url";
import { confirmEmail, resendEmail } from "@/features/auth/registration-actions";
import { registrationToken } from "@/features/auth/registration-session";
import { AuthSubmit } from "@/features/auth/submit-button";
import { isLocalEmailPreview, readRegistration } from "@/features/auth/verification";
import { billingPath } from "@/features/billing/store";
import { findHospital } from "@/features/hospitals/registry";

export const metadata = { title: "Verify email | Medlify" };

const notices: Record<string, string> = {
  sent: "A new code was sent. Use the most recent email.",
  incorrect: "Enter the six-digit code from the email.",
  expired: "That code has expired. Request a new one below.",
  locked: "Too many incorrect codes. Request a new one below.",
  wait: "Please wait at least one minute between requests. A daily send limit also applies.",
  delivery: "We couldn’t send a new code. Try again in a moment.",
};

export default async function VerifyEmailPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const [token, domain, params] = await Promise.all([registrationToken(), customDomainHospital(), searchParams]);
  const registration = token ? await readRegistration(token, domain) : undefined;
  if (!registration) redirect("/register");
  const hospital = registration.hospitalId ? await findHospital(registration.hospitalId) : undefined;
  const login = hospital && !domain ? brandedLoginPath(hospital.id) : "/login";
  const restart = hospital && !domain ? `/register?hospital=${encodeURIComponent(hospital.id)}` : "/register";
  const status = params.status ?? (registration.expiresAt <= Date.now() ? "expired" : "");
  const notice = Object.hasOwn(notices, status) ? notices[status] : undefined;

  return (
    <AuthLayout hospital={hospital}>
      <div className="mb-4 grid size-12 place-items-center rounded-xl bg-muted text-foreground">
        {registration.verified ? <BadgeCheck aria-hidden="true" /> : <MailCheck aria-hidden="true" />}
      </div>
      {registration.verified ? (
        <>
          <h1 className="font-serif text-4xl tracking-tight">Email verified</h1>
          <p className="my-4 break-words text-sm leading-relaxed text-muted-foreground"><strong className="text-foreground">{registration.email}</strong> is verified. {hospital?.billingPlanIds?.length ? "Continue to choose a subscription for this hospital." : `Contact ${hospital?.name ?? "your hospital"} to link this email to your portal access.`}</p>
          <Link href={hospital?.billingPlanIds?.length ? billingPath(hospital.id) : login} className="inline-block text-sm font-medium underline underline-offset-4">{hospital?.billingPlanIds?.length ? "Continue to subscription" : "Return to sign-in"}</Link>
        </>
      ) : (
        <>
          <h1 className="font-serif text-4xl tracking-tight">Check your email</h1>
          <p className="mt-2 mb-5 break-words text-sm leading-relaxed text-muted-foreground">Enter the code sent to <strong className="text-foreground">{registration.email}</strong>. Codes expire after 10 minutes.</p>
          {isLocalEmailPreview() && <p className="mb-4 rounded-md bg-muted p-3 text-xs text-muted-foreground">Local email preview is enabled. Find the code in the Medlify web logs.</p>}
          {notice && <p role={status === "sent" ? "status" : "alert"} className="mb-4 rounded-md border border-border p-3 text-sm">{notice}</p>}
          <form action={confirmEmail} className="grid gap-4">
            <label className="grid gap-1.5 text-sm font-medium">Verification code
              <Input name="code" className="h-12 font-mono text-lg tracking-[0.45em]" inputMode="numeric" autoComplete="one-time-code" placeholder="000000" pattern="[0-9]{6}" maxLength={6} required />
            </label>
            <AuthSubmit pendingLabel="Verifying…">Verify email</AuthSubmit>
          </form>
          <form action={resendEmail} className="mt-3"><AuthSubmit secondary pendingLabel="Sending…">Resend code</AuthSubmit></form>
          <Link href={restart} className="mt-5 inline-block text-sm font-medium underline underline-offset-4">Use a different email</Link>
        </>
      )}
    </AuthLayout>
  );
}
