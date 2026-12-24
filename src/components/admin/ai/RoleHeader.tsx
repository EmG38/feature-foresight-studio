import type { ReactNode } from "react";
import { CircleCheck, X } from "lucide-react";
import { Chip } from "@/components/admin/Chip";
import { cn } from "@/lib/utils";
import { RoleName } from "./RoleName";
import { FoldButton } from "./Fold";
import { foldOnClick } from "./fold-click";

interface Props {
  role: string;
  /** Filled out of needed, shown as "3/5"; green with "Filled" once complete. Leave out where it doesn't apply. */
  count?: { filled: number; quota: number } | undefined;
  /** How many the AI suggests for the open places, shown apart so "2/5" is never read as suggestions. */
  suggested?: number | undefined;
  /** The zone role's shift: "Usher · Morning". */
  shift?: string | undefined;
  /** Which batch of suggestions this is, when the role needs more than one. */
  batch?: { n: number; of: number } | undefined;
  /** Leave out when the section doesn't fold. */
  open?: boolean;
  onToggle?: () => void;
  /** Nothing under the header: no line. */
  bare?: boolean;
  /** Inside the board's panel: says which zone, and can be closed. */
  panel?: { zone: string; onClose: () => void } | undefined;
  /** The checkbox that selects everyone in the role. */
  select?: ReactNode;
  /** A role list with mixed shifts and no places (leftovers): "12 applicants". */
  people?: number | undefined;
}

/** The plain role header of every AI view: "Usher · 3/5" or "Usher · 5/5 ✓ Filled", nothing else. */
export function RoleHeader({
  role,
  count,
  suggested,
  shift,
  batch,
  open,
  onToggle,
  bare = false,
  panel,
  select,
  people,
}: Props) {
  const title = (
    <span className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
      <span className="text-[15px] font-semibold text-[#111827]">
        {panel && `${panel.zone} · `}
        <RoleName role={role} />
        {shift && <span className="font-normal text-neutral-muted"> · {shift}</span>}
      </span>
      {count && count.quota > 0 && (
        <span
          className={cn(
            "text-sm tabular-nums",
            count.filled >= count.quota ? "font-medium text-success" : "text-neutral-muted",
          )}
        >
          · {Math.min(count.filled, count.quota)}/{count.quota}
        </span>
      )}
      {!!suggested && (!count || count.filled < count.quota) && (
        <span className="rounded-pill bg-white px-2 py-0.5 text-xs text-neutral-muted">
          +{suggested} suggested
        </span>
      )}
      {people !== undefined && (
        <span className="text-sm tabular-nums text-neutral-muted">
          · {people} {people === 1 ? "applicant" : "applicants"}
        </span>
      )}
      {batch && (
        <span className="text-xs text-neutral-muted">
          · Batch {batch.n} of {batch.of}
        </span>
      )}
      {count && count.quota > 0 && count.filled >= count.quota && (
        <Chip tone="success">
          <CircleCheck className="h-3.5 w-3.5" /> Filled
        </Chip>
      )}
    </span>
  );
  return (
    <div
      onClick={foldOnClick(onToggle)}
      className={cn(
        // One job per colour: the zone header is the only purple; roles are slate grey; rows white.
        "flex min-h-14 flex-wrap items-center gap-3 bg-[#F1F5F9] px-4 py-2.5",
        !bare && "border-b border-[#E2E8F0]",
        onToggle && "cursor-pointer select-none",
      )}
    >
      {select}
      <div className="mr-auto flex min-h-9 items-center">{title}</div>
      {onToggle && (
        <FoldButton open={!!open} onToggle={onToggle} name={shift ? `${role} · ${shift}` : role} />
      )}
      {panel && (
        <button
          type="button"
          aria-label="Close"
          title="Close (Esc)"
          onClick={panel.onClose}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-neutral-muted hover:bg-white hover:text-foreground"
        >
          <X className="h-4.5 w-4.5" />
        </button>
      )}
    </div>
  );
}
