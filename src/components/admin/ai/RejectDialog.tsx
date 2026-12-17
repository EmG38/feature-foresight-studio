import { useLayoutEffect, useRef, useState } from "react";
import { ActionButton } from "@/components/ui/why-off";
import { PopupModal } from "@/components/ui/popup-modal";
import { LOW_SCORE, type Candidate } from "@/lib/crew-match/data";
import { applicants, crew } from "@/lib/crew-match/copy";
import { cn } from "@/lib/utils";
import { Select } from "./Select";

/** Opens the bulk rejection of the view. Once per view, and always there. */
export function BulkRejectButton({
  onClick,
  off,
}: {
  onClick: () => void;
  /** Why there is nobody to reject. */
  off?: string | undefined;
}) {
  return (
    <ActionButton variant="danger-outline" off={off} onClick={onClick}>
      Bulk rejection
    </ActionButton>
  );
}

const CUTOFFS = [20, 30, 40];
const CUSTOM = "custom";

interface Props {
  open: boolean;
  /** How many people it's about. */
  count?: number;
  /** remove: the same pop-up for taking people out of Joined. */
  action?: "reject" | "remove";
  /** The people already joined: they are called crew members, not applicants. */
  crewList?: boolean;
  /** Bulk rejection: the admin picks a score, and everyone in here under it is rejected. */
  bulk?: Candidate[] | null;
  onClose: () => void;
  /** ids: who to reject in a bulk rejection, empty otherwise. */
  onReject: (reason: string, ids: string[]) => void;
}

/** The rejection pop-up from Figma, and its twin for removing crew. The reason is optional. */
export function RejectDialog({
  open,
  count = 1,
  action = "reject",
  crewList = action === "remove",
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
      ? scope.filter((c) => c.score != null && c.score < cutoff).map((c) => c.id)
      : [];
  // Follows the chosen score until the admin writes their own.
  const reason = typed ?? (scope && cutoff ? `Score below ${cutoff}` : "");
  const verb = shown.action === "reject" ? "Reject" : "Remove";
  const people = crewList ? crew : applicants;
  return (
    <PopupModal
      open={open}
      onClose={onClose}
      tone="danger"
      title={scope ? "Bulk rejection" : `${verb} ${people(shown.count)}?`}
      description={
        scope
          ? "Reject everyone below a score, with one reason."
          : shown.action === "reject"
            ? "They'll move to Rejected."
            : "They'll move to Removed, and their place opens again."
      }
      confirmLabel={verb}
      confirmOff={scope && ids.length === 0 ? "No one scores below this" : undefined}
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
                  ...CUTOFFS.map((n) => ({ value: String(n), label: String(n) })),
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
                  className="h-10 w-full rounded-lg border border-border bg-background px-4 text-sm outline-none [appearance:textfield] placeholder:text-neutral-subtle focus:border-primary [&::-webkit-inner-spin-button]:appearance-none"
                />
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
                ? `No one scores below ${cutoff}.`
                : `${people(ids.length)} will be rejected.`}
          </p>
        </div>
      )}
      <label className="block">
        <span className="font-medium text-neutral-muted">Reason</span>{" "}
        <span className="ml-1 text-xs text-neutral-muted">(optional)</span>
        <textarea
          value={reason}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Add a reason"
          rows={4}
          className="mt-1.5 block h-[100px] w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-neutral-subtle focus:border-primary"
        />
      </label>
    </PopupModal>
  );
}
