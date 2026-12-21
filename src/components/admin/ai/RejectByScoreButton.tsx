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
