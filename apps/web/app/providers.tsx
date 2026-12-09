"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState, type ReactNode } from "react";

import { useColorMode } from "@/lib/color-mode";

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({
    defaultOptions: { queries: { retry: false } },
  }));

  const { mode } = useColorMode("platform");

  useEffect(() => {
    document.documentElement.dataset.colorMode = mode;
  }, [mode]);

  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
