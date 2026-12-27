import { PopupModal } from "@/components/ui/popup-modal";
import { ScoreChip } from "@/components/admin/TierChip";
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
  /** Their shift, shown next to the role. */
  shift?: string | undefined;
  /** The zone they have, or the one the AI suggests. */
  zone?: ZoneGroup | undefined;
}

/** The factor names, the same as in How scoring works. */
const LABEL = Object.fromEntries(FACTORS.map((f) => [f.id, f.label])) as Record<FactorId, string>;

/**
 * Score details: the summary first (the score), then what it is made of, one row per factor.
 * View only, so the one button is Close. For brand-new applicants it only says they're new.
 */
/** The score in its chip's colour: the one strong colour in the pop-up. */
const SCORE_TEXT = {
  ready: "text-success-hover",
  review: "text-neutral-700",
  low: "text-error-700",
};

export function ApplicantDetailDialog({ open, onOpenChange, candidate: c, role, shift }: Props) {
  const band = bandOf(c.score ?? 0);
  const events = pastEvents(c.id);
  return (
    <PopupModal
      open={open}
      onClose={() => onOpenChange(false)}
      tone="ai"
      title={c.name}
      subtitle={[c.staffId, role, shift].filter(Boolean).join(" · ")}
    >
      {events === 0 ? (
        // Brand new: only that, no factors to show.
        <div className="mb-2 flex flex-col gap-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-sm leading-5 text-[#64748B]">Match score</span>
            <ScoreChip score={undefined} kind="new" />
          </div>
          <p className="text-sm leading-5 text-[#64748B]">
            Brand new applicant. No past events yet, so there&apos;s no score.
          </p>
        </div>
      ) : (
        c.score != null && (
          <div className="mb-2 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm leading-5 text-[#64748B]">Match score</span>
              <span className="flex items-center gap-2">
                {events > 0 && events < NEW_UNDER && (
                  <span
                    title={`Worked fewer than ${NEW_UNDER} events`}
                    className="inline-flex h-6 items-center gap-1 rounded-pill bg-[#E0F2FE] px-2 text-xs font-medium text-[#0369A1]"
                  >
                    Fewer than {NEW_UNDER} events
                  </span>
                )}
                <span className="tabular-nums">
                  <span className={cn("text-2xl font-semibold leading-8", SCORE_TEXT[band])}>
                    {c.score}
                  </span>
                  <span className="text-sm text-[#94A3B8]"> / 100</span>
                </span>
              </span>
            </div>

            <ul
              className="flex flex-col gap-4 rounded-xl border border-[#E2E8F0] p-4"
              aria-label="Score breakdown"
            >
              {scoreBreakdown(c, role).map((f) => (
                <li key={f.id}>
                  <div className="flex items-center justify-between gap-3 text-sm leading-5">
                    <span className="text-[#121212]">{LABEL[f.id]}</span>
                    <span className="tabular-nums text-[#94A3B8]">
                      <span className="font-medium text-[#121212]">{f.points}</span> / {f.max}
                    </span>
                  </div>
                  <div className="mt-2 h-1 overflow-hidden rounded-[99px] bg-[#F1F5F9]">
                    <div
                      className="h-full rounded-[99px] bg-[#64748B]"
                      style={{ width: `${(f.points / f.max) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )
      )}
    </PopupModal>
  );
}
