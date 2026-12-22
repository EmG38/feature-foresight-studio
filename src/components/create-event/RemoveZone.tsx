import { useState } from "react";
import { PopupModal } from "@/components/ui/popup-modal";
import { RemoveButton } from "./ui";

export const ZONE_LOCKED = "Zone can not be deleted after assigning a Supervisor or applicants to it";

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
      <RemoveButton
        onClick={() => setAsking(true)}
        off={locked ? ZONE_LOCKED : last ? "An event needs at least one zone" : undefined}
      >
        Remove Zone
      </RemoveButton>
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
