import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type CrewSizeMode = "roles" | "custom";

export function CrewSizeStep({
  mode, onModeChange, onBack, onNext,
}: { mode: CrewSizeMode; onModeChange: (mode: CrewSizeMode) => void; onBack: () => void; onNext: () => void }) {
  return (
    <div className="max-w-xl">
      <h2 className="text-lg font-semibold">Crew Size</h2>
      <p className="mt-1 text-sm text-neutral-muted">Decide how the total crew size for this event is determined.</p>
      <div className="mt-6 flex flex-col gap-3">
        <button
          type="button" onClick={() => onModeChange("roles")}
          className={cn("rounded-card border px-4 py-3.5 text-left transition-colors", mode === "roles" ? "border-primary bg-primary-subtle" : "border-border hover:bg-muted")}
        >
          <p className="text-sm font-semibold">Let roles define crew size <span className="ml-1 rounded-pill bg-success-subtle px-2 py-0.5 text-[11px] font-medium text-success-hover">Recommended</span></p>
          <p className="mt-0.5 text-xs text-neutral-muted">Total crew size is the sum of what you set per role in the next step.</p>
        </button>
        <button
          type="button" onClick={() => onModeChange("custom")}
          className={cn("rounded-card border px-4 py-3.5 text-left transition-colors", mode === "custom" ? "border-primary bg-primary-subtle" : "border-border hover:bg-muted")}
        >
          <p className="text-sm font-semibold">Set a custom total</p>
          <p className="mt-0.5 text-xs text-neutral-muted">Pick a fixed crew size up front, then split it across roles yourself.</p>
        </button>
      </div>
      <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
        <Button variant="outline" onClick={onBack}>Back</Button>
        <Button onClick={onNext}>Next Step: Roles & Shifts</Button>
      </div>
    </div>
  );
}
