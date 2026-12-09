import Link from "next/link";
import { notFound, redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";
import { AuthLayout } from "@/features/auth/auth-layout";
import { customDomainHospital } from "@/features/auth/domains";
import { brandedLoginPath } from "@/features/auth/login-url";
import { registrationToken } from "@/features/auth/registration-session";
import { getDemoAccount } from "@/features/auth/session";
import { readRegistration } from "@/features/auth/verification";
import { planResources, quoteCapacity } from "@/features/billing/model";
import { PaymentForm } from "@/features/billing/payment-form";
import { currentBilling, hasPaidAccess, mayStartCheckout, readBilling } from "@/features/billing/store";
import { stripeClient } from "@/features/billing/stripe";
import { PortalPage } from "@/features/hospitals/portal-page";
import { findHospital } from "@/features/hospitals/registry";

const notices: Record<string, string> = {
  "role-limit": "This subscription includes no seats for the selected portal role.",
  verify: "Verify your email address before continuing to payment.",
  unavailable: "Stripe sandbox checkout is unavailable.",
  "stripe-error": "Stripe could not open checkout. Check the currency and payment configuration.",
  invalid: "Choose a plan available for this hospital and a valid doctor seat count.",
  active: "This hospital already has a payment or a subscription in progress.",
  receipt: "Enter a receipt reference to record the cash payment.",
  cash: "Cash payment recorded. The hospital can now sign in.",
  "other-checkout": "A checkout is open for a different plan or seat count. Finish that checkout or wait until it expires.",
  "checkout-open": "A Stripe checkout is open. Let it expire before recording cash to avoid duplicate payment.",
  cancelled: "Checkout was cancelled.",
  returned: "Stripe Checkout returned. Access opens once the payment webhook confirms it.",
};

export const metadata = { title: "Hospital subscription | Medlify" };

export default async function BillingPage({ searchParams }: { searchParams: Promise<{ hospital?: string; status?: string }> }) {
  const [params, domain, account, token] = await Promise.all([searchParams, customDomainHospital(), getDemoAccount(), registrationToken()]);
  if (domain && params.hospital && params.hospital !== domain) notFound();
  const id = domain ?? params.hospital;
  if (typeof id !== "string") redirect("/login");
  const hospital = await findHospital(id);
  if (!hospital) notFound();
  const login = domain ? "/login" : brandedLoginPath(id);
  if (!hospital.billingPlanIds?.length) redirect(login);
  const billing = await readBilling();
  const plans = billing.plans.filter((plan) => hospital.billingPlanIds?.includes(plan.id));
  const record = currentBilling(billing, id);
  const active = hasPaidAccess(record);
  const admin = account?.role === "Super Admin";
  const verified = admin || Boolean(token && (await readRegistration(token, id))?.verified);
  const notice = params.status && Object.hasOwn(notices, params.status) ? notices[params.status] : undefined;

  const payment = (
    <>
      {notice && <p role="status" className="mb-4 rounded-md border border-border p-3 text-sm">{notice}</p>}
      {active && record ? (
        <div className="space-y-3">
          <p className="font-semibold">Subscription active</p>
          <p className="text-sm text-muted-foreground">{record.quote.plan.name} · Paid through {new Date(record.paidThrough!).toISOString().slice(0, 10)}</p>
          <dl className="grid gap-2 rounded-lg border border-border p-3 text-xs sm:grid-cols-2">
            {planResources.map(({ id, label }) => <div key={id}><dt className="font-semibold">{label}</dt><dd className="text-muted-foreground">{quoteCapacity(record.quote)[id] ?? "Unlimited"}</dd></div>)}
          </dl>
          {params.status === "role-limit" && account ? <form action={signOut}><Button variant="outline" type="submit">Sign out</Button></form> :
            <Link href={login} className="text-sm font-medium underline">{params.status === "role-limit" ? "Choose another portal role" : "Continue to hospital sign-in"}</Link>}
        </div>
      ) : !mayStartCheckout(record) ? (
        <p className="text-sm">The subscription is awaiting payment or review. Check the Stripe invoice or contact Medlify support.</p>
      ) : verified ? <PaymentForm hospitalId={id} plans={plans} admin={admin} stripeEnabled={Boolean(stripeClient())} /> : (
        <div className="space-y-3">
          <p className="text-sm">Verify your email before selecting and paying for a subscription.</p>
          <Link href={domain ? "/register" : `/register?hospital=${encodeURIComponent(id)}`} className="text-sm font-medium underline">Register and verify your email</Link>
        </div>
      )}
    </>
  );

  if (admin) {
    return (
      <PortalPage page={{ section: "billing", title: "Hospital subscription", description: hospital.name }}>
        <div className="max-w-3xl rounded-xl border border-border bg-card p-5 text-card-foreground sm:p-6">{payment}</div>
      </PortalPage>
    );
  }

  return (
    <AuthLayout hospital={hospital}>
      <h1 className="font-serif text-3xl tracking-tight">Hospital subscription</h1>
      <p className="mt-2 mb-5 text-sm text-muted-foreground">{hospital.name}</p>
      {payment}
    </AuthLayout>
  );
}
