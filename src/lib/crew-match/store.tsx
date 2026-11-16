import { useState, type ReactNode } from "react";
import { MOCK_GROUPS, MOCK_REJECTED, overrideExclusion, placeAsMany, placeCandidates, rejectCandidate, removePlaced, toggleConfirm, type MovedEntry, type ZoneGroup } from "./data";
import { CrewMatchContext } from "./context";

/** Single in-memory source of truth shared by Crew Match and Zones (resets on reload). */
export function CrewMatchProvider({ children }: { children: ReactNode }) {
  const [groups, setGroups] = useState<ZoneGroup[]>(MOCK_GROUPS);
  const [placed, setPlaced] = useState<MovedEntry[]>([]);
  const [rejected, setRejected] = useState<MovedEntry[]>(MOCK_REJECTED);
  const [removed, setRemoved] = useState<MovedEntry[]>([]);

  const place = (ids: string[]) => { const r = placeCandidates(groups, ids, new Date()); setGroups(r.groups); setPlaced((p) => [...r.moved, ...p]); };
  const pass = (id: string, reason: string) => { const r = rejectCandidate(groups, id, reason, new Date()); setGroups(r.groups); setRejected((x) => [...r.moved, ...x]); };
  const remove = (id: string, reason: string) => {
    const next = removePlaced(placed, removed, groups, id, reason, new Date());
    setPlaced(next.placed); setRemoved(next.removed); setGroups(next.groups);
  };
  const confirm = (roleId: string) => setGroups((gs) => toggleConfirm(gs, roleId));

  const placeAs = (picks: { id: string; roleId: string }[]) => { const r = placeAsMany(groups, picks, new Date()); setGroups(r.groups); setPlaced((p) => [...r.moved, ...p]); };
  const override = (id: string, note: string) => setGroups((gs) => overrideExclusion(gs, id, note));

  return <CrewMatchContext.Provider value={{ groups, placed, rejected, removed, place, pass, remove, confirm, override, placeAs }}>{children}</CrewMatchContext.Provider>;
}
