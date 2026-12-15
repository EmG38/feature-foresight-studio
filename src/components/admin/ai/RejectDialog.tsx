import { useState } from "react";
import { PopupModal } from "@/components/ui/popup-modal";

interface Props {
  open: boolean;
  /** 1 shows the single version; more adds "You are about to Reject {X} selected applicants." */
  count?: number;
  onClose: () => void;
  onReject: (reason: string) => void;
}

/** "Confirm Rejection" pop-up from Figma. The reason is optional. */
export function RejectDialog({ open, count = 1, onClose, onReject }: Props) {
  const [reason, setReason] = useState("");
  const close = () => {
    setReason("");
    onClose();
  };
  return (
    <PopupModal
      open={open}
      onClose={close}
      tone="danger"
      title="Confirm Rejection"
      lead={
        count > 1 && (
          <p className="text-center">You are about to Reject {count} selected applicants.</p>
        )
      }
      description="This action requires your attention. Please review the details before proceeding."
      confirmLabel="Reject"
      onConfirm={() => {
        onReject(reason.trim());
        close();
      }}
    >
      <label className="block">
        <span className="font-medium text-neutral-muted">Rejection Reason</span>{" "}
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
