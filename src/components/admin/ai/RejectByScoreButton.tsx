import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { CUSTOM, CUTOFFS } from "./cutoffs";
import { WhyOff } from "@/components/ui/why-off";
import { LOW_SCORE, type Candidate } from "@/lib/crew-match/data";
import { cn } from "@/lib/utils";

/** The AI spark, outlined: an AI action that isn't the page's main one. */
function SparkOutline({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={cn("h-4 w-4 shrink-0", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinejoin="round"
    >
      <path d="M12 2C13.4 8.7 15.3 10.6 22 12C15.3 13.4 13.4 15.3 12 22C10.6 15.3 8.7 13.4 2 12C8.7 10.6 10.6 8.7 12 2Z" />
    </svg>
  );
}

/**
 * Rejects everyone in the view under a score. One button: the score is picked in the pop-up, which
 * opens on the usual one, so nothing happens in one click.
 */
export function RejectByScoreButton({
  off,
  onPick,
}: {
  people?: Candidate[];
  /** Why there is nobody to reject. */
  off?: string | undefined;
  /** The score the pop-up opens on. */
  onPick: (score: string) => void;
}) {
  return (
    <WhyOff reason={off}>
      <button
        type="button"
        disabled={!!off}
        onClick={() => onPick(String(LOW_SCORE))}
        className={cn(
          "inline-flex h-9 items-center justify-center gap-2 rounded-lg border bg-background px-3.5 text-[13px] font-medium leading-5 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-error-500 focus-visible:ring-offset-2",
          off
            ? "pointer-events-none border-neutral-200 text-neutral-300"
            : "cursor-pointer border-error-500 text-error-500 hover:bg-error-0 active:bg-error-50",
        )}
      >
        <SparkOutline /> Reject by score
      </button>
    </WhyOff>
  );
}

/**
 * Bulk rejection, step 1: a filter, never an action. "Score below 40" shows only who scored under
 * it; the admin then selects them and rejects them with the usual Reject.
 */
export function ScoreBelowFilter({
  value,
  onChange,
  off,
}: {
  /** The score limit, or null when the filter is off. */
  value: number | null;
  onChange: (v: number | null) => void;
  off?: string | undefined;
}) {
  const [custom, setCustom] = useState("");
  return (
    <Popover>
      <WhyOff reason={off}>
        <PopoverTrigger asChild>
          <button
            type="button"
            disabled={!!off}
            className={cn(
              "inline-flex h-10 items-center gap-2 rounded-lg border px-3.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
              off
                ? "pointer-events-none border-neutral-200 text-neutral-300"
                : value !== null
                  ? "border-[#9645FF] bg-[#F5F3FF] text-[#9645FF]"
                  : "border-border bg-background text-[#121212] hover:bg-muted",
            )}
          >
            <SparkOutline />
            {value === null ? "Score below" : `Score below ${value}`}
            <ChevronDown className="h-4 w-4 opacity-70" />
          </button>
        </PopoverTrigger>
      </WhyOff>
      <PopoverContent align="start" className="w-72 rounded-xl p-3">
        <p id="score-below-filter" className="mb-2 text-[13px] font-medium">
          Show applicants who scored below
        </p>
        <div
          role="radiogroup"
          aria-labelledby="score-below-filter"
          className="grid h-10 grid-cols-4 rounded-lg border border-border bg-background p-0.5"
        >
          {[...CUTOFFS.map(String), CUSTOM].map((v) => {
            const on =
              v === CUSTOM
                ? value !== null && !CUTOFFS.includes(value as (typeof CUTOFFS)[number])
                : value === Number(v);
            return (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => (v === CUSTOM ? setCustom(custom || "50") : onChange(Number(v)))}
                className={cn(
                  "rounded-md text-sm transition-colors",
                  on
                    ? "bg-primary-subtle font-medium text-primary"
                    : "text-neutral-muted hover:bg-muted",
                )}
              >
                {v === CUSTOM ? "Custom" : v}
              </button>
            );
          })}
        </div>
        {custom !== "" && (
          <label className="mt-2 flex items-center gap-2 text-sm">
            <span className="text-neutral-muted">Score</span>
            <input
              type="number"
              min={1}
              max={99}
              value={custom}
              onChange={(e) => {
                setCustom(e.target.value);
                const n = Number(e.target.value);
                if (Number.isInteger(n) && n >= 1 && n <= 99) onChange(n);
              }}
              className="h-9 w-20 rounded-lg border border-border px-2"
            />
          </label>
        )}
        <button
          type="button"
          disabled={value === null}
          onClick={() => {
            setCustom("");
            onChange(null);
          }}
          className="mt-3 w-full rounded-lg border border-border py-2 text-sm disabled:text-neutral-300"
        >
          Clear
        </button>
      </PopoverContent>
    </Popover>
  );
}
