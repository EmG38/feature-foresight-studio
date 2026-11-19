import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const STEPS = ["Basic Info", "Crew Size", "Roles & Shifts", "Zones & Requirements", "Publish & Pay"] as const;

export function Stepper({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-2 overflow-x-auto">
      {STEPS.map((label, i) => {
        const n = i + 1;
        const state = n < current ? "done" : n === current ? "active" : "upcoming";
        return (
          <li key={label} className="flex items-center gap-2">
            {i > 0 && <span className={cn("h-px w-6 shrink-0 sm:w-10", state === "upcoming" ? "bg-border" : "bg-primary")} />}
            <span className="flex items-center gap-2 whitespace-nowrap">
              <span
                className={cn(
                  "flex h-6 w-6 shrink-0 items-center justify-center rounded-pill text-xs font-semibold",
                  state === "done" && "bg-primary text-primary-foreground",
                  state === "active" && "border-2 border-primary text-primary",
                  state === "upcoming" && "border border-border text-neutral-subtle",
                )}
              >
                {state === "done" ? <Check className="h-3.5 w-3.5" /> : n}
              </span>
              <span className={cn("text-sm font-medium", state === "upcoming" ? "text-neutral-subtle" : "text-foreground")}>{label}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
