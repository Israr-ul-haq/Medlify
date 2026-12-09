import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { requireDemoAccount } from "@/features/auth/session";
import { PlanForm } from "@/features/billing/plan-form";
import { PortalPage } from "@/features/hospitals/portal-page";

export const metadata = { title: "Create plan | Medlify" };

export default async function CreatePlanPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  if ((await requireDemoAccount()).role !== "Super Admin") redirect("/workspace");
  const { status } = await searchParams;

  return (
    <PortalPage page={{ section: "plans", title: "Create a plan", description: "Set recurring pricing and resource limits for hospitals." }}>
      <div className="grid min-w-0 gap-4">
        <Button asChild variant="outline" className="justify-self-start">
          <Link href="/plans"><ArrowLeft aria-hidden="true" /> Back to plans</Link>
        </Button>
        {status === "invalid" && (
          <p role="alert" className="rounded-lg border border-destructive/40 px-4 py-3 text-sm">
            Check the plan name, prices, and resource quantities. Prices must be greater than zero.
          </p>
        )}
        {status === "unavailable" && (
          <p role="alert" className="rounded-lg border border-destructive/40 px-4 py-3 text-sm">
            The plan could not be saved. Try again.
          </p>
        )}
        <Card>
          <CardContent className="pt-5"><PlanForm /></CardContent>
        </Card>
      </div>
    </PortalPage>
  );
}
