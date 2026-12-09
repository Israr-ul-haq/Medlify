import { z } from "zod";

const apiConfig = z.object({
  MEDLIFY_API_HOST: z.string().trim().min(1).default("127.0.0.1"),
  MEDLIFY_API_PORT: z.coerce.number().int().min(1).max(65535).default(8000),
});

export function readConfig(env: NodeJS.ProcessEnv) {
  const parsed = apiConfig.safeParse(env);
  if (!parsed.success) {
    const errors = parsed.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`);
    throw new Error(`Invalid API configuration: ${errors.join(", ")}`);
  }

  return { host: parsed.data.MEDLIFY_API_HOST, port: parsed.data.MEDLIFY_API_PORT };
}
