import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";

const CAPTION = {
  1: "Two AI modes: by role or by zone",
  2: "One zone-first AI view, with a single-zone hint",
} as const;

/** Segmented "Proposal 1 | Proposal 2" switch at the top of Applicants, plus Proposal 2's demo-event toggle. */
export function ProposalSwitch({
  proposal,
  onChange,
  layout,
  onLayout,
}: {
  proposal: 1 | 2;
  onChange: (p: 1 | 2) => void;
  layout: "five" | "one";
  onLayout: (l: "five" | "one") => void;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2">
      <div
        role="radiogroup"
        aria-label="Proposal"
        className="inline-flex gap-1 rounded-pill bg-muted p-1 text-xs font-medium"
      >
        {([1, 2] as const).map((p) => (
          <button
            key={p}
            type="button"
            role="radio"
            aria-checked={proposal === p}
            onClick={() => onChange(p)}
            className={cn(
              "rounded-pill px-3.5 py-1.5 transition-colors",
              proposal === p
                ? "bg-background text-foreground shadow-sm"
                : "text-neutral-muted hover:text-foreground",
            )}
          >
            Proposal {p}
          </button>
        ))}
      </div>
      <p className="text-xs text-neutral-muted">{CAPTION[proposal]}</p>
      {proposal === 2 && (
        <div className="ml-auto flex items-center gap-2 text-xs text-neutral-muted">
          Demo event:
          <div className="inline-flex gap-1 rounded-pill border border-border p-0.5">
            {(
              [
                ["five", "5 zones"],
                ["one", "1 zone"],
              ] as const
            ).map(([v, label]) => (
              <button
                key={v}
                type="button"
                onClick={() => onLayout(v)}
                className={cn(
                  "rounded-pill px-2.5 py-1 font-medium",
                  layout === v ? "bg-primary text-primary-foreground" : "hover:text-foreground",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/** Proposal 2: yellow, dismissible hint shown at the top of the AI section when the event has one zone. */
export function OneZoneBanner() {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <div
      role="status"
      className="mb-4 flex items-start gap-3 rounded-card border border-warning-300 bg-warning-0 px-4 py-3 text-sm"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-500" />
      <p className="flex-1">
        This event has only 1 zone. To let AI assign applicants across zones, add zones in Event
        settings.{" "}
        <Link to="/zones" className="font-medium text-primary hover:underline">
          Add zones
        </Link>
      </p>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => setHidden(true)}
        className="rounded p-0.5 text-neutral-muted hover:bg-warning-100 hover:text-foreground"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  );
}
