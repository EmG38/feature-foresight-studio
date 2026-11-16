import { useState } from "react";
import { cn } from "@/lib/utils";

interface Props {
  placeholder: string;
  confirmLabel: string;
  onConfirm: (reason: string) => void;
  onCancel: () => void;
  className?: string;
}

/** Inline "why?" prompt shared by Reject (Queue) and Remove (Placed). */
export function ReasonPrompt({ placeholder, confirmLabel, onConfirm, onCancel, className }: Props) {
  const [reason, setReason] = useState("");
  return (
    <form
      className={cn("flex items-center gap-2", className)}
      onSubmit={(e) => {
        e.preventDefault();
        if (reason.trim()) onConfirm(reason.trim());
      }}
    >
      <input
        autoFocus
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder={placeholder}
        className="h-9 flex-1 rounded-lg border border-border bg-background px-3 text-sm outline-none focus:border-primary"
      />
      <button
        type="submit"
        disabled={!reason.trim()}
        className="rounded-lg border border-border px-3 py-1.5 text-sm font-medium text-foreground disabled:text-neutral-subtle"
      >
        {confirmLabel}
      </button>
      <button type="button" onClick={onCancel} className="px-2 text-sm text-neutral-muted hover:text-foreground">
        Cancel
      </button>
    </form>
  );
}
