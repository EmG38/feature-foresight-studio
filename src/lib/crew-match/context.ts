import { createContext, useContext } from "react";
import type { ScenarioId } from "./scenarios";
import type { JoinedEntry, MovedEntry, PendingRoleGroup, Role, ZoneGroup } from "./data";
import type { Tags } from "./tags";

export interface CrewMatchState {
  groups: ZoneGroup[];
  pending: PendingRoleGroup[];
  joined: JoinedEntry[];
  placed: MovedEntry[];
  rejected: MovedEntry[];
  removed: MovedEntry[];
  /** Suggest by role: accept these Pending ids into the role, no zone yet. */
  acceptByRole: (ids: string[]) => void;
  /** Suggest by role + Split into zones in one step (the opt-in combined path). */
  acceptAndSplit: (role: Role, ids: string[]) => void;
  /** Accept ids across roles and place only them into zones (AI "Pick and place them in zones"). */
  acceptAndPlace: (ids: string[]) => void;
  reject: (id: string, reason: string) => void;
  remove: (id: string, reason: string) => void;
  /** Split into zones: place everyone currently Joined with no zone (optionally scoped to one role). */
  splitIntoZones: (role?: Role) => void;
  /** AI Joined: place these joined people into the zones the admin confirmed, in another role or shift if they changed it. */
  placeInZones: (
    placements: { id: string; groupId: string; role?: Role; shift?: string }[],
  ) => void;
  /**
   * Manual Approve (the Approve Request pop-up): accept these Pending ids, optionally into another
   * role and shift, and optionally straight into one zone. A manual approve is an admin override,
   * so it isn't capped by the AI's open-place limits.
   */
  approve: (
    ids: string[],
    opts?: {
      role?: Role;
      shift?: string;
      groupId?: string;
      /** Zone per person. null: they join without a zone on purpose. */
      zoneOf?: Record<string, string | null>;
      /** Ids the AI suggested: recorded as "via AI suggestion", everyone else as manual. */
      suggested?: string[];
    },
  ) => void;
  /** Reject several Pending ids with one reason (bulk bar). */
  rejectMany: (ids: string[], reason: string) => void;
  /** Joined: take people off the event (zoned or not) with a reason; their place reopens. */
  removeJoined: (ids: string[], reason: string) => void;
  /** Joined: like removeJoined, but they go to Rejected (Reject by score). */
  rejectJoined: (ids: string[], reason: string) => void;
  /** Joined: put these people in this zone (moves them if they already have one). */
  assignZone: (ids: string[], groupId: string) => void;
  /** Joined: take these people out of their zone; they stay joined with "No zone". */
  unassignZone: (ids: string[]) => void;
  /** Joined: move these people to another role and shift. Anyone whose zone lacks the role loses the zone. */
  editRole: (ids: string[], change: { role: Role; shift: string }) => void;
  /** Joined: leave these people without a zone on purpose. They stop counting as over capacity. */
  keepWithoutZone: (ids: string[]) => void;
  /** Rejected -> Joined without a zone (Accept), or Removed -> Joined without a zone (Reactivate). */
  bringBack: (kind: "rejected" | "removed", ids: string[]) => void;
  /** Replace the rejection or removal reason of these people. */
  editReason: (kind: "rejected" | "removed", ids: string[], reason: string) => void;
  /** Everyone's tag, by person id. */
  tags: Tags;
  /** Give these people this tag. Someone who already has one keeps who added it. */
  saveTag: (ids: string[], name: string) => void;
  deleteTags: (ids: string[]) => void;
  /** Prototype only: which situation is loaded. Picking one (even the same one) resets the data. */
  scenario: ScenarioId;
  setScenario: (id: ScenarioId) => void;
}

// Keep context identity outside the refreshable provider component module.
export const CrewMatchContext = createContext<CrewMatchState | null>(null);

export function useCrewMatch(): CrewMatchState {
  const state = useContext(CrewMatchContext);
  if (!state) throw new Error("useCrewMatch must be used inside CrewMatchProvider");
  return state;
}
