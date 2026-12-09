import { redirect } from "next/navigation";
import { requireDemoAccount } from "@/features/auth/session";
import { PortalPage } from "@/features/hospitals/portal-page";

export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ view?: string }> }) {
  const account = await requireDemoAccount();
  if (account.role !== "Super Admin") redirect("/workspace");
  const { view } = await searchParams;
  return <PortalPage initialView={view === "dashboard" ? "dashboard" : view === "create" ? "new" : "list"} />;
}
