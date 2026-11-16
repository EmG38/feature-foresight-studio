import { createContext, useContext } from "react";
import type { MovedEntry, ZoneGroup } from "./data";

export interface CrewMatchState {
  groups: ZoneGroup[];
  placed: MovedEntry[];
  rejected: MovedEntry[];
  removed: MovedEntry[];
  place: (ids: string[]) => void;
  pass: (id: string, reason: string) => void;
  remove: (id: string, reason: string) => void;
  confirm: (roleId: string) => void;
  placeAs: (picks: { id: string; roleId: string }[]) => void;
  override: (id: string, note: string) => void;
}

// Keep context identity outside the refreshable provider component module.
export const CrewMatchContext = createContext<CrewMatchState | null>(null);

export function useCrewMatch(): CrewMatchState {
  const state = useContext(CrewMatchContext);
  if (!state) throw new Error("useCrewMatch must be used inside CrewMatchProvider");
  return state;
}