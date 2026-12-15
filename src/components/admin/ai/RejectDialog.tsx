import { useLayoutEffect, useState } from "react";
import { PopupModal } from "@/components/ui/popup-modal";
import { LOW_SCORE } from "@/lib/crew-match/data";

interface Props {
  open: boolean;
  /** 1 shows the single version; more adds "You are about to Reject {X} selected applicants." */
  count?: number;
  /** remove: the same pop-up for taking people out of Joined. */
  action?: "reject" | "remove";
  /** "Reject all below 40%": says so, and fills in the reason (still editable). */
  lowScore?: boolean;
  onClose: () => void;
  onReject: (reason: string) => void;
}

/** "Confirm Rejection" pop-up from Figma (and its "Confirm Removal" twin). The reason is optional. */
export function RejectDialog({
  open,
  count = 1,
  action = "reject",
  lowScore = false,
  onClose,
  onReject,
}: Props) {
  const [reason, setReason] = useState("");
  useLayoutEffect(() => {
    if (open) setReason(lowScore ? `Score below ${LOW_SCORE}%` : "");
  }, [open, lowScore]);
  const verb = action === "reject" ? "Reject" : "Remove";
  const noun = action === "reject" ? "Rejection" : "Removal";
  return (
    <PopupModal
      open={open}
      onClose={onClose}
      tone="danger"
      title={`Confirm ${noun}`}
      lead={
        (count > 1 || lowScore) && (
          <p className="text-center">
            You are about to {verb} {count}{" "}
            {lowScore
              ? `${count === 1 ? "applicant" : "applicants"} with a score below ${LOW_SCORE}%`
              : "selected applicants"}
            .
          </p>
        )
      }
      description="This action requires your attention. Please review the details before proceeding."
      confirmLabel={verb}
      onConfirm={() => {
        onReject(reason.trim());
        onClose();
      }}
    >
      <label className="block">
        <span className="font-medium text-neutral-muted">{noun} Reason</span>{" "}
        <span className="ml-1 text-xs text-neutral-muted">(Optional)</span>
        <textarea
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Enter your reason here..."
          rows={4}
          className="mt-1.5 block h-[100px] w-full resize-none rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-neutral-subtle focus:border-primary"
        />
      </label>
    </PopupModal>
  );
}
