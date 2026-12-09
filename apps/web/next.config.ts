import type { NextConfig } from "next";

const config: NextConfig = {
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  logging: { serverFunctions: false },
  transpilePackages: ["@medlify/api-client"],
  async rewrites() {
    const origin = process.env.MEDLIFY_API_URL ?? "http://127.0.0.1:8000";
    return [{
      source: "/api/v1/:path*",
      destination: new URL("/api/v1/:path*", origin).toString(),
    }];
  },
};

export default config;
