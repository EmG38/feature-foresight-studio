import { AlertTriangle, Info } from "lucide-react";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { Candidate } from "@/lib/crew-match/data";
import { BANDS, bandOf, type Band } from "@/lib/crew-match/score";

const BAND_CLASS: Record<Band, string> = {
  ready: "bg-success-subtle text-success-hover",
  review: "bg-neutral-100 text-neutral-700",
  low: "border border-error-200 bg-error-0 text-error-500",
};

interface Props {
  c: Candidate;
  /** Turns the chip into a "see score details" button. */
  onClick?: (() => void) | undefined;
}

/** The applicant's score and its band ("88 · Ready"), with an amber icon beside it when there's something to check first. */
export function TierChip({ c, onClick }: Props) {
  const band = c.score != null ? bandOf(c.score) : "review";
  const cls = cn(
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-pill px-2.5 py-1 text-xs font-medium",
    BAND_CLASS[band],
    onClick && "score-chip-btn cursor-pointer",
  );
  const body = (
    <>
      <ScoringSpark className="h-3 w-3" />
      {c.score ?? "–"} · {BANDS[band].label}
    </>
  );
  return (
    <span className="inline-flex items-center gap-1.5">
      {onClick ? (
        <button
          type="button"
          title="See score details"
          aria-label={`Score details for ${c.name}`}
          onClick={onClick}
          className={cls}
        >
          {body}
        </button>
      ) : (
        <span className={cls}>{body}</span>
      )}
      {c.headsUp && (
        <TooltipProvider delayDuration={150}>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={`Heads up: ${c.headsUp}`}
                className="rounded p-0.5 text-warning-500"
              >
                <AlertTriangle className="h-4 w-4" />
              </button>
            </TooltipTrigger>
            <TooltipContent className="max-w-64 bg-neutral-950 px-3 py-2 leading-4 text-white">
              Heads up: {c.headsUp}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
    </span>
  );
}

/** The Score column title, with the three bands explained behind the (i). */
export function ScoreHeading() {
  return (
    <span className="inline-flex items-center gap-1">
      Score
      <TooltipProvider delayDuration={150}>
        <Tooltip>
          <TooltipTrigger asChild>
            <button type="button" aria-label="What the scores mean" className="rounded p-0.5">
              <Info className="h-3.5 w-3.5" />
            </button>
          </TooltipTrigger>
          <TooltipContent className="bg-neutral-950 px-3 py-2.5 text-white">
            <ul className="flex flex-col gap-2">
              {(["ready", "review", "low"] as const).map((b) => (
                <li key={b} className="flex items-center gap-2">
                  <span
                    className={cn(
                      "w-16 rounded-pill px-2 py-0.5 text-center text-xs font-medium",
                      BAND_CLASS[b],
                    )}
                  >
                    {BANDS[b].label}
                  </span>
                  <span>
                    <strong className="font-medium">{BANDS[b].range}.</strong> {BANDS[b].help}
                  </span>
                </li>
              ))}
            </ul>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </span>
  );
}

/** Amber note used in pop-ups for the same thing. It informs; it never blocks. */
export function HeadsUpNote({ children }: { children: React.ReactNode }) {
  return (
    <div
      role="note"
      className="flex gap-2.5 rounded-xl border border-warning-300 bg-warning-0 px-3.5 py-3 text-sm"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-500" />
      <p>
        <strong className="font-medium">Heads up:</strong> {children}
      </p>
    </div>
  );
}
