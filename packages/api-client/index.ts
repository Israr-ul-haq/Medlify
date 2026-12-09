export type Health = { status: "ok" };

export type ApiSuccess<T> = {
  success: true;
  data: T;
  error: null;
};

export type ApiFailure = {
  success: false;
  data: null;
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
};

export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export async function getHealth(baseUrl: string, signal?: AbortSignal): Promise<Health> {
  const url = new URL("/api/v1/health", baseUrl);
  const response = await fetch(url.toString(), { cache: "no-store", signal });

  if (!response.ok) {
    throw new Error(`API health check returned HTTP ${response.status}`);
  }

  const body: unknown = await response.json();
  if (typeof body !== "object" || body === null || !("success" in body) || body.success !== true ||
      !("error" in body) || body.error !== null || !("data" in body)) {
    throw new Error("Unexpected API health response");
  }

  const data = body.data;
  if (typeof data !== "object" || data === null || !("status" in data) || data.status !== "ok") {
    throw new Error("Unexpected API health response");
  }

  return { status: "ok" };
}
