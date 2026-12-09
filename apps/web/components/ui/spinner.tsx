import { cn } from "@/lib/utils";

type SpinnerProps = {
  variant?: "ring" | "dots" | "pulse";
  size?: "sm" | "md" | "lg";
  label?: string;
  className?: string;
};

export function Spinner({ variant = "ring", size = "md", label = "Loading", className }: SpinnerProps) {
  return (
    <span role="status" className={cn("inline-flex items-center justify-center text-primary", className)}>
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" data-variant={variant} className={cn("ui-spinner", size === "sm" && "size-4", size === "md" && "size-6", size === "lg" && "size-9")}>
        {variant === "dots" && <><i /><i /><i /></>}
      </span>
    </span>
  );
}
