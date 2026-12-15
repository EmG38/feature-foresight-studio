import { Link } from "@tanstack/react-router";
import { AlertTriangle, X } from "lucide-react";
import type { OverCapacity } from "@/lib/crew-match/data";

interface Props {
  over: OverCapacity;
  /** True while the list below shows only the extra people. */
  showing: boolean;
  onToggleShow: () => void;
  onDismiss: () => void;
}

/** Joined: more people joined than the zones have places for. Stays relevant until that's solved. */
export function OverCapacityBanner({ over, showing, onToggleShow, onDismiss }: Props) {
  return (
    <div
      role="status"
      className="mb-4 flex items-start gap-3 rounded-card border border-warning-300 bg-warning-0 px-4 py-3 text-sm"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-500" />
      <div className="flex-1">
        <p className="font-semibold">
          {over.total === 1
            ? "1 joined applicant exceeds your zone capacity"
            : `${over.total} joined applicants exceed your zone capacity`}
        </p>
        <p className="mt-0.5">
          {over.roles.map((r) => `${r.role}: ${r.over} over`).join(", ")}. Add zone capacity in
          Event settings or remove extra applicants.
        </p>
      </div>
      <button
        type="button"
        aria-pressed={showing}
        onClick={onToggleShow}
        className="font-medium text-primary hover:underline"
      >
        {showing ? "Show everyone" : "Show them"}
      </button>
      <Link to="/zones" className="font-medium text-primary hover:underline">
        Adjust zones
      </Link>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={onDismiss}
        className="rounded p-0.5 text-neutral-muted hover:bg-warning-100 hover:text-foreground"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
