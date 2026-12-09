import type { IncomingMessage, ServerResponse } from "node:http";

export type ApiRoute = {
  path: string;
  methods: readonly string[];
  handle: (
    request: IncomingMessage,
    response: ServerResponse,
    url: URL,
    params: Record<string, string | undefined>,
  ) => void | Promise<void>;
};

export function matchRoute(routes: readonly ApiRoute[], pathname: string) {
  const segments = pathname.split("/");
  for (const route of routes) {
    const pattern = route.path.split("/");
    if (pattern.length !== segments.length) continue;

    const params: Record<string, string | undefined> = {};
    const matches = pattern.every((segment, index) => {
      if (!segment.startsWith(":")) return segment === segments[index];
      params[segment.slice(1)] = segments[index];
      return segments[index] !== "";
    });
    if (matches) return { route, params };
  }
}
