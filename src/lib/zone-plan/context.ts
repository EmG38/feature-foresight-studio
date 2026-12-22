import { createContext, useContext, type Dispatch, type SetStateAction } from "react";
import type { DraftRole, DraftZone } from "@/lib/create-event/types";
import type { CrewMember } from "./crew";

export interface PlanZone extends DraftZone {
  badge: string;
  /** The grey line under the name, e.g. "Primary Operations". */
  type: string;
}

/** The running event's zones and who is assigned to them, shared by the Zones tab and Edit event. */
export interface ZonePlan {
  roles: DraftRole[];
  setRoles: Dispatch<SetStateAction<DraftRole[]>>;
  zones: PlanZone[];
  setZones: Dispatch<SetStateAction<PlanZone[]>>;
  /** Accepted applicants (no supervisors) with their zone. */
  crew: CrewMember[];
  /** Accepted crew with the Supervisor role. */
  supervisors: { id: string; name: string; staffId: string }[];
  assign: (ids: string[], zoneId: string) => void;
  unassign: (ids: string[]) => void;
}

// Kept outside the provider module so live updates never replace the context.
export const ZonePlanContext = createContext<ZonePlan | null>(null);

export function useZonePlan(): ZonePlan {
  const plan = useContext(ZonePlanContext);
  if (!plan) throw new Error("useZonePlan must be used inside ZonePlanProvider");
  return plan;
}
