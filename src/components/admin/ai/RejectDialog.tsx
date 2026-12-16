import { useLayoutEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PopupModal } from "@/components/ui/popup-modal";
import { LOW_SCORE, type Candidate } from "@/lib/crew-match/data";
import { cn } from "@/lib/utils";
import { Select } from "./Select";

/** Everyone a "Bulk rejection" button covers, and how to name them: "this role", "this zone"... */
export interface BulkScope {
  people: Candidate[];
  where: string;
}

/** Opens the bulk rejection of a page, zone, role or list. Always there, also when nobody matches. */
export function BulkRejectButton({
  size = "ds-sm",
  className,
  onClick,
}: {
  size?: "ds-sm" | "ds-md";
  className?: string;
  onClick: () => void;
}) {
  return (
    <Button
      variant="danger-outline"
      size={size}
      type="button"
      onClick={onClick}
      className={className}
    >
      Bulk rejection
    </Button>
  );
}

const CUTOFFS = [20, 30, 40];
const CUSTOM = "custom";

interface Props {
  open: boolean;
  /** 1 shows the single version; more adds "You are about to Reject {X} selected applicants." */
  count?: number;
  /** remove: the same pop-up for taking people out of Joined. */
  action?: "reject" | "remove";
  /** Bulk rejection: the admin picks a score, and everyone in here under it is rejected. */
  bulk?: BulkScope | null;
  onClose: () => void;
  /** ids: who to reject in a bulk rejection, empty otherwise. */
  onReject: (reason: string, ids: string[]) => void;
}

/** "Confirm Rejection" pop-up from Figma (and its "Confirm Removal" twin). The reason is optional. */
export function RejectDialog({
  open,
  count = 1,
  action = "reject",
  bulk,
  onClose,
  onReject,
}: Props) {
  // Keep the last content on screen while the pop-up fades out.
  const last = useRef({ count, action, bulk });
  if (open) last.current = { count, action, bulk };
  const shown = last.current;
  const scope = shown.bulk;

  const [pick, setPick] = useState(String(LOW_SCORE));
  const [custom, setCustom] = useState("");
  const [typed, setTyped] = useState<string | null>(null);
  useLayoutEffect(() => {
    if (open) {
      setPick(String(LOW_SCORE));
      setCustom("");
      setTyped(null);
    }
  }, [open]);

  const raw = Number(pick === CUSTOM ? custom : pick);
  const cutoff = Number.isInteger(raw) && raw >= 1 && raw <= 99 ? raw : null;
  const ids =
    scope && cutoff
      ? scope.people.filter((c) => c.score != null && c.score < cutoff).map((c) => c.id)
      : [];
  // Follows the chosen score until the admin writes their own.
  const reason = typed ?? (scope && cutoff ? `Score below ${cutoff}%` : "");
  const verb = shown.action === "reject" ? "Reject" : "Remove";
  const noun = shown.action === "reject" ? "Rejection" : "Removal";
  return (
    <PopupModal
      open={open}
      onClose={onClose}
      tone="danger"
      title={`Confirm ${noun}`}
      lead={
        !scope &&
        shown.count > 1 && (
          <p className="text-center">
            You are about to {verb} {shown.count} selected applicants.
          </p>
        )
      }
      description={
        scope
          ? "Choose a score. Everyone below it is rejected with the same reason."
          : "This action requires your attention. Please review the details before proceeding."
      }
      confirmLabel={verb}
      confirmDisabled={!!scope && ids.length === 0}
      onConfirm={() => {
        onReject(reason.trim(), ids);
        onClose();
      }}
    >
      {scope && (
        <div className="mb-4">
          <div className="flex items-end gap-3">
            <div className="flex-1">
              <Select
                label="Score below"
                showLabel
                value={pick}
                options={[
                  ...CUTOFFS.map((n) => ({ value: String(n), label: `${n}%` })),
                  { value: CUSTOM, label: "Custom…" },
                ]}
                onChange={setPick}
              />
            </div>
            {pick === CUSTOM && (
              <label className="relative w-28">
                <span className="sr-only">Custom score, 1 to 99</span>
                <input
                  type="number"
                  min={1}
                  max={99}
                  step={1}
                  autoFocus
                  value={custom}
                  onChange={(e) => setCustom(e.target.value)}
                  placeholder="1 to 99"
                  className="h-10 w-full rounded-lg border border-border bg-background pl-4 pr-8 text-sm outline-none [appearance:textfield] placeholder:text-neutral-subtle focus:border-primary [&::-webkit-inner-spin-button]:appearance-none"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-neutral-muted">
                  %
                </span>
              </label>
            )}
          </div>
          <p
            role="status"
            className={cn("mt-2", ids.length > 0 ? "font-medium" : "text-neutral-muted")}
          >
            {cutoff === null
              ? "Enter a whole number from 1 to 99."
              : ids.length === 0
                ? `No applicants score below ${cutoff}%.`
                : `${ids.length} ${ids.length === 1 ? "applicant" : "applicants"} in ${scope.where} ${ids.length === 1 ? "scores" : "score"} below ${cutoff}%.`}
          </p>
        </div>
      )}
      <label className="block">
        <span className="font-medium text-neutral-muted">{noun} Reason</span>{" "}
        <span className="ml-1 text-xs text-neutral-muted">(Optional)</span>
        <textarea
          value={reason}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Enter your reason here..."
          rows={4}
          className="mt-1.5 block h-[100px] w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-neutral-subtle focus:border-primary"
        />
      </label>
    </PopupModal>
  );
}
