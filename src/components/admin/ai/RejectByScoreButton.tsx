import { ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { WhyOff } from "@/components/ui/why-off";
import { LOW_SCORE, scoredBelow, type Candidate } from "@/lib/crew-match/data";
import { cn } from "@/lib/utils";
import { CUSTOM, CUTOFFS } from "./cutoffs";
import { MENU, MenuItem } from "./RowMenu";

const PART =
  "inline-flex h-full items-center justify-center text-[13px] font-medium leading-5 transition-colors enabled:cursor-pointer enabled:hover:bg-error-0 enabled:active:bg-error-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-error-500";

/**
 * Rejects everyone in the view under a score. Split like "Accept all": the main part starts on the
 * usual score, the arrow lists the others. Both open the same pop-up, so nothing happens in one click.
 */
export function RejectByScoreButton({
  people,
  off,
  onPick,
}: {
  people: Candidate[];
  /** Why there is nobody to reject. */
  off?: string | undefined;
  /** A score from CUTOFFS, or CUSTOM. */
  onPick: (score: string) => void;
}) {
  return (
    <WhyOff reason={off}>
      <div
        role="group"
        aria-label="Reject by score"
        className={cn(
          "inline-flex h-9 items-stretch overflow-hidden rounded-lg border bg-background",
          off
            ? "pointer-events-none border-neutral-200 text-neutral-300"
            : "border-error-500 text-error-500",
        )}
      >
        <button
          type="button"
          disabled={!!off}
          onClick={() => onPick(String(LOW_SCORE))}
          className={cn(PART, "px-3.5")}
        >
          Reject by score
        </button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              disabled={!!off}
              aria-label="Reject by score: choose a score"
              className={cn(
                PART,
                "w-9 border-l data-[state=open]:bg-error-0",
                off ? "border-neutral-200" : "border-error-200",
              )}
            >
              <ChevronDown className="h-4 w-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={4} className={cn(MENU, "min-w-52")}>
            {CUTOFFS.map((score) => {
              const n = scoredBelow(people, score).length;
              return (
                <MenuItem
                  key={score}
                  off={n === 0 ? `No one scores below ${score}` : undefined}
                  onSelect={() => onPick(String(score))}
                  className="justify-between gap-6"
                >
                  Score below {score}
                  <span className="tabular-nums text-neutral-muted">({n})</span>
                </MenuItem>
              );
            })}
            <MenuItem onSelect={() => onPick(CUSTOM)}>Custom…</MenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </WhyOff>
  );
}
