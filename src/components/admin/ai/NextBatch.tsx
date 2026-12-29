import { Sparkles } from "lucide-react";
import { ActionButton } from "@/components/ui/why-off";
import { BATCH, nextOff, nextSize } from "@/lib/crew-match/batch";

/**
 * Under every role's table in AI mode while the role still has open places (a full role shows
 * none: its "Filled" chip says it). "Suggest next N" brings the next batch, counted from the
 * role's real open places (rejected people free theirs again). It stays dimmed until everyone in
 * the current batch is accepted or rejected.
 */
export function NextBatch({
  open,
  waiting,
  available,
  onNext,
}: {
  /** Places still to fill: needed minus accepted. */
  open: number;
  /** In the table, waiting for a decision. */
  waiting: number;
  /** Matching applicants not suggested yet. */
  available: number;
  onNext: (n: number) => void;
}) {
  const p = { open, waiting, available };
  const n = nextSize(p);
  const off = nextOff(p);
  const free = Math.max(open - waiting, 0);
  if (open <= 0) return null;
  // While it's dimmed the batch has no size yet: name the most it can bring.
  const size = n > 0 ? n : Math.min(BATCH, open);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
      <p className="text-sm text-neutral-muted">
        {[
          waiting > 0 && `${waiting} waiting for a decision`,
          free > 0 && `${free} ${free === 1 ? "place" : "places"} still free`,
        ]
          .filter(Boolean)
          .join(" · ") + "."}
      </p>
      <div className="flex items-center gap-2">
        <ActionButton variant="brand-outline" off={off} onClick={() => onNext(n)}>
          <Sparkles className="h-4 w-4" /> Suggest next {size}
        </ActionButton>
      </div>
    </div>
  );
}
