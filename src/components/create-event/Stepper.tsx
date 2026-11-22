import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const STEPS = ["Basic Info", "Crew Size", "Roles & Shifts", "Zones & Requirements", "Publish & Pay"] as const;

/** Centered stepper: circle above label, green check for done, solid dark circle for the current step. */
export function Stepper({ current }: { current: number }) {
  return (
    <ol className="mx-auto flex max-w-3xl items-start overflow-x-auto">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const state = n < current ? "done" : n === current ? "active" : "upcoming";
        return (
          <li key={label} className="relative flex min-w-[96px] flex-1 flex-col items-center gap-2">
            {i > 0 && (
              <span className={cn("absolute top-4 h-px w-[calc(100%-40px)]", state === "upcoming" ? "bg-border" : "bg-success")} style={{ right: "calc(50% + 20px)" }} />
            )}
            <span
              className={cn(
                "relative flex h-8 w-8 items-center justify-center rounded-pill text-xs font-semibold",
                state === "done" && "border-2 border-success bg-success-subtle text-success",
                state === "active" && "bg-primary-hover text-primary-foreground ring-4 ring-primary-subtle",
                state === "upcoming" && "border border-border bg-background text-neutral-subtle",
              )}
            >
              {state === "done" ? <Check className="h-4 w-4" /> : n}
            </span>
            <span className={cn("whitespace-nowrap text-[11px]", state === "upcoming" ? "text-neutral-subtle" : "text-foreground", state === "active" && "font-medium")}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}
