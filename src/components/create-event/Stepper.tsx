import type React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export const STEPS = ["Basic Info", "Crew Size", "Roles & Shifts", "Zones & Requirements", "Publish & Pay"] as const;
/** Edit event skips Crew Size and Publish & Pay: the event is already paid for. */
export const EDIT_STEPS = ["Basic Info", "Roles & Shifts", "Zones & Requirements"] as const;

/** Centered stepper: circle above label, green check for done, solid dark circle for the current step. */
export function Stepper({
  current,
  steps = STEPS,
  onPick,
  errors = [],
}: {
  current: number;
  steps?: readonly string[];
  /** Edit event: click a step to jump to it, forward or back. */
  onPick?: ((n: number) => void) | undefined;
  /** Steps with a problem get a small red dot (index 0 = step 1). */
  errors?: readonly boolean[];
}) {
  return (
    <ol className="mx-auto flex max-w-3xl items-start overflow-x-auto">
      {steps.map((label, i) => {
        const n = i + 1;
        // A passed step with a problem isn't "done": it keeps its number, outlined, with the red dot.
        const state = n === current ? "active" : n < current && !errors[i] ? "done" : "upcoming";
        return (
          <li key={label} className="relative flex min-w-[96px] flex-1 flex-col items-center gap-2">
            {i > 0 && (
              <span className={cn("absolute top-4 h-px w-[calc(100%-40px)]", state === "upcoming" ? "bg-border" : "bg-success")} style={{ right: "calc(50% + 20px)" }} />
            )}
            <Pick n={n} label={label} onPick={onPick} current={n === current}>
            <span
              className={cn(
                "relative flex h-8 w-8 items-center justify-center rounded-pill text-xs font-semibold",
                state === "done" && "border-2 border-success bg-success-subtle text-success",
                state === "active" && "bg-[#31237d] text-white ring-4 ring-primary-subtle",
                state === "upcoming" && "border border-border bg-background text-neutral-subtle",
              )}
            >
              {state === "done" ? <Check className="h-4 w-4" /> : n}
              {errors[i] && (
                <span aria-label="Has errors" className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full border-2 border-background bg-destructive" />
              )}
            </span>
            <span className={cn("whitespace-nowrap text-xs", state === "upcoming" && "text-neutral-subtle", state === "done" && "text-success", state === "active" && "font-medium text-[#31237d]", onPick && "group-hover:text-primary")}>{label}</span>
            </Pick>
          </li>
        );
      })}
    </ol>
  );
}

/** A step's circle and label: a button when steps can be picked. */
function Pick({ n, label, onPick, current, children }: { n: number; label: string; onPick: ((n: number) => void) | undefined; current: boolean; children: React.ReactNode }) {
  if (!onPick) return <>{children}</>;
  return (
    <button
      type="button"
      aria-label={`Step ${n}: ${label}`}
      aria-current={current ? "step" : undefined}
      onClick={() => onPick(n)}
      className="group relative flex cursor-pointer flex-col items-center gap-2 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
    >
      {children}
    </button>
  );
}
