import { AlertTriangle, Info, UserPlus } from "lucide-react";
import { ScoringSpark } from "@/components/admin/AutoScoredBadge";
import { chipClass, type ChipTone } from "@/components/admin/Chip";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { Candidate } from "@/lib/crew-match/data";
import { BANDS, bandOf, type Band } from "@/lib/crew-match/score";
import { NEW_UNDER, pastEvents } from "@/lib/crew-match/newcomers";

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

/** The light blue that marks new applicants: "New", and the score of people under 5 events. */
const NEW_TONE = "bg-[#E0F2FE] text-[#0369A1]";
const UNDER_5 = `Worked fewer than ${NEW_UNDER} events`;

/** What a person's past events make their chip: 5+ "old", 1 to 4 "fresh", 0 "new". */
export type ScoreKind = "old" | "fresh" | "new";
const scoreKind = (id: string): ScoreKind => {
  const n = pastEvents(id);
  return n === 0 ? "new" : n < NEW_UNDER ? "fresh" : "old";
};
const BRAND_NEW = "Brand new: no past events yet, so no score.";

/**
 * The one score chip, for every applicant: the AI mark on the left, the score (or "New" when
 * there is none yet), and for new applicants the new-person mark on the right, in light blue.
 * Experienced people keep the colour of their score.
 */
export function ScoreChip({
  score,
  className,
  kind = "old",
}: {
  score: number | undefined;
  className?: string;
  kind?: ScoreKind;
}) {
  const band = score != null ? bandOf(score) : "review";
  const isNew = kind !== "old";
  const tip = kind === "new" ? BRAND_NEW : UNDER_5;
  return (
    <span className={cn(chipClass(BAND_TONE[band], className), "score-chip", isNew && NEW_TONE)}>
      <ScoringSpark className="h-3 w-3" />
      {kind === "new" ? "New" : (score ?? "–")}
      {isNew && (
        <TooltipProvider delayDuration={150}>
          <Tooltip>
            <TooltipTrigger asChild>
              <span role="img" tabIndex={-1} aria-label={tip} className="inline-flex">
                <UserPlus className="h-3 w-3" />
              </span>
            </TooltipTrigger>
            <TooltipContent className="max-w-64 bg-neutral-950 px-3 py-2 leading-4 text-white">
              {tip}
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      )}
    </span>
  );
}

/** The score where only the score shows (a menu). */
export function PersonScore({ c }: { c: Candidate }) {
  return <ScoreChip score={c.score} kind={scoreKind(c.id)} />;
}

/** The applicant's score, with an amber icon beside it when there's something to check first. */
export function TierChip({ c, onClick: click }: Props) {
  const kind = scoreKind(c.id);
  // Brand new: nothing behind a score to show.
  const onClick = kind === "new" ? undefined : click;
  return (
    <span className="inline-flex items-center gap-1.5">
      {/* One slot width for every chip, so the amber icon lines up down the column. */}
      <span className="inline-flex w-20 shrink-0">
        {onClick ? (
          <button
            type="button"
            title="See score details"
            aria-label={`Score ${c.score ?? "not set"}${kind === "fresh" ? `. ${UNDER_5}` : ""}. See details for ${c.name}`}
            onClick={onClick}
            className="rounded-pill"
          >
            <ScoreChip score={c.score} kind={kind} className="score-chip-btn cursor-pointer" />
          </button>
        ) : (
          <ScoreChip score={c.score} kind={kind} />
        )}
      </span>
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
              {/* The same blue as the New and under-5 chips. */}
              <li className="flex items-center gap-2">
                <span className="h-3 w-3 shrink-0 rounded-pill bg-[#0369A1]" />
                <span>
                  <strong className="font-medium">New.</strong> Fewer than {NEW_UNDER} events.
                </span>
              </li>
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
