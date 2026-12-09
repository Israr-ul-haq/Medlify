import type { IncomingMessage } from "node:http";

import { HttpError } from "./error.ts";

const maxBodyBytes = 2 * 1024 * 1024;

export async function readJson(request: IncomingMessage): Promise<unknown> {
  const contentType = request.headers["content-type"]?.split(";", 1)[0].trim().toLowerCase();
  if (contentType !== "application/json") {
    throw new HttpError(415, "UNSUPPORTED_MEDIA_TYPE", "Send the request as application/json.");
  }

  const chunks: Buffer[] = [];
  let length = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    length += buffer.length;
    if (length > maxBodyBytes) {
      request.resume();
      throw new HttpError(413, "BODY_TOO_LARGE", "The request body exceeds 2 MB.");
    }
    chunks.push(buffer);
  }

  try {
    return JSON.parse(Buffer.concat(chunks, length).toString("utf8"));
  } catch {
    throw new HttpError(400, "INVALID_JSON", "The request body must contain valid JSON.");
  }
}
