import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, X } from "lucide-react";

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
