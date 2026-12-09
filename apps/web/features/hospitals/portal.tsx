"use client";

import {
  ArrowLeft, ArrowRight, Building2, Check, ChevronRight,
  LayoutGrid, MoreHorizontal, Palette, Plus, Search, Settings2, ShieldCheck, SlidersHorizontal,
} from "lucide-react";
import { useIsMutating } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { lazy, Suspense, useState, type ReactNode } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { FullViewToggle } from "@/components/ui/full-view-toggle";
import { Input } from "@/components/ui/input";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { Spinner } from "@/components/ui/spinner";
import { Table, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useColorMode } from "@/lib/color-mode";
import { useFullView } from "@/lib/full-view";
import { cn } from "@/lib/utils";
import { AccountMenu } from "./account-menu";
import { brandedLoginPath } from "@/features/auth/login-url";
import { money, type BillingPlan } from "@/features/billing/model";
import { AccountProfileScreen } from "@/features/auth/account-profile";
import { HospitalPortalLoader } from "./dashboard-skeleton";
import { defaultTheme, initialHospitals, type Hospital, type PortalRole } from "./model";
import { ProfileForm } from "./profile";
import { initialAdmin, useAccountProfile, useHospitals } from "./queries";
import { PortalSettingsScreen } from "./settings";
import { WorkspacePicker } from "./workspace-picker";

const Appearance = lazy(() => import("./appearance").then((module) => ({ default: module.Appearance })));
const HospitalDashboard = lazy(() => import("./dashboard").then((module) => ({ default: module.HospitalDashboard })));

type View = "list" | "new" | "profile" | "appearance" | "access" | "dashboard" | "admin" | "settings";
const directoryFilters = ["All statuses", "Active", "Onboarding"] as const;

export type PlatformPage = { section: "plans" | "billing"; title: string; description?: string };

export function HospitalPortal({ initialView, activeDomains, plans, page, children }: {
  initialView: "list" | "admin" | "dashboard" | "new";
  activeDomains: Record<string, string>;
  plans: BillingPlan[];
  page?: PlatformPage;
  children?: ReactNode;
}) {
  const router = useRouter();
  const { mode: platformMode, setMode: setPlatformMode } = useColorMode("platform");
  const mutationsPending = useIsMutating() > 0;
  const { query: hospitalQuery, mutation: hospitalMutation } = useHospitals();
  const { query: adminQuery } = useAccountProfile("super-admin", initialAdmin);
  const hospitals = hospitalQuery.data ?? initialHospitals;
  const admin = adminQuery.data ?? initialAdmin;
  const saving = hospitalMutation.isPending;
  const { fullView, toggleFullView } = useFullView();
  const [view, setView] = useState<View>(initialView);
  const [hospitalId, setHospitalId] = useState(initialHospitals[0].id);
  const [role, setRole] = useState<PortalRole>("Hospital Admin");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof directoryFilters)[number]>("All statuses");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const hospital = hospitals.find((item) => item.id === hospitalId) ?? hospitals[0] ?? initialHospitals[0];

  const hostedDomains = Object.entries(activeDomains).filter(([, slug]) => slug === hospital.id).map(([host]) => host);
  const hospitalMode = useColorMode(`hospital:${hospital.id}`, hospital.theme.colorMode ?? "light");

  function show(next: View, id?: string) {
    if (page || initialView === "admin") {
      router.push(next === "dashboard" ? "/?view=dashboard" : "/");
      return;
    }
    if (id) setHospitalId(id);
    setView(next);
    setMessage("");
    setError("");
  }

  async function save(updated: Hospital, success: string, create = false) {
    try {
      await hospitalMutation.mutateAsync({ hospital: updated, create });
      setError("");
      setMessage(success);
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The workspace could not be saved. Try again.");
      setMessage("");
      return false;
    }
  }

  const filtered = hospitals.filter((item) => {
    const matchesQuery = [item.name, item.city, item.country, item.id].some((value) => value.toLowerCase().includes(query.trim().toLowerCase()));
    return matchesQuery && (filter === "All statuses" || item.status === filter);
  });
  const workspace = !page && view !== "list" && view !== "new" && view !== "admin";
  const hospitalView = !page && view === "dashboard";
  const plansView = page?.section === "plans";
  const profileView = !page && view === "admin";
  const hospitalsActive = !plansView && !hospitalView && !profileView;
  const adminLoading = !page && !hospitalView && (mutationsPending || (view === "admin" ? adminQuery.isPlaceholderData : hospitalQuery.isPlaceholderData));
  const heading = page?.title ?? (view === "list" ? "Hospitals" : view === "new" ? "Create hospital" : view === "admin" ? "Super Admin profile" : hospital.name);
  const breadcrumb = page?.section === "plans" ? "Plans" : page?.section === "billing" ? "Manage payment" : hospitalView ? "Hospital view" : view === "admin" ? "My profile" : view === "new" ? "New hospital" : "Hospitals";
  const description = page?.description ?? (view === "list" ? "Manage workspace details, administrator access, and branding." : view === "new" ? "Set up a hospital workspace and its first administrator." : hospitalView ? "Role preview · Published hospital appearance" : view === "admin" ? "Manage your platform profile and regional preference." : [hospital.city, hospital.country].filter(Boolean).join(", "));

  return (
    <div className={cn("min-h-screen", !(hospitalView && fullView) && "lg:grid lg:grid-cols-[224px_minmax(0,1fr)]")}>
      <div hidden={hospitalView && fullView} className="min-w-0">
      <aside className="platform-rail admin-rail flex flex-col px-5 py-5 lg:sticky lg:top-0 lg:h-screen lg:px-5 lg:py-8">
        <button type="button" onClick={() => show("list")} className="flex w-fit items-center gap-3 rounded-md text-left focus-visible:outline focus-visible:outline-2">
          <span className="medlify-mark" aria-hidden="true"><i /><i /><i /><i /></span>
          <span><span className="block text-[1.4rem] leading-none font-semibold tracking-[-0.07em]">Medlify</span><span className="mt-1 block text-xs text-[#b4c1d0]">Platform console</span></span>
        </button>
        <nav aria-label="Platform navigation" className="mt-5 flex flex-wrap gap-1 lg:mt-9 lg:flex-col">
          <Button variant="ghost" aria-current={hospitalsActive ? "page" : undefined} className={cn("rail-link justify-start", hospitalsActive && "rail-active")} onClick={() => show("list")}><Building2 /> Hospitals</Button>
          <Button variant="ghost" aria-current={hospitalView ? "page" : undefined} className={cn("rail-link justify-start", hospitalView && "rail-active")} onClick={() => show("dashboard")}><LayoutGrid /> Hospital view</Button>
          <Button asChild variant="ghost" className={cn("rail-link justify-start", plansView && "rail-active")}><Link href="/plans" aria-current={plansView ? "page" : undefined}><SlidersHorizontal /> Plans</Link></Button>
        </nav>
        <div className="mt-4 border-t border-white/15 pt-3 lg:mt-auto">
          <AccountMenu profile={admin} current={profileView} mode={platformMode} placement="sidebar" />
        </div>
      </aside>
      </div>

      <main className="min-w-0">
        <header hidden={hospitalView && fullView} className="admin-topbar portal-chrome flex min-h-16 items-center justify-between gap-3 border-b border-border px-5 sm:px-9 lg:px-12">
          <div className="flex items-center gap-2 text-sm text-muted-foreground"><button type="button" onClick={() => show("list")} className="hover:underline">Platform</button><ChevronRight className="size-3.5" /><span className="font-medium text-foreground">{breadcrumb}</span></div>
          <div className="flex min-w-0 items-center gap-2 sm:gap-4">
            <span className="flex size-6 shrink-0 items-center justify-center">
              {adminLoading && <Spinner size="sm" label={mutationsPending ? "Saving changes" : "Loading Super Admin console"} />}
            </span>
            {!hospitalView && <FullViewToggle expanded={fullView} onToggle={toggleFullView} />}
            <ModeToggle mode={platformMode} onChange={setPlatformMode} label="Dark mode for the Super Admin console" />
          </div>
        </header>

        <div className={cn("mx-auto", hospitalView && fullView ? "min-h-dvh" : "max-w-[1380px] px-5 py-8 sm:px-9 sm:py-11 lg:px-12")}>
          {!page && view !== "list" && !(hospitalView && fullView) && <Button variant="ghost" size="sm" className="mb-3 -ml-3" onClick={() => show("list")}><ArrowLeft /> All hospitals</Button>}
          <div key={heading + view} hidden={hospitalView && fullView} className={cn("portal-chrome ui-enter mb-7 flex flex-wrap items-end justify-between gap-5", !hospitalView && "admin-heading")}>
            <div>
              <h1 className="portal-title">{heading}</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{description}</p>
            </div>
            {!page && view === "list" && <Button onClick={() => show("new")}><Plus /> New hospital</Button>}
            {workspace && !hospitalView && <Button variant="outline" onClick={() => show("dashboard")}>View hospital dashboard <ArrowRight /></Button>}
          </div>

          {page ? children : <>
          {(error || hospitalQuery.isError) && <p role="alert" className="mb-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-900">{error || hospitalQuery.error?.message || "Saved workspaces could not be loaded."}</p>}
          {message && <p role="status" className="mb-4 flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900"><Check className="size-4" />{message}</p>}

          {view === "list" && (
            <>
              <section aria-label="Hospital directory" className="directory ui-enter">
                <div className="directory-controls">
                  <div role="group" aria-label="Filter hospitals by status" className="flex flex-wrap gap-x-4 gap-y-1 sm:gap-x-6">
                    {directoryFilters.map((status) => (
                      <button key={status} type="button" aria-pressed={filter === status} className="directory-filter" onClick={() => setFilter(status)}>
                        {status === "All statuses" ? "All hospitals" : status}
                        <span>{status === "All statuses" ? hospitals.length : hospitals.filter((item) => item.status === status).length}</span>
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full sm:w-56">
                    <Search className="pointer-events-none absolute top-2.5 left-3 size-4 text-muted-foreground" />
                    <Input type="search" aria-label="Search hospitals" placeholder="Search hospitals" className="pl-9" value={query} onChange={(event) => setQuery(event.target.value)} />
                  </div>
                </div>
                <Table className="directory-table">
                    <TableHeader>
                      <tr>{["Hospital", "Location", "Setup", "Status", ""].map((label) => <TableHead key={label}>{label}</TableHead>)}</tr>
                    </TableHeader>
                    <tbody key={filter} className="ui-enter">
                      {filtered.map((item) => (
                        <TableRow key={item.id} className="hospital-row">
                          <th scope="row" className="px-5 py-5 whitespace-nowrap">
                            <div className="flex items-center gap-3.5">
                              <span aria-hidden="true" className="hospital-monogram" style={{ color: item.theme.primary, backgroundColor: `${item.theme.primary}13` }}>
                                {item.name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("")}
                              </span>
                              <span>{item.name}<span className="mt-1 block text-xs font-normal text-muted-foreground">{item.facility || "Hospital"}</span></span>
                            </div>
                          </th>
                          <TableCell className="whitespace-nowrap text-muted-foreground">{[item.city, item.country].filter(Boolean).join(", ")}</TableCell>
                          <TableCell>{item.mode}</TableCell>
                          <TableCell><Badge className={item.status === "Active" ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}><span aria-hidden="true" className="size-1.5 rounded-full bg-current" />{item.status}</Badge></TableCell>
                          <TableCell>
                            <div className="flex items-center justify-end gap-1">
                              <Button size="sm" variant="ghost" aria-label={`Manage ${item.name}`} onClick={() => show("profile", item.id)}>Manage <ArrowRight /></Button>
                              <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                  <Button size="icon" variant="ghost" aria-label={`More actions for ${item.name}`}><MoreHorizontal /></Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                  <DropdownMenuItem onSelect={() => show("appearance", item.id)}><Palette /> Edit appearance</DropdownMenuItem>
                                  <DropdownMenuItem onSelect={() => show("dashboard", item.id)}><LayoutGrid /> View dashboard</DropdownMenuItem>
                                  <DropdownMenuItem onSelect={() => show("settings", item.id)}><SlidersHorizontal /> Portal settings</DropdownMenuItem>
                                  <DropdownMenuItem onSelect={() => show("access", item.id)}><ShieldCheck /> Admin access</DropdownMenuItem>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                      {!filtered.length && <tr><TableCell colSpan={5} className="px-5 py-10 text-center text-muted-foreground">No hospitals match your search.</TableCell></tr>}
                    </tbody>
                  </Table>
                <div className="directory-footer"><span>{filtered.length} of {hospitals.length} hospitals</span></div>
              </section>
            </>
          )}

          {workspace && !hospitalView && (
            <nav aria-label="Hospital settings" className="mb-5 flex flex-wrap gap-1 border-b border-border pb-2">
              <Button variant={view === "profile" ? "outline" : "ghost"} aria-current={view === "profile" ? "page" : undefined} onClick={() => show("profile")}><Settings2 /> Profile</Button>
              <Button variant={view === "appearance" ? "outline" : "ghost"} aria-current={view === "appearance" ? "page" : undefined} onClick={() => show("appearance")}><Palette /> Appearance</Button>
              <Button variant={view === "settings" ? "outline" : "ghost"} aria-current={view === "settings" ? "page" : undefined} onClick={() => show("settings")}><SlidersHorizontal /> Portal settings</Button>
              <Button variant={view === "access" ? "outline" : "ghost"} aria-current={view === "access" ? "page" : undefined} onClick={() => show("access")}><ShieldCheck /> Admin access</Button>
            </nav>
          )}

          {(view === "new" || view === "profile") && (
            <ProfileForm plans={plans} key={view === "new" ? "new" : hospital.id} hospital={view === "profile" ? hospital : undefined} saving={saving} onSave={async (profile, initialTheme) => {
              const updated = view === "new" ? { ...profile, theme: initialTheme ?? { ...defaultTheme }, publishedAt: new Date().toISOString() } : { ...hospital, ...profile };
              if (await save(updated, view === "new" ? "Hospital workspace created." : "Hospital details saved.", view === "new")) {
                setHospitalId(updated.id);
                setView("profile");
              }
            }} />
          )}
          {(view === "profile" || view === "appearance") && (
            <Card className="my-4">
              <CardHeader><h2 className="font-semibold">Hospital sign-in URLs</h2></CardHeader>
              <CardContent className="flex flex-wrap items-center gap-3 text-sm">
                <Button asChild variant="outline"><a href={brandedLoginPath(hospital.id)} target="_blank" rel="noreferrer">Open branded sign-in <ArrowRight /></a></Button>
                <span className="break-all font-mono text-xs text-muted-foreground">{brandedLoginPath(hospital.id)}</span>
                {hospital.requestedDomain && !hostedDomains.includes(hospital.requestedDomain) && <Badge>{hospital.requestedDomain} · Pending setup</Badge>}
                {hostedDomains.map((host) => <Button key={host} asChild variant="outline"><a href={`https://${host}/login`} target="_blank" rel="noreferrer">{host} <ArrowRight /></a></Button>)}
              </CardContent>
            </Card>
          )}
          {view === "profile" && Boolean(hospital.billingPlanIds?.length) && (
            <Card className="my-4">
              <CardHeader><h2 className="font-semibold">Subscription and payments</h2></CardHeader>
              <CardContent className="flex flex-wrap items-center gap-3 text-sm">
                {plans.filter(({ id }) => hospital.billingPlanIds?.includes(id)).map((item) => <Badge key={item.id}>{item.name} · {money(item.baseAmount, item.currency)}</Badge>)}
                <Button asChild variant="outline"><Link href={`/billing?hospital=${encodeURIComponent(hospital.id)}`}>Manage payment <ArrowRight /></Link></Button>
              </CardContent>
            </Card>
          )}
          {view === "appearance" && (
            <Suspense fallback={adminLoading ? null : <div className="py-8"><Spinner label="Loading appearance settings" /></div>}>
              <Appearance key={hospital.id} hospital={hospital} onSave={save} saving={saving} />
            </Suspense>
          )}
          {view === "access" && <Card><CardHeader><h2 className="font-semibold">Hospital Administrator</h2></CardHeader><CardContent className="space-y-2 text-sm"><p className="font-medium">{hospital.adminName || "Administrator name pending"}</p><p className="break-words text-muted-foreground">{hospital.adminEmail || "Set an administrator email in the profile."}</p><Badge>Invitation preview</Badge></CardContent></Card>}
          {view === "admin" && <AccountProfileScreen accountId="super-admin" defaults={initialAdmin} role="Super Admin" />}
          {view === "settings" && <PortalSettingsScreen key={hospital.id} hospital={hospital} onSave={save} saving={saving} />}
          {hospitalView && (
            <>
              <div hidden={fullView} className="portal-chrome mb-5">
                <WorkspacePicker hospitals={hospitals} hospitalId={hospital.id} role={role} onHospitalChange={(id) => show("dashboard", id)} onRoleChange={setRole} />
              </div>
              {hospitalQuery.isPlaceholderData ? <HospitalPortalLoader /> : (
                <Suspense fallback={<HospitalPortalLoader theme={hospital.theme} mode={hospitalMode.mode} />}>
                  <HospitalDashboard key={hospital.id + role} hospital={hospital} role={role} mode={hospitalMode.mode} onModeChange={hospitalMode.setMode} fullView={fullView} onFullViewToggle={toggleFullView} />
                </Suspense>
              )}
            </>
          )}
          </>}
        </div>
      </main>
    </div>
  );
}
