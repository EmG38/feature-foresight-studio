import { useLayoutEffect, useState } from "react";
import { PopupModal } from "@/components/ui/popup-modal";
import { OptionRadio } from "@/components/ui/option-radio";
import type { SplitMode } from "@/lib/crew-match/rebalance";

export const NOTHING_TO_FILL = "Nothing to fill. Every place already has someone.";
export const ALREADY_BALANCED = "The zones are already balanced.";

/** Before Split into zones: fill empty places only, or rebalance all zones. */
export function SplitDialog({
  open,
  canFill,
  canRebalance,
  onClose,
  onSplit,
}: {
  open: boolean;
  /** Someone without a zone has an open place to go to. */
  canFill: boolean;
  /** At least one move would balance the zones. */
  canRebalance: boolean;
  onClose: () => void;
  onSplit: (mode: SplitMode) => void;
}) {
  const [mode, setMode] = useState<SplitMode>("fill");
  useLayoutEffect(() => {
    if (open) setMode("fill");
  }, [open]);
  const nothing =
    mode === "fill"
      ? canFill
        ? undefined
        : NOTHING_TO_FILL
      : canRebalance
        ? undefined
        : ALREADY_BALANCED;
  return (
    <PopupModal
      open={open}
      onClose={onClose}
      tone="ai"
      title="Split into zones"
      confirmLabel="Split"
      confirmOff={nothing}
      onConfirm={() => onSplit(mode)}
    >
      <div className="flex flex-col gap-3" role="radiogroup" aria-label="Split into zones">
        <OptionRadio
          name="split-mode"
          checked={mode === "fill"}
          onChange={() => setMode("fill")}
          label="Fill empty places only"
          help="Only people without a zone get a suggestion. Nobody already in a zone moves."
        />
        <OptionRadio
          name="split-mode"
          checked={mode === "rebalance"}
          onChange={() => setMode("rebalance")}
          label="Rebalance all zones"
          help="People already in a zone may be moved to balance the zones."
        />
      </div>
      {nothing && <p className="mt-4 text-sm leading-5 text-[#64748B]">{nothing}</p>}
    </PopupModal>
  );
}
