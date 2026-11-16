import { createContext, useContext, useState, type ReactNode } from "react";
import { MOCK_GROUPS, removePlaced, type MovedEntry, type ZoneGroup } from "./data";

interface CrewMatchState {
  groups: ZoneGroup[];
  placed: MovedEntry[];
  rejected: MovedEntry[];
  removed: MovedEntry[];
  place: (ids: string[]) => void;
  pass: (id: string, reason: string) => void;
  remove: (id: string, reason: string) => void;
}

const Ctx = createContext<CrewMatchState | null>(null);

/** Single in-memory source of truth shared by Crew Match and Zones (resets on reload). */
export function CrewMatchProvider({ children }: { children: ReactNode }) {
  const [groups, setGroups] = useState<ZoneGroup[]>(MOCK_GROUPS);
  const [placed, setPlaced] = useState<MovedEntry[]>([]);
  const [rejected, setRejected] = useState<MovedEntry[]>([]);
  const [removed, setRemoved] = useState<MovedEntry[]>([]);

  const take = (ids: string[], decrement: boolean): MovedEntry[] => {
    const now = new Date();
    const out: MovedEntry[] = [];
    for (const g of groups) for (const c of g.candidates) if (ids.includes(c.id)) out.push({ candidate: c, zone: g.zone, role: g.role, shift: g.shift, date: now });
    setGroups((gs) =>
      gs.map((g) => {
        const n = g.candidates.filter((c) => ids.includes(c.id)).length;
        return { ...g, openSlots: decrement ? Math.max(g.openSlots - n, 0) : g.openSlots, candidates: g.candidates.filter((c) => !ids.includes(c.id)) };
      }),
    );
    return out;
  };
  const place = (ids: string[]) => { const moved = take(ids, true); setPlaced((p) => [...moved, ...p]); };
  const pass = (id: string, reason: string) => { const moved = take([id], false).map((m) => ({ ...m, reason })); setRejected((r) => [...moved, ...r]); };
  const remove = (id: string, reason: string) => {
    const next = removePlaced(placed, removed, groups, id, reason, new Date());
    setPlaced(next.placed);
    setRemoved(next.removed);
    setGroups(next.groups);
  };

  return <Ctx.Provider value={{ groups, placed, rejected, removed, place, pass, remove }}>{children}</Ctx.Provider>;
}

export function useCrewMatch(): CrewMatchState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useCrewMatch must be used inside CrewMatchProvider");
  return v;
}
