import { AlertTriangle } from "lucide-react";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { isLowScore, type Candidate } from "@/lib/crew-match/data";

interface Props {
  c: Candidate;
  /** Turns the chip into a "see score details" button. */
  onClick?: (() => void) | undefined;
}

/** The applicant's score, with an amber icon beside it when there's something to check first. */
export function TierChip({ c, onClick }: Props) {
  const cls = cn(
    "inline-flex items-center gap-1.5 whitespace-nowrap rounded-pill px-2.5 py-1 text-xs font-medium",
    isLowScore(c)
      ? "border border-error-200 bg-error-0 text-error-500"
      : c.tier === "ready"
        ? "bg-success-subtle text-success-hover"
        : "bg-warning-subtle text-warning",
    onClick && "score-chip-btn cursor-pointer",
  );
  const body = (
    <>
      <ScoringSpark className="h-3 w-3" />
      {c.score ?? "–"}
      {c.tier === "ready" && " · Ready"}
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
