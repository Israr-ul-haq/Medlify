import type { ServerResponse } from "node:http";
import type { ApiFailure, ApiResponse } from "@medlify/api-client";

function sendJson<T>(response: ServerResponse, status: number, body: ApiResponse<T>): void {
  const json = JSON.stringify(body);
  response.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
  });
  response.end(response.req.method === "HEAD" ? undefined : json);
}

export function sendSuccess<T>(response: ServerResponse, status: number, data: T): void {
  sendJson<T | null>(response, status, { success: true, data: data ?? null, error: null });
}

export function sendError(response: ServerResponse, status: number, error: ApiFailure["error"]): void {
  sendJson(response, status, { success: false, data: null, error });
}
