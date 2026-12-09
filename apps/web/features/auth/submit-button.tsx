"use client";

import { ArrowRight } from "lucide-react";
import { useFormStatus } from "react-dom";

import { Button } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";

export function AuthSubmit({ children, pendingLabel, secondary = false }: { children: string; pendingLabel: string; secondary?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant={secondary ? "outline" : "default"} className={secondary ? "w-full" : "h-11 w-full justify-between"} disabled={pending}>
      {pending ? pendingLabel : children}
      {pending ? <Spinner size="sm" className="text-current" label={pendingLabel} /> : secondary ? null : <ArrowRight />}
    </Button>
  );
}
