import { useState } from "react";
import { createPortal } from "react-dom";
import { Check, MapPin, MapPinOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PopupModal } from "@/components/ui/popup-modal";
import { cn } from "@/lib/utils";
import type { ZoneGroup } from "@/lib/crew-match/data";
import { RejectDialog } from "./RejectDialog";

interface Props {
  count: number;
  onClear: () => void;
  /** Pending only: opens the Approve pop-up. */
  onAccept?: () => void;
  /** Opens the Confirm Rejection pop-up: one optional reason for everyone selected. */
  onReject?: (reason: string) => void;
  /** Joined only: pick a zone for everyone selected. `suggested` adds an "AI suggested zone" choice. */
  assign?: { groups: ZoneGroup[]; onAssign: (groupId: string) => void; suggested?: () => void };
  /** Joined only: take everyone selected out of their zone. */
  onUnassign?: () => void;
}

/** Floating bar shown while rows are selected (Pending and Joined, manual and AI). */
export function BulkBar({ count, onClear, onAccept, onReject, assign, onUnassign }: Props) {
  const [rejecting, setRejecting] = useState(false);
  const [assigning, setAssigning] = useState(false);
  if (count === 0) return null;
  return createPortal(
    <>
      <div
        role="toolbar"
        aria-label={`${count} selected`}
        className="enter-rise fixed bottom-6 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-border bg-background px-4 py-2.5 shadow-[0_12px_40px_-8px_rgba(46,16,101,0.35)]"
      >
        <span className="flex h-7 min-w-7 items-center justify-center rounded-pill bg-primary px-2 text-xs font-semibold text-primary-foreground">
          {count}
        </span>
        <span className="text-sm font-medium">selected</span>
        <button
          type="button"
          onClick={onClear}
          className="mr-2 rounded px-2 py-1 text-sm text-neutral-muted hover:bg-muted hover:text-foreground"
        >
          Clear
        </button>
        <span className="h-6 w-px bg-border" />
        {assign && (
          <Button variant="neutral" size="ds-sm" type="button" onClick={() => setAssigning(true)}>
            <MapPin className="h-3.5 w-3.5" /> Assign
          </Button>
        )}
        {onUnassign && (
          <Button variant="neutral" size="ds-sm" type="button" onClick={onUnassign}>
            <MapPinOff className="h-3.5 w-3.5" /> Unassign
          </Button>
        )}
        {onReject && (
          <Button variant="neutral" size="ds-sm" type="button" onClick={() => setRejecting(true)}>
            <X className="h-3.5 w-3.5" /> Reject
          </Button>
        )}
        {onAccept && (
          <Button variant="brand" size="ds-sm" type="button" onClick={onAccept}>
            <Check className="h-3.5 w-3.5" /> Accept
          </Button>
        )}
      </div>
      {onReject && (
        <RejectDialog
          open={rejecting}
          count={count}
          onClose={() => setRejecting(false)}
          onReject={onReject}
        />
      )}
      {assign && (
        <AssignDialog
          open={assigning}
          count={count}
          groups={assign.groups}
          withSuggested={!!assign.suggested}
          onCancel={() => setAssigning(false)}
          onConfirm={(id) => {
            setAssigning(false);
            if (id === "__ai" && assign.suggested) assign.suggested();
            else assign.onAssign(id);
          }}
        />
      )}
    </>,
    document.body,
  );
}

function AssignDialog({
  open,
  count,
  groups,
  withSuggested,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  count: number;
  groups: ZoneGroup[];
  withSuggested: boolean;
  onCancel: () => void;
  onConfirm: (groupId: string) => void;
}) {
  const [pick, setPick] = useState(withSuggested ? "__ai" : "");
  const options = [
    ...(withSuggested
      ? [{ id: "__ai", label: "AI suggested zone", sub: "Each person's suggested zone" }]
      : []),
    ...groups.map((g) => ({
      id: g.id,
      label: `${g.zone} · ${g.area}`,
      sub: g.roles.map((r) => r.role).join(", "),
    })),
  ];
  return (
    <PopupModal
      open={open}
      onClose={onCancel}
      title={`Assign ${count} ${count === 1 ? "applicant" : "applicants"} to a zone`}
      description="Applicants whose role the zone doesn't need are skipped."
      confirmLabel="Assign"
      confirmDisabled={!pick}
      onConfirm={() => onConfirm(pick)}
    >
      <div className="flex max-h-72 flex-col gap-2 overflow-y-auto">
        {options.map((o) => (
          <label
            key={o.id}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-2.5 text-sm",
              pick === o.id ? "border-primary bg-primary-subtle/60" : "border-border",
            )}
          >
            <input
              type="radio"
              name="assign-zone"
              checked={pick === o.id}
              onChange={() => setPick(o.id)}
              className="mt-0.5 h-4 w-4 accent-primary"
            />
            <span>
              <span className="block font-medium">{o.label}</span>
              <span className="text-xs text-neutral-muted">{o.sub}</span>
            </span>
          </label>
        ))}
      </div>
    </PopupModal>
  );
}
