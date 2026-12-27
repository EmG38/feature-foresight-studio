import { UserPlus } from "lucide-react";
import { PopupModal } from "@/components/ui/popup-modal";
import type { Candidate, Role, ZoneGroup } from "@/lib/crew-match/data";
import { bandOf, scoreBreakdown } from "@/lib/crew-match/score";
import { NEW_UNDER, pastEvents } from "@/lib/crew-match/newcomers";
import { cn } from "@/lib/utils";
import { FACTORS, type FactorId } from "@/lib/weights/weights";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  candidate: Candidate;
  role: Role;
  /** The zone they have, or the one the AI suggests. */
  zone?: ZoneGroup | undefined;
}

/** The factor names, the same as in How scoring works. */
const LABEL = Object.fromEntries(FACTORS.map((f) => [f.id, f.label])) as Record<FactorId, string>;

/**
 * Score details: the summary first (the score), then what it is made of, one row per factor.
 * View only, so the one button is Close. Brand-new applicants have no score, so it never opens
 * for them.
 */
export function ApplicantDetailDialog({ open, onOpenChange, candidate: c, role }: Props) {
  const band = bandOf(c.score ?? 0);
  const events = pastEvents(c.id);
  return (
    <PopupModal
      open={open}
      onClose={() => onOpenChange(false)}
      tone="ai"
      title={c.name}
      description={`${c.staffId} · ${role}`}
    >
      {c.score != null && (
        <div className="flex flex-col gap-4">
          <div className="flex items-center gap-3">
            <p className="flex items-baseline gap-1 tabular-nums">
              <span
                className={cn(
                  "text-3xl font-semibold leading-9",
                  band === "low" ? "text-error-500" : band === "ready" ? "text-success" : "",
                )}
              >
                {c.score}
              </span>
              <span className="text-sm text-neutral-muted">/ 100</span>
            </p>
            {events > 0 && events < NEW_UNDER && (
              <span className="inline-flex h-6 items-center gap-1.5 rounded-pill bg-[#E0F2FE] px-2.5 text-xs font-medium text-[#0369A1]">
                <UserPlus className="h-3 w-3" />
                Worked fewer than {NEW_UNDER} events
              </span>
            )}
          </div>

          <ul className="flex flex-col gap-3" aria-label="Score breakdown">
            {scoreBreakdown(c, role).map((f) => (
              <li key={f.id}>
                <div className="flex items-center justify-between gap-3 leading-5">
                  <span className="text-[#121212]">{LABEL[f.id]}</span>
                  <span className="tabular-nums text-neutral-muted">
                    <strong className="font-medium text-[#121212]">{f.points}</strong> / {f.max}
                  </span>
                </div>
                <div className="mt-1.5 h-1 overflow-hidden rounded-pill bg-neutral-100">
                  <div
                    className="h-full rounded-pill bg-primary"
                    style={{ width: `${(f.points / f.max) * 100}%` }}
                  />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </PopupModal>
  );
}
