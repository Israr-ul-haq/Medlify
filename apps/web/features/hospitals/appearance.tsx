"use client";

import { Brush, Check, LayoutTemplate, Monitor, RotateCcw, Smartphone, Upload } from "lucide-react";
import { useRef, useState, type Dispatch, type SetStateAction } from "react";

import {
  AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { LoginBrand } from "@/features/auth/login-brand";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ModeToggle } from "@/components/ui/mode-toggle";
import { Input, Select } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ColorMode } from "@/lib/color-mode";
import { cn } from "@/lib/utils";
import { HospitalDashboard } from "./dashboard";
import { HospitalPortalLoader } from "./dashboard-skeleton";
import { defaultTheme, isPortalLoaderStyle, portalLoaderLabels, portalRoles, type Hospital, type PortalRole, type Theme } from "./model";

const colorFields = [
  ["primary", "Primary color"],
  ["surface", "Dashboard background"],
  ["sidebar", "Navigation background"],
] as const;

const palettes = [
  { name: "Fern", primary: "#125a52", surface: "#f1f6f2", sidebar: "#ffffff" },
  { name: "Harbor", primary: "#294679", surface: "#edf2fa", sidebar: "#162946" },
  { name: "Aubergine", primary: "#704467", surface: "#f7f0f5", sidebar: "#352439" },
] as const;

export function Appearance({ hospital, onSave, saving }: { hospital: Hospital; saving: boolean; onSave: (hospital: Hospital, message: string) => Promise<boolean> }) {
  const [theme, setTheme] = useState(hospital.draft ?? hospital.theme);
  const [readingLogo, setReadingLogo] = useState(false);
  return <AppearanceEditor hospital={hospital} theme={theme} setTheme={setTheme} readingLogo={readingLogo} setReadingLogo={setReadingLogo} saving={saving} onSave={onSave} />;
}

export function AppearanceEditor({ hospital, theme, setTheme, readingLogo, setReadingLogo, onSave, saving = false }: {
  hospital: Hospital;
  theme: Theme;
  setTheme: Dispatch<SetStateAction<Theme>>;
  readingLogo: boolean;
  setReadingLogo: (pending: boolean) => void;
  onSave?: (hospital: Hospital, message: string) => Promise<boolean>;
  saving?: boolean;
}) {
  const [role, setRole] = useState<PortalRole>("Hospital Admin");
  const [previewMode, setPreviewMode] = useState<ColorMode | undefined>();
  const [narrow, setNarrow] = useState(false);
  const [preview, setPreview] = useState<"dashboard" | "login" | "loader">("dashboard");
  const [compare, setCompare] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const upload = useRef<HTMLInputElement>(null);
  const published = JSON.stringify(theme) === JSON.stringify(hospital.theme);
  const displayedTheme = compare ? hospital.theme : theme;
  const mode = previewMode ?? displayedTheme.colorMode ?? "light";
  const variant = palettes.find(({ primary, surface, sidebar }) =>
    displayedTheme.primary === primary && displayedTheme.surface === surface && displayedTheme.sidebar === sidebar,
  )?.name ?? "Custom";
  const saved = Boolean(hospital.draft && JSON.stringify(theme) === JSON.stringify(hospital.draft));

  function update<K extends keyof Theme>(key: K, value: Theme[K]) {
    setTheme((current) => ({ ...current, [key]: value }));
    setCompare(false);
  }

  function loadLogo(file?: File) {
    setError("");
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type) || file.size > 512 * 1024) {
      setError("Choose a PNG, JPEG, or WebP image under 512 KB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setTheme((current) => ({ ...current, logo: String(reader.result) }));
      setCompare(false);
      setReadingLogo(false);
    };
    reader.onerror = () => {
      setError("The logo could not be read.");
      setReadingLogo(false);
    };
    setReadingLogo(true);
    reader.readAsDataURL(file);
  }

  async function publish() {
    const next = { ...hospital, theme, draft: undefined, publishedAt: new Date().toISOString() };
    if (await onSave?.(next, "Hospital appearance published.")) setCompare(false);
    setConfirm(false);
  }

  return (
    <div className="theme-studio grid items-start gap-5 xl:grid-cols-[320px_minmax(0,1fr)]">
      <Card className="overflow-hidden">
        <CardHeader><h2 className="font-semibold">Theme settings</h2></CardHeader>
        <Tabs defaultValue="brand">
          <div className="px-5 pb-4"><TabsList aria-label="Theme settings">
            <TabsTrigger value="brand"><Brush /> Branding</TabsTrigger>
            <TabsTrigger value="layout"><LayoutTemplate /> Layout</TabsTrigger>
          </TabsList></div>
          <TabsContent value="brand" className="ui-enter">
            <CardContent className="space-y-5">
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold">Palette presets</legend>
                <div className="grid grid-cols-3 gap-2">
                  {palettes.map(({ name, primary, surface, sidebar }) => {
                    const active = theme.primary === primary && theme.surface === surface && theme.sidebar === sidebar;
                    return <button key={name} type="button" aria-pressed={active} className="palette-button" onClick={() => {
                      setCompare(false);
                      setTheme((current) => ({ ...current, primary, surface, sidebar }));
                    }}>
                      <span aria-hidden="true" className="flex h-4 w-full overflow-hidden rounded-sm">
                        {[primary, surface, sidebar].map((color) => <span key={color} className="flex-1" style={{ background: color }} />)}
                      </span>
                      <span className="flex items-center gap-1">{name}{active && <Check className="size-3" />}</span>
                    </button>;
                  })}
                </div>
              </fieldset>
              <div className="space-y-2 border-t border-border pt-4">
                {colorFields.map(([key, title]) => (
                  <label key={key} className="flex items-center justify-between gap-3 text-sm font-medium">
                    {title}<span className="flex items-center gap-2 font-mono text-xs"><span>{theme[key]}</span><Input className="h-8 w-9 p-1" type="color" value={theme[key]} onChange={(event) => update(key, event.target.value)} /></span>
                  </label>
                ))}
              </div>
              <div className="space-y-2 border-t border-border pt-4">
                <p className="text-sm font-semibold">Hospital logo</p>
                <input ref={upload} className="hidden" type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => {
                  loadLogo(event.target.files?.[0]);
                  event.target.value = "";
                }} />
                <div className="flex flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" disabled={readingLogo} onClick={() => upload.current?.click()}><Upload />{theme.logo ? "Replace logo" : "Upload logo"}</Button>
                  {theme.logo && <Button type="button" variant="ghost" size="sm" disabled={readingLogo} onClick={() => update("logo", "")}>Remove</Button>}
                </div>
                {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
              </div>
            </CardContent>
          </TabsContent>
          <TabsContent value="layout" className="ui-enter">
            <CardContent className="space-y-4">
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold">Navigation layout</legend>
                <div className="grid grid-cols-2 gap-2">
                  {(["sidebar", "top"] as const).map((layout) => (
                    <button key={layout} type="button" className="palette-button" aria-pressed={theme.layout === layout} onClick={() => update("layout", layout)}>
                      <span aria-hidden="true" className={cn("layout-diagram", layout === "top" && "layout-diagram-top")}><span /></span>
                      <span>{layout === "sidebar" ? "Sidebar" : "Top navigation"}</span>
                    </button>
                  ))}
                </div>
              </fieldset>
              <label className="grid gap-1.5 text-sm font-medium">Density
                <Select value={theme.density} onChange={(event) => update("density", event.target.value === "compact" ? "compact" : "comfortable")}>
                  <option value="comfortable">Comfortable</option><option value="compact">Compact</option>
                </Select>
              </label>
              <label className="grid gap-1.5 text-sm font-medium">Default color mode
                <Select value={theme.colorMode ?? "light"} onChange={(event) => {
                  setPreviewMode(undefined);
                  update("colorMode", event.target.value === "dark" ? "dark" : "light");
                }}>
                  <option value="light">Light</option><option value="dark">Dark</option>
                </Select>
              </label>
              <label className="grid gap-1.5 text-sm font-medium">Portal loader
                <Select value={theme.loader ?? "skeleton"} onChange={(event) => {
                  const value = event.target.value;
                  if (!isPortalLoaderStyle(value)) return;
                  update("loader", value);
                  setPreview("loader");
                }}>
                  {Object.entries(portalLoaderLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </Select>
              </label>
            </CardContent>
          </TabsContent>
        </Tabs>
        <div className="border-t border-border px-4 py-2">
          <Button type="button" variant="ghost" size="sm" disabled={readingLogo} onClick={() => {
            setTheme({ ...defaultTheme });
            setPreviewMode(undefined);
            setCompare(false);
          }}><RotateCcw /> Restore defaults</Button>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-semibold">Live preview</h2><p className="mt-1 text-sm text-muted-foreground">{hospital.name}</p></div>
          <div className="flex flex-wrap items-center gap-2">
            <Select className="w-auto" aria-label="Preview screen" value={preview} onChange={(event) => {
              const value = event.target.value;
              setPreview(value === "login" || value === "loader" ? value : "dashboard");
            }}>
              <option value="dashboard">Dashboard</option><option value="login">Sign-in</option><option value="loader">Loader</option>
            </Select>
            {preview === "dashboard" && <Select className="w-auto" aria-label="Preview portal role" value={role} onChange={(event) => setRole(event.target.value as PortalRole)}>
              {portalRoles.map((name) => <option key={name}>{name}</option>)}
            </Select>}
            <ModeToggle mode={mode} onChange={setPreviewMode} label="Dark mode for the appearance preview" />
            {onSave && <Button type="button" variant={compare ? "default" : "outline"} size="sm" aria-pressed={compare} onClick={() => { setPreviewMode(undefined); setCompare((current) => !current); }}>Show published</Button>}
            <div className="inline-flex rounded-lg bg-muted p-0.5" role="group" aria-label="Preview viewport">
              <Button type="button" variant={!narrow ? "outline" : "ghost"} size="icon" aria-label="Desktop preview" aria-pressed={!narrow} onClick={() => setNarrow(false)}><Monitor /></Button>
              <Button type="button" variant={narrow ? "outline" : "ghost"} size="icon" aria-label="Narrow preview" aria-pressed={narrow} onClick={() => setNarrow(true)}><Smartphone /></Button>
            </div>
          </div>
        </CardHeader>
        <div data-color-mode={mode} className="preview-stage">
          <div className="preview-frame" data-narrow={narrow}>
            {preview === "loader" ? <HospitalPortalLoader theme={displayedTheme} narrow={narrow} mode={mode} /> : preview === "login" ? (
              <div className="overflow-hidden rounded-xl border border-border bg-card text-card-foreground">
                <LoginBrand compact hospital={{ id: hospital.id, name: hospital.name, theme: displayedTheme }} />
                <div className="px-5 py-4">
                  <p className="font-serif text-2xl">Sign in</p>
                  <p className="mt-1 text-sm text-muted-foreground">Choose a demo account to open this portal.</p>
                </div>
              </div>
            ) : <HospitalDashboard key={role} hospital={hospital} appearance={displayedTheme} narrow={narrow} role={role} mode={mode} preview />}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4">
          <div className="flex flex-wrap gap-2"><Badge>{variant} palette</Badge><Badge>{onSave ? compare ? "Published preview" : saved ? "Draft saved" : published ? "Matches published theme" : "Unpublished changes" : "Preview before creation"}</Badge></div>
          {onSave && <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" disabled={saving || readingLogo || saved || (published && !hospital.draft)} onClick={() => onSave({ ...hospital, draft: theme }, "Branding draft saved.")}>Save draft</Button>
            <AlertDialog open={confirm} onOpenChange={setConfirm}>
              <AlertDialogTrigger asChild><Button type="button" disabled={saving || readingLogo || (published && !hospital.draft)}>Publish appearance</Button></AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogTitle className="text-lg font-semibold">Publish this appearance?</AlertDialogTitle>
                <AlertDialogDescription className="mt-2 text-sm leading-relaxed text-muted-foreground">The new branding and layout will appear in the {hospital.name} workspace.</AlertDialogDescription>
                <div className="mt-6 flex flex-wrap justify-end gap-2">
                  <AlertDialogCancel asChild><Button type="button" variant="outline">Keep editing</Button></AlertDialogCancel>
                  <Button type="button" disabled={saving} onClick={() => void publish()}>{saving ? "Publishing…" : "Publish appearance"}</Button>
                </div>
              </AlertDialogContent>
            </AlertDialog>
          </div>}
        </div>
      </Card>
    </div>
  );
}
