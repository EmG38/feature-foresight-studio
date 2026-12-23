import { Shuffle, Sparkles } from "lucide-react";
import { ActionButton } from "@/components/ui/why-off";
import { BATCH } from "@/lib/crew-match/batch";

/**
 * Under every role's table in AI mode, always shown: "Suggest next 50" adds the next batch to the
 * same table at any time (whoever is still waiting stays), and Reshuffle swaps the people still
 * waiting for others. Each is only off with a reason.
 */
export function NextBatch({
  waiting,
  after,
  full,
  onNext,
  onSwap,
}: {
  /** People in the table still waiting for a decision. */
  waiting: number;
  /** Suggestions not shown yet. */
  after: number;
  /** Every place of this role is filled. */
  full: boolean;
  onNext: () => void;
  onSwap: () => void;
}) {
  const next = after > 0 ? Math.min(BATCH, after) : BATCH;
  const nextOff = full ? "Role is full" : after === 0 ? "No more applicants" : undefined;
  const swapOff =
    waiting === 0
      ? "No one waiting to swap"
      : after === 0
        ? "No other applicants to swap in"
        : undefined;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
      <p className="text-sm text-neutral-muted">
        {full
          ? "All places for this role are filled."
          : waiting > 0
            ? `${waiting} waiting for a decision${after > 0 ? ` · ${after} more suggested after this` : ""}.`
            : after > 0
              ? `Batch done. ${after} more suggested for this role.`
              : "No more applicants for this role."}
      </p>
      <div className="flex items-center gap-2">
        <ActionButton variant="brand-outline" off={swapOff} onClick={onSwap}>
          <Shuffle className="h-4 w-4" /> Reshuffle
        </ActionButton>
        <ActionButton variant="brand-outline" off={nextOff} onClick={onNext}>
          <Sparkles className="h-4 w-4" /> Suggest next {next}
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
