import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import {
  MOCK_GROUPS,
  MOCK_PENDING,
  MOCK_REJECTED,
  acceptByRole as acceptByRoleFn,
  overridePendingExclusion,
  rejectPendingCandidate,
  removePlaced,
  splitIntoZones as splitIntoZonesFn,
  type JoinedEntry,
  type MovedEntry,
  type PendingRoleGroup,
  type Role,
  type ZoneGroup,
} from "./data";
import { CrewMatchContext } from "./context";

interface Snapshot {
  groups: ZoneGroup[];
  pending: PendingRoleGroup[];
  joined: JoinedEntry[];
  placed: MovedEntry[];
  rejected: MovedEntry[];
  removed: MovedEntry[];
}

/** Single in-memory source of truth shared by Crew Match and Zones (resets on reload). */
export function CrewMatchProvider({ children }: { children: ReactNode }) {
  const [groups, setGroups] = useState<ZoneGroup[]>(MOCK_GROUPS);
  const [pending, setPending] = useState<PendingRoleGroup[]>(MOCK_PENDING);
  const [joined, setJoined] = useState<JoinedEntry[]>([]);
  const [placed, setPlaced] = useState<MovedEntry[]>([]);
  const [rejected, setRejected] = useState<MovedEntry[]>(MOCK_REJECTED);
  const [removed, setRemoved] = useState<MovedEntry[]>([]);

  const snapshot = (): Snapshot => ({ groups, pending, joined, placed, rejected, removed });
  const restore = (s: Snapshot) => {
    setGroups(s.groups);
    setPending(s.pending);
    setJoined(s.joined);
    setPlaced(s.placed);
    setRejected(s.rejected);
    setRemoved(s.removed);
  };
  /** Every mutating action gets the same acknowledgment: a toast naming what happened, with a real Undo. */
  const notify = (message: string, prev: Snapshot, description?: string) =>
    toast.success(message, {
      description,
      duration: 6000,
      action: { label: "Undo", onClick: () => restore(prev) },
    });

  /** Suggest by role: Pending -> Joined, no zone yet. */
  const acceptByRole = (ids: string[]) => {
    const prev = snapshot();
    const r = acceptByRoleFn(pending, ids, new Date());
    setPending(r.pending);
    setJoined((j) => [...r.joined, ...j]);
    if (r.joined.length === 1)
      notify(
        `Accepted ${r.joined[0]!.candidate.name}`,
        prev,
        `${r.joined[0]!.role} · awaiting zone`,
      );
    else if (r.joined.length > 1)
      notify(
        `Accepted ${r.joined.length} people`,
        prev,
        `${[...new Set(r.joined.map((j) => j.role))].join(", ")} · awaiting zone`,
      );
  };

  /** The opt-in combined path: Suggest by role, then immediately Split into zones for just this role. */
  const acceptAndSplit = (role: Role, ids: string[]) => {
    const prev = snapshot();
    const a = acceptByRoleFn(pending, ids, new Date());
    const now = new Date();
    const s = splitIntoZonesFn(groups, [...a.joined, ...joined], now, role);
    setPending(a.pending);
    setGroups(s.groups);
    setJoined(s.joined);
    setPlaced((p) => [...s.placed, ...p]);
    const zoned = s.placed.length;
    if (zoned === 1)
      notify(
        `Accepted and placed ${s.placed[0]!.candidate.name}`,
        prev,
        `${s.placed[0]!.role} · ${s.placed[0]!.zone}`,
      );
    else if (zoned > 1) notify(`Accepted and placed ${zoned} people into zones`, prev, role);
    else if (a.joined.length > 0)
      notify(
        `Accepted ${a.joined.length} people`,
        prev,
        `${role} · awaiting zone — no open zone capacity yet`,
      );
  };

  /** AI "Pick and place them in zones": accept these ids across any roles and place only them into zones. */
  const acceptAndPlace = (ids: string[]) => {
    const prev = snapshot();
    const now = new Date();
    const a = acceptByRoleFn(pending, ids, now);
    const s = splitIntoZonesFn(groups, a.joined, now);
    setPending(a.pending);
    setGroups(s.groups);
    setJoined((j) => [...s.joined, ...j]);
    setPlaced((p) => [...s.placed, ...p]);
    if (s.placed.length > 0)
      notify(
        `Accepted and placed ${s.placed.length} ${s.placed.length === 1 ? "person" : "people"} into zones`,
        prev,
        s.joined.length > 0
          ? `${s.joined.length} joined without a zone (no open place)`
          : undefined,
      );
    else if (a.joined.length > 0)
      notify(
        `Accepted ${a.joined.length} people`,
        prev,
        "No open zone place yet, they joined without a zone",
      );
  };

  const reject = (id: string, reason: string) => {
    const prev = snapshot();
    const r = rejectPendingCandidate(pending, id, reason, new Date());
    setPending(r.pending);
    setRejected((x) => [...r.moved, ...x]);
    if (r.moved[0]) notify(`Rejected ${r.moved[0].candidate.name}`, prev);
  };

  const remove = (id: string, reason: string) => {
    const prev = snapshot();
    const who = placed.find((m) => m.candidate.id === id);
    const next = removePlaced(placed, removed, groups, id, reason, new Date());
    setPlaced(next.placed);
    setRemoved(next.removed);
    setGroups(next.groups);
    if (who) notify(`Removed ${who.candidate.name}`, prev);
  };

  const override = (id: string, targetRole: Role) => {
    const prev = snapshot();
    setPending((p) => overridePendingExclusion(p, id, targetRole));
    notify("Exclusion overridden", prev, "Moved to Needs Review");
  };

  /** Split into zones: additive only, never touches anyone already zone-placed — safe to re-run anytime. */
  const splitIntoZones = (role?: Role) => {
    const prev = snapshot();
    const r = splitIntoZonesFn(groups, joined, new Date(), role);
    setGroups(r.groups);
    setJoined(r.joined);
    setPlaced((p) => [...r.placed, ...p]);
    if (r.placed.length === 1)
      notify(
        `Placed ${r.placed[0]!.candidate.name} into a zone`,
        prev,
        `${r.placed[0]!.role} · ${r.placed[0]!.zone}`,
      );
    else if (r.placed.length > 1)
      notify(
        `Placed ${r.placed.length} people into zones`,
        prev,
        [...new Set(r.placed.map((m) => `${m.role} · ${m.zone}`))].join(", "),
      );
    else
      toast("Nothing to place yet", {
        description:
          "No open zone capacity for the people waiting, or everyone waiting is already covered.",
      });
  };

  const placeInZones = (placements: { id: string; groupId: string }[]) => {
    const prev = snapshot();
    const now = new Date();
    const nextGroups = groups.map((g) => ({ ...g, roles: g.roles.map((r) => ({ ...r })) }));
    const target = new Map(placements.map((p) => [p.id, p.groupId]));
    const stay: JoinedEntry[] = [];
    const moved: MovedEntry[] = [];
    for (const entry of joined) {
      const g = nextGroups.find((x) => x.id === target.get(entry.candidate.id));
      const r = g?.roles.find((x) => x.role === entry.role);
      if (!g || !r || r.filled >= r.quota) {
        stay.push(entry);
        continue;
      }
      r.filled += 1;
      moved.push({ candidate: entry.candidate, zone: g.zone, role: entry.role, shift: g.shift, date: now });
    }
    if (moved.length === 0) return;
    setGroups(nextGroups);
    setJoined(stay);
    setPlaced((p) => [...moved, ...p]);
    notify(
      moved.length === 1
        ? `Placed ${moved[0]!.candidate.name} in ${moved[0]!.zone}`
        : `Placed ${moved.length} people into zones`,
      prev,
      "They've been notified of their zone",
    );
  };

  return (
    <CrewMatchContext.Provider
      value={{
        groups,
        pending,
        joined,
        placed,
        rejected,
        removed,
        acceptByRole,
        acceptAndSplit,
        acceptAndPlace,
        reject,
        remove,
        override,
        splitIntoZones,
        placeInZones,
      }}
    >
      {children}
    </CrewMatchContext.Provider>
  );
}
