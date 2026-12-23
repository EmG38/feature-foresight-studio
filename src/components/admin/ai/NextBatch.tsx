import { Shuffle, Sparkles } from "lucide-react";
import { ActionButton } from "@/components/ui/why-off";
import { BATCH, nextOff, nextSize } from "@/lib/crew-match/batch";

/**
 * Under every role's table in AI mode, always shown. "Suggest next N" adds the next batch to the
 * same table, counted from the role's real open places: rejected people free their places again.
 * Whoever is still waiting stays. Reshuffle swaps the people still waiting for others.
 */
export function NextBatch({
  open,
  waiting,
  available,
  onNext,
  onSwap,
}: {
  /** Places still to fill: needed minus accepted. */
  open: number;
  /** In the table, waiting for a decision. */
  waiting: number;
  /** Matching applicants not suggested yet. */
  available: number;
  onNext: (n: number) => void;
  onSwap: () => void;
}) {
  const p = { open, waiting, available };
  const n = nextSize(p);
  const off = nextOff(p);
  const swapOff =
    waiting === 0
      ? "No one waiting to swap"
      : available === 0
        ? "No other applicants to swap in"
        : undefined;
  const free = Math.max(open - waiting, 0);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
      <p className="text-sm text-neutral-muted">
        {open <= 0
          ? "All places for this role are filled."
          : [
              waiting > 0 && `${waiting} waiting for a decision`,
              free > 0 && `${free} ${free === 1 ? "place" : "places"} still free`,
            ]
              .filter(Boolean)
              .join(" · ") + "."}
      </p>
      <div className="flex items-center gap-2">
        <ActionButton variant="brand-outline" off={swapOff} onClick={onSwap}>
          <Shuffle className="h-4 w-4" /> Reshuffle
        </ActionButton>
        <ActionButton variant="brand-outline" off={off} onClick={() => onNext(n)}>
          <Sparkles className="h-4 w-4" /> Suggest next {n || BATCH}
        </ActionButton>
      </div>
    </div>
  );
}

/** A small tag on people who are still waiting from an earlier batch. */
export function BatchTag({ n }: { n: number }) {
  return (
    <span className="ml-2 inline-flex rounded-pill bg-muted px-2 py-0.5 text-[11px] font-medium text-neutral-muted">
      Batch {n}
    </span>
  );
}
