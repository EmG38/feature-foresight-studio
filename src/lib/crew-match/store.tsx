import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { addCapacity as addCapacityTo, MOCK_GROUPS, MOCK_REJECTED, overrideExclusion, placeAsMany, placeCandidates, rejectCandidate, removePlaced, type MovedEntry, type ZoneGroup } from "./data";
import { CrewMatchContext } from "./context";

interface Snapshot { groups: ZoneGroup[]; placed: MovedEntry[]; rejected: MovedEntry[]; removed: MovedEntry[]; }

/** Single in-memory source of truth shared by Crew Match and Zones (resets on reload). */
export function CrewMatchProvider({ children }: { children: ReactNode }) {
  const [groups, setGroups] = useState<ZoneGroup[]>(MOCK_GROUPS);
  const [placed, setPlaced] = useState<MovedEntry[]>([]);
  const [rejected, setRejected] = useState<MovedEntry[]>(MOCK_REJECTED);
  const [removed, setRemoved] = useState<MovedEntry[]>([]);

  const snapshot = (): Snapshot => ({ groups, placed, rejected, removed });
  const restore = (s: Snapshot) => { setGroups(s.groups); setPlaced(s.placed); setRejected(s.rejected); setRemoved(s.removed); };
  /** Every mutating action gets the same acknowledgment: a toast naming what happened, with a real Undo. */
  const notify = (message: string, prev: Snapshot, description?: string) =>
    toast.success(message, { description, duration: 6000, action: { label: "Undo", onClick: () => restore(prev) } });

  const place = (ids: string[]) => {
    const prev = snapshot();
    const r = placeCandidates(groups, ids, new Date());
    setGroups(r.groups); setPlaced((p) => [...r.moved, ...p]);
    if (r.moved.length === 1) notify(`Placed ${r.moved[0]!.candidate.name}`, prev, `${r.moved[0]!.role} · ${r.moved[0]!.zone}`);
    else if (r.moved.length > 1) notify(`Placed ${r.moved.length} people`, prev, [...new Set(r.moved.map((m) => m.role))].join(", "));
  };
  const pass = (id: string, reason: string) => {
    const prev = snapshot();
    const r = rejectCandidate(groups, id, reason, new Date());
    setGroups(r.groups); setRejected((x) => [...r.moved, ...x]);
    if (r.moved[0]) notify(`Rejected ${r.moved[0].candidate.name}`, prev);
  };
  const remove = (id: string, reason: string) => {
    const prev = snapshot();
    const who = placed.find((m) => m.candidate.id === id);
    const next = removePlaced(placed, removed, groups, id, reason, new Date());
    setPlaced(next.placed); setRemoved(next.removed); setGroups(next.groups);
    if (who) notify(`Removed ${who.candidate.name}`, prev);
  };

  const placeAs = (picks: { id: string; roleId: string }[]) => {
    const prev = snapshot();
    const r = placeAsMany(groups, picks, new Date());
    setGroups(r.groups); setPlaced((p) => [...r.moved, ...p]);
    if (r.moved.length === 1) notify(`Placed ${r.moved[0]!.candidate.name}`, prev, `${r.moved[0]!.role} · ${r.moved[0]!.zone}`);
    else if (r.moved.length > 1) notify(`Placed ${r.moved.length} people`, prev);
  };
  const override = (id: string, roleId: string) => {
    const prev = snapshot();
    setGroups((gs) => overrideExclusion(gs, id, roleId));
    notify("Exclusion overridden", prev, "Moved to Needs Review");
  };
  const addCapacity = (roleId: string, roleName: string, zoneLabel: string, amount: number) => {
    const prev = snapshot();
    setGroups((gs) => addCapacityTo(gs, roleId, amount));
    notify(`Added ${amount} ${roleName} slot${amount === 1 ? "" : "s"}`, prev, zoneLabel);
  };

  return <CrewMatchContext.Provider value={{ groups, placed, rejected, removed, place, pass, remove, override, placeAs, addCapacity }}>{children}</CrewMatchContext.Provider>;
}
