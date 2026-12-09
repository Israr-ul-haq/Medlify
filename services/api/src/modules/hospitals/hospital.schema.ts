import { z } from "zod";

export const hospitalSlugSchema = z.string().max(63).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Enter a workspace slug using lowercase letters, numbers, and single hyphens.");

const color = z.string().regex(/^#[0-9a-f]{6}$/i);
const theme = z.strictObject({
  primary: color,
  surface: color,
  sidebar: color,
  layout: z.enum(["sidebar", "top"]),
  density: z.enum(["comfortable", "compact"]),
  logo: z.union([
    z.literal(""),
    z.string().max(700_000).regex(/^data:image\/(png|jpeg|webp);base64,[a-z0-9+/=]+$/i, "Upload a PNG, JPEG, or WebP logo."),
  ]),
  loader: z.enum(["skeleton", "ring", "dots", "pulse"]).optional(),
  colorMode: z.enum(["light", "dark"]).optional(),
});

const time = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/);
const period = z.strictObject({ opens: time, closes: time });
const operatingHours = z.strictObject({
  mode: z.enum(["weekly", "always"]),
  days: z.partialRecord(z.enum(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]), period),
  closures: z.array(z.iso.date()).max(20),
});

const email = z.email({ pattern: z.regexes.html5Email }).max(254);
const contactEmail = z.union([z.literal(""), email]);
const profileText = z.string().max(1000);

export const hospitalSchema = z.strictObject({
  id: hospitalSlugSchema,
  name: z.string().trim().min(1).max(140),
  legalName: profileText,
  facility: profileText,
  address: profileText,
  city: profileText,
  postalCode: profileText,
  country: profileText,
  timezone: profileText,
  language: profileText,
  phone: profileText,
  email: contactEmail,
  website: z.string().max(2048),
  hours: z.string().max(4000),
  operatingHours: operatingHours.optional(),
  coordinates: z.strictObject({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
  }).optional(),
  adminName: profileText,
  adminEmail: contactEmail,
  registration: profileText,
  additionalLocations: z.string().max(4000),
  mode: z.enum(["Standalone", "Integrated"]),
  status: z.enum(["Active", "Onboarding"]),
  theme,
  draft: theme.optional(),
  publishedAt: z.iso.datetime({ offset: true }).optional(),
  requestedDomain: z.union([
    z.literal(""),
    z.string().max(253).regex(/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i, "Enter a hostname without a protocol or path."),
  ]).optional(),
  billingPlanIds: z.array(z.string().min(1).max(80)).max(30).optional(),
  portalSettings: z.strictObject({
    welcome: z.string().max(160),
    supportEmail: contactEmail,
    showSupport: z.boolean(),
  }).optional(),
});

export type Hospital = z.infer<typeof hospitalSchema>;

export const createHospitalSchema = hospitalSchema.extend({
  country: profileText.trim().min(1),
  timezone: profileText.trim().min(1).refine((value) => {
    try {
      new Intl.DateTimeFormat("en", { timeZone: value });
      return true;
    } catch {
      return false;
    }
  }, "Choose a valid IANA time zone."),
  adminEmail: email,
});
