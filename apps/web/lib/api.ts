import axios, { type AxiosRequestConfig } from "axios";
import type { ApiResponse } from "@medlify/api-client";

type RequestOptions = Pick<AxiosRequestConfig, "headers" | "params" | "signal" | "timeout">;
type Method = "get" | "post" | "put" | "delete" | "patch";

export class ApiRequestError extends Error {
  readonly code: string;
  readonly status?: number;
  readonly details?: unknown;

  constructor(code: string, message: string, status?: number, details?: unknown) {
    super(message);
    this.name = "ApiRequestError";
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

const apiPath = "/api/v1";
const client = axios.create({
  baseURL: typeof window === "undefined"
    ? new URL(apiPath, process.env.MEDLIFY_API_URL ?? "http://127.0.0.1:8000").toString()
    : apiPath,
  allowAbsoluteUrls: false,
  timeout: 10_000,
  validateStatus: () => true,
});

async function request<T>(method: Method, path: string, options?: RequestOptions, data?: unknown): Promise<T> {
  const { data: body, status } = await client.request<ApiResponse<T>>({
    ...options,
    method,
    url: path,
    data,
  }).catch((error: unknown) => {
    if (!axios.isAxiosError(error) || axios.isCancel(error)) throw error;
    if (error.code === "ECONNABORTED" || error.code === "ETIMEDOUT") {
      throw new ApiRequestError("REQUEST_TIMEOUT", "The API request timed out.");
    }
    throw new ApiRequestError("NETWORK_ERROR", "The API request could not be completed.");
  });

  if (body?.success === false && typeof body.error?.code === "string" && typeof body.error.message === "string") {
    throw new ApiRequestError(body.error.code, body.error.message, status, body.error.details);
  }
  if (status < 200 || status >= 300) {
    throw new ApiRequestError("HTTP_ERROR", `The API returned HTTP ${status}.`, status);
  }
  if (body?.success !== true || body.error !== null || !Object.hasOwn(body, "data")) {
    throw new ApiRequestError("INVALID_API_RESPONSE", "The API returned an unexpected response.", status);
  }
  return body.data;
}

// Paths are relative to /api/v1. The browser uses the Next.js rewrite.
export const api = {
  get: <T>(path: string, options?: RequestOptions) => request<T>("get", path, options),
  post: <T>(path: string, data?: unknown, options?: RequestOptions) => request<T>("post", path, options, data),
  put: <T>(path: string, data?: unknown, options?: RequestOptions) => request<T>("put", path, options, data),
  delete: <T>(path: string, options?: RequestOptions) => request<T>("delete", path, options),
  patch: <T>(path: string, data?: unknown, options?: RequestOptions) => request<T>("patch", path, options, data),
};
