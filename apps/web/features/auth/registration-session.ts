import { cookies } from "next/headers";

export const registrationCookie = "medlify_email_registration";

export async function registrationToken() {
  return (await cookies()).get(registrationCookie)?.value ?? "";
}
