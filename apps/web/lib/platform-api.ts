import "server-only";

import { api } from "./api";

function platformOptions() {
  const token = process.env.MEDLIFY_PLATFORM_API_TOKEN;
  if (!token || token.length < 32) {
    throw new Error("The platform API token is not configured.");
  }
  return bearerOptions(token);
}

function bearerOptions(token: string) {
  return { headers: { Authorization: `Bearer ${token}` } };
}

export const platformApi = {
  get: <T>(path: string) => api.get<T>(path, platformOptions()),
};

export function adminPlatformApi(token: string) {
  const options = bearerOptions(token);
  return {
    get: <T>(path: string) => api.get<T>(path, options),
    post: <T>(path: string, data: unknown) => api.post<T>(path, data, options),
    put: <T>(path: string, data: unknown) => api.put<T>(path, data, options),
    delete: <T>(path: string) => api.delete<T>(path, options),
  };
}

const bootstrapPath = "/super-admin/bootstrap";
let initialization: Promise<void> | undefined;

export function ensurePlatformInitialized() {
  initialization ??= bootstrap().catch((error: unknown) => {
    initialization = undefined;
    throw error;
  });
  return initialization;
}

async function bootstrap() {
  const { initialized } = await platformApi.get<{ initialized: boolean }>(bootstrapPath);
  if (initialized) return;

  const [{ readLegacyHospitals }, { readLegacyBilling }] = await Promise.all([
    import("@/features/hospitals/registry"),
    import("@/features/billing/store"),
  ]);
  const [hospitals, { plans }] = await Promise.all([readLegacyHospitals(), readLegacyBilling()]);

  const options = platformOptions();
  for (const data of plans) await api.post(bootstrapPath, { kind: "plan", data }, options);
  for (const data of hospitals) await api.post(bootstrapPath, { kind: "hospital", data }, options);
  await api.post(bootstrapPath, { kind: "complete" }, options);
}
