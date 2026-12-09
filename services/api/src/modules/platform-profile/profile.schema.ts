import { z } from "zod";

function isValidTimeZone(timezone: string): boolean {
  try {
    new Intl.DateTimeFormat("en", { timeZone: timezone });
    return true;
  } catch {
    return false;
  }
}

export const platformProfileSchema = z.strictObject({
  name: z.string().trim().min(1).max(100),
  email: z.string().trim().max(254).pipe(z.email()),
  timezone: z.string().trim().min(1).max(100).refine(isValidTimeZone, "Enter a valid time zone."),
});

export type PlatformProfile = z.output<typeof platformProfileSchema>;
