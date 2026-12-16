import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { AlertTriangle, X } from "lucide-react";
import type { ZoneGroup } from "@/lib/crew-match/data";

/** Yellow, dismissible hint at the top of every zone view of an event with a single zone. */
export function OneZoneBanner({ zone }: { zone: ZoneGroup }) {
  const [hidden, setHidden] = useState(false);
  if (hidden) return null;
  return (
    <div
      role="status"
      className="mb-4 flex items-start gap-3 rounded-card border border-warning-300 bg-warning-0 px-4 py-3 text-sm"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-500" />
      <div className="flex-1">
        <p className="font-semibold">This event has one zone</p>
        <p className="mt-0.5">
          AI will place everyone in {zone.zone} · {zone.area}. If you want to split staff across
          more areas, create more zones.{" "}
          <Link to="/zones" className="font-medium text-primary hover:underline">
            Create zone
          </Link>
        </p>
      </div>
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
