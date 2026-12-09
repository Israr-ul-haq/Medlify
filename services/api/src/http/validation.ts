import { z } from "zod";

export function validationDetails(error: z.ZodError) {
  return error.issues.map(({ path, message }) => ({ path: path.map(String), message }));
}

const requestTarget = z.string().regex(/^\/(?!\/)[^\\]*$/, "Expected an origin-relative request URL.");

export function readRequestUrl(target: string | undefined) {
  return new URL(requestTarget.parse(target), "http://medlify.local");
}
