import { Infinity, Plus } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Table, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireDemoAccount } from "@/features/auth/session";
import { limitDescription, money, planLimit, planResources } from "@/features/billing/model";
import { listBillingPlans } from "@/features/billing/store";
import { PortalPage } from "@/features/hospitals/portal-page";

export const metadata = { title: "Plans | Medlify" };

export default async function PlansPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  if ((await requireDemoAccount()).role !== "Super Admin") redirect("/workspace");
  const [plans, { status }] = await Promise.all([listBillingPlans(), searchParams]);

  return (
    <PortalPage page={{ section: "plans", title: "Subscription plans", description: "Review recurring prices and hospital resource limits." }}>
      <div className="grid min-w-0 gap-4">
        {status === "created" && (
          <p role="status" className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm">
            Plan created. You can assign it to a hospital.
          </p>
        )}
        <Card className="overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:px-5">
            <div className="flex items-center gap-3">
              <h2 className="text-base font-semibold">Plan catalog</h2>
              <Badge>{plans.length} {plans.length === 1 ? "plan" : "plans"}</Badge>
            </div>
            <Button asChild>
              <Link href="/plans/new"><Plus aria-hidden="true" /> Create plan</Link>
            </Button>
          </div>
          <Table className="min-w-4xl">
            <caption className="sr-only">Subscription plans, recurring prices, and resource limits</caption>
            <TableHeader>
              <TableRow>
                <TableHead>Plan</TableHead>
                <TableHead>Base price</TableHead>
                {planResources.map(({ id, label }) => <TableHead key={id}>{label}</TableHead>)}
              </TableRow>
            </TableHeader>
            <tbody className="align-top">
              {plans.map((plan) => (
                <TableRow key={plan.id}>
                  <th scope="row" className="min-w-40 px-5 py-3 font-semibold">
                    <div className="max-w-64 break-words">{plan.name}</div>
                    {plan.description && <p className="mt-1 max-w-64 whitespace-pre-line break-words text-xs font-normal text-muted-foreground">{plan.description}</p>}
                  </th>
                  <TableCell className="whitespace-nowrap">
                    <div className="font-semibold tabular-nums">{money(plan.baseAmount, plan.currency)}</div>
                    <div className="text-xs text-muted-foreground">{plan.interval === "month" ? "Monthly" : "Yearly"}</div>
                  </TableCell>
                  {planResources.map(({ id }) => (
                    <TableCell key={id} className="min-w-28 text-muted-foreground">
                      {planLimit(plan, id).mode === "unlimited"
                        ? <span className="inline-flex items-center gap-1.5"><Infinity className="size-4 text-primary" aria-hidden="true" />Unlimited</span>
                        : limitDescription(plan, id)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
              {!plans.length && (
                <TableRow>
                  <TableCell colSpan={planResources.length + 2} className="py-6 text-muted-foreground">
                    No plans yet.
                  </TableCell>
                </TableRow>
              )}
            </tbody>
          </Table>
        </Card>
      </div>
    </PortalPage>
  );
}
