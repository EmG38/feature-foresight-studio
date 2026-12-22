import { useState } from "react";
import { PopupModal } from "@/components/ui/popup-modal";
import { TrashButton } from "./ui";

export const ZONE_LOCKED = "Zone can not be removed after assigning a supervisor or applicants to it";

/** Remove Zone, the same in Create event, Edit event and the Zones tab: off with a reason, or a confirm pop-up. */
export function RemoveZone({
  locked,
  last,
  onRemove,
}: {
  /** The zone has a Supervisor or assigned applicants. */
  locked: boolean;
  /** The event's only zone. */
  last: boolean;
  onRemove: () => void;
}) {
  const [asking, setAsking] = useState(false);
  return (
    <>
      <TrashButton
        label="Remove zone"
        onClick={() => setAsking(true)}
        off={locked ? ZONE_LOCKED : last ? "An event needs at least one zone" : undefined}
      />
      <PopupModal
        open={asking}
        onClose={() => setAsking(false)}
        tone="danger"
        title="Remove Zone"
        description="Are you sure you want to delete this zone? Its roles and headcount go back to unplaced."
        confirmLabel="Remove Zone"
        onConfirm={() => {
          setAsking(false);
          onRemove();
        }}
      />
    </>
  );
}
