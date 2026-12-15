import { useState } from "react";
import { PopupModal } from "@/components/ui/popup-modal";

interface Props {
  open: boolean;
  /** 1 shows the single version; more adds "You are about to Reject {X} selected applicants." */
  count?: number;
  /** remove: the same pop-up for taking people out of Joined. */
  action?: "reject" | "remove";
  onClose: () => void;
  onReject: (reason: string) => void;
}

/** "Confirm Rejection" pop-up from Figma (and its "Confirm Removal" twin). The reason is optional. */
export function RejectDialog({ open, count = 1, action = "reject", onClose, onReject }: Props) {
  const [reason, setReason] = useState("");
  const verb = action === "reject" ? "Reject" : "Remove";
  const noun = action === "reject" ? "Rejection" : "Removal";
  const close = () => {
    setReason("");
    onClose();
  };
  return (
    <PopupModal
      open={open}
      onClose={close}
      tone="danger"
      title={`Confirm ${noun}`}
      lead={
        count > 1 && (
          <p className="text-center">
            You are about to {verb} {count} selected applicants.
          </p>
        )
      }
      description="This action requires your attention. Please review the details before proceeding."
      confirmLabel={verb}
      onConfirm={() => {
        onReject(reason.trim());
        close();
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
