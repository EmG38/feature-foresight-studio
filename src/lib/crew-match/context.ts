import { createContext, useContext } from "react";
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
  override: (id: string, targetRole: Role) => void;
  /** Split into zones: place everyone currently Joined with no zone (optionally scoped to one role). */
  splitIntoZones: (role?: Role) => void;
  /** AI Joined: place these joined people into the zones the admin confirmed (person id → zone group id). */
  placeInZones: (placements: { id: string; groupId: string }[]) => void;
}

// Keep context identity outside the refreshable provider component module.
export const CrewMatchContext = createContext<CrewMatchState | null>(null);

export function useCrewMatch(): CrewMatchState {
  const state = useContext(CrewMatchContext);
  if (!state) throw new Error("useCrewMatch must be used inside CrewMatchProvider");
  return state;
}
