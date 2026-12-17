import { AlertTriangle, Info } from "lucide-react";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { chipClass, type ChipTone } from "@/components/admin/Chip";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { Candidate } from "@/lib/crew-match/data";
import { BANDS, bandOf, type Band } from "@/lib/crew-match/score";

const BAND_TONE: Record<Band, ChipTone> = { ready: "success", review: "neutral", low: "error" };
const DOT: Record<Band, string> = {
  ready: "bg-success-500",
  review: "bg-neutral-400",
  low: "bg-error-500",
};

interface Props {
  c: Candidate;
  /** Turns the chip into a "see score details" button. */
  onClick?: (() => void) | undefined;
}

/** The AI mark and the number. The colour says how strong the match is. */
export function ScoreChip({ score, className }: { score: number | undefined; className?: string }) {
  const band = score != null ? bandOf(score) : "review";
  return (
    <span className={chipClass(BAND_TONE[band], className)}>
      <ScoringSpark className="h-3 w-3" />
      {score ?? "–"}
    </span>
  );
}

/** The applicant's score, with an amber icon beside it when there's something to check first. */
export function TierChip({ c, onClick }: Props) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {onClick ? (
        <button
          type="button"
          title="See score details"
          aria-label={`Score ${c.score ?? "not set"}. See details for ${c.name}`}
          onClick={onClick}
          className="rounded-pill"
        >
          <ScoreChip score={c.score} className="score-chip-btn cursor-pointer" />
        </button>
      ) : (
        <ScoreChip score={c.score} />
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

/** The Score column title, with the three colours explained behind the (i). */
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
                  <span className={cn("h-3 w-3 shrink-0 rounded-pill", DOT[b])} />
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
export function HeadsUpNote({
  plain = false,
  children,
}: {
  /** Without the "Heads up:" start. */
  plain?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div
      role="note"
      className="flex gap-2.5 rounded-xl border border-warning-300 bg-warning-0 px-3.5 py-3 text-sm"
    >
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning-500" />
      <p>
        {!plain && <strong className="font-medium">Heads up: </strong>}
        {children}
      </p>
    </div>
  );
}
