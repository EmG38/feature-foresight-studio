import { createContext, useContext } from "react";
import type { ScenarioId } from "./scenarios";
import type { Plan } from "./plan";
import type { JoinedEntry, MovedEntry, PendingRoleGroup, Role, ZoneGroup } from "./data";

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
  /** AI Joined: place these joined people into the zones the admin confirmed (person id → zone group id). */
  placeInZones: (placements: { id: string; groupId: string }[]) => void;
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
  /** Joined: like removeJoined, but they go to Rejected ("Reject all below 40%"). */
  rejectJoined: (ids: string[], reason: string) => void;
  /** Joined: put these people in this zone (moves them if they already have one). */
  assignZone: (ids: string[], groupId: string) => void;
  /** Joined: take these people out of their zone; they stay joined with "No zone". */
  unassignZone: (ids: string[]) => void;
  /** Joined: move these people to another role and shift. Anyone whose zone lacks the role loses the zone. */
  editRole: (ids: string[], change: { role: Role; shift: string }) => void;
  /** Joined: leave these people without a zone on purpose. They stop counting as over capacity. */
  keepWithoutZone: (ids: string[]) => void;
  /** Proposal 3: the draft staffing plan, or null. It survives leaving the page (Create zone). */
  plan: Plan | null;
  setPlan: (plan: Plan | null) => void;
  publishPlan: () => void;
  /** Proposal 3: give these declined people's places to the next backups. */
  offerToBackup: (ids: string[]) => void;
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
