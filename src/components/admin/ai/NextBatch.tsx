import { Sparkles } from "lucide-react";
import { ActionButton } from "@/components/ui/why-off";

/** Under a role's batch: the next 50 suggestions, once everyone in this batch is decided. */
export function NextBatch({
  left,
  next,
  onNext,
}: {
  /** People in this batch still waiting for a decision. */
  left: number;
  /** How many the next batch will have. */
  next: number;
  onNext: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3 border-t border-border px-4 py-3">
      <p className="text-sm text-neutral-muted">
        {left > 0
          ? `${left} left to decide in this batch.`
          : "Batch done. More applicants are waiting for this role."}
      </p>
      <ActionButton
        variant="brand-outline"
        off={left > 0 ? "Decide on this batch first" : undefined}
        onClick={onNext}
      >
        <Sparkles className="h-4 w-4" /> Suggest next {next}
      </ActionButton>
    </div>
  );
}
