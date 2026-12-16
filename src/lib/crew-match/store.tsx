import { toast } from "sonner";
import { useMemo, useState, type ReactNode } from "react";
import { dsToast } from "@/components/ui/ds-toast";
import { SUCCESS_MS } from "@/components/ui/popup-modal";
import {
  acceptByRole as acceptByRoleFn,
  countFilled,
  rejectPendingCandidate,
  removePlaced,
  carried,
  CURRENT_ROLE,
  CURRENT_USER,
  splitIntoZones as splitIntoZonesFn,
  type JoinedEntry,
  type MovedEntry,
  type PendingRoleGroup,
  type Role,
  type ZoneGroup,
} from "./data";
import { CrewMatchContext } from "./context";
import { nextBackup, publishPlan as publishPlanFn, type Plan } from "./plan";
import { scenarioData, type ScenarioId } from "./scenarios";

interface Snapshot {
  groups: ZoneGroup[];
  pending: PendingRoleGroup[];
  joined: JoinedEntry[];
  placed: MovedEntry[];
  rejected: MovedEntry[];
  removed: MovedEntry[];
  plan?: Plan | null;
}

/** Single in-memory source of truth shared by Crew Match and Zones (resets on reload). */
export function CrewMatchProvider({ children }: { children: ReactNode }) {
  const [scenario, setScenarioId] = useState<ScenarioId>("normal");
  const [start] = useState(() => scenarioData("normal"));
  const [groups, setGroups] = useState<ZoneGroup[]>(start.groups);
  const [applicants, setPending] = useState<PendingRoleGroup[]>(start.pending);
  const [joined, setJoined] = useState<JoinedEntry[]>(start.joined);
  // How full each role is always follows from the zones and the joined list, never kept by hand.
  const pending = useMemo(
    () => countFilled(applicants, groups, joined),
    [applicants, groups, joined],
  );
  const [placed, setPlaced] = useState<MovedEntry[]>(start.placed);
  const [rejected, setRejected] = useState<MovedEntry[]>(start.rejected);
  const [removed, setRemoved] = useState<MovedEntry[]>(start.removed);
  const [plan, setPlan] = useState<Plan | null>(null);
  const setScenario = (id: ScenarioId) => {
    // An Undo left over from the previous event would bring its data back.
    toast.dismiss();
    setScenarioId(id);
    restore(scenarioData(id));
  };

  const snapshot = (): Snapshot => ({
    groups,
    pending,
    joined,
    placed,
    rejected,
    removed,
    plan,
  });
  const restore = (s: Snapshot) => {
    setGroups(s.groups);
    setPending(s.pending);
    setJoined(s.joined);
    setPlaced(s.placed);
    setRejected(s.rejected);
    setRemoved(s.removed);
    setPlan(s.plan ?? null);
  };
  /** Every mutating action gets the same acknowledgment: a toast naming what happened, with a real Undo. */
  const notify = (message: string, prev: Snapshot, description?: string) =>
    dsToast("success", message, {
      description,
      duration: 6000,
      action: { label: "Undo", onClick: () => restore(prev) },
    });
  /** After a pop-up that shows its own success check: the toast follows once that pop-up closes. */
  const notifyAfterPopup = (...args: Parameters<typeof notify>) =>
    window.setTimeout(() => notify(...args), SUCCESS_MS);
  const NO_REASON = "No reason given";
  const rejectedMessage = (n: number) =>
    n === 1 ? "Applicant rejected successfully." : `${n} applicants rejected successfully.`;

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
    const r = rejectPendingCandidate(pending, id, reason || NO_REASON, new Date());
    setPending(r.pending);
    setRejected((x) => [...r.moved, ...x]);
    if (r.moved[0]) notify(rejectedMessage(1), prev);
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
      dsToast("info", "Nothing to place yet", {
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
      moved.push({
        candidate: entry.candidate,
        zone: g.zone,
        role: entry.role,
        shift: entry.shift ?? g.shift,
        date: now,
        ...carried(entry),
      });
    }
    if (moved.length === 0) return;
    setGroups(nextGroups);
    setJoined(stay);
    setPlaced((p) => [...moved, ...p]);
    notifyAfterPopup(
      moved.length === 1
        ? `Placed ${moved[0]!.candidate.name} in ${moved[0]!.zone}`
        : `Placed ${moved.length} people into zones`,
      prev,
      "They've been notified of their zone",
    );
  };

  /** +1 / -1 a zone role's filled count (manual moves may go over quota on purpose). */
  const bump = (gs: ZoneGroup[], zoneName: string | undefined, r: string, by: number) =>
    gs.map((g) =>
      g.zone !== zoneName
        ? g
        : {
            ...g,
            roles: g.roles.map((x) =>
              x.role === r ? { ...x, filled: Math.max(x.filled + by, 0) } : x,
            ),
          },
    );

  const approve = (
    ids: string[],
    opts: {
      role?: Role;
      shift?: string;
      groupId?: string;
      zoneOf?: Record<string, string | null>;
      suggested?: string[];
    } = {},
  ) => {
    const prev = snapshot();
    const now = new Date();
    const want = new Set(ids);
    const newJoined: JoinedEntry[] = [];
    const next = pending.map((pg) => {
      const taken = pg.candidates.filter((c) => want.has(c.id));
      for (const c of taken)
        newJoined.push({
          candidate: c,
          role: opts.role ?? pg.role,
          date: now,
          shift: opts.shift,
          accepted: {
            by: CURRENT_USER,
            via: opts.suggested?.includes(c.id) ? "ai" : "manual",
            at: now,
          },
          ...(opts.zoneOf?.[c.id] === null ? { keptWithoutZone: true } : {}),
        });
      return taken.length
        ? { ...pg, candidates: pg.candidates.filter((c) => !taken.includes(c)) }
        : pg;
    });
    if (newJoined.length === 0) return;
    let nextGroups = groups;
    const zoned: MovedEntry[] = [];
    const stay: JoinedEntry[] = [];
    let missed: { zone: string; role: string } | undefined;
    for (const j of newJoined) {
      const gid = opts.zoneOf?.[j.candidate.id] ?? opts.groupId;
      const g = gid ? groups.find((x) => x.id === gid) : undefined;
      if (g && !g.roles.some((r) => r.role === j.role)) missed ??= { zone: g.zone, role: j.role };
      if (g && g.roles.some((r) => r.role === j.role)) {
        nextGroups = bump(nextGroups, g.zone, j.role, 1);
        zoned.push({
          candidate: j.candidate,
          zone: g.zone,
          role: j.role,
          shift: j.shift ?? g.shift,
          date: now,
          ...carried(j),
        });
      } else stay.push(j);
    }
    setPending(next);
    setGroups(nextGroups);
    setJoined((x) => [...stay, ...x]);
    setPlaced((x) => [...zoned, ...x]);
    notifyAfterPopup(
      newJoined.length === 1
        ? "Request approved. Contract sent to applicant."
        : "Request approved. Contracts sent to selected applicants.",
      prev,
      missed
        ? `Joined without a zone: ${missed.zone} doesn't need a ${missed.role}`
        : newJoined.some((j) => j.keptWithoutZone)
          ? `${newJoined.filter((j) => j.keptWithoutZone).length} joined without a zone`
          : undefined,
    );
  };

  const rejectMany = (ids: string[], reason: string) => {
    const prev = snapshot();
    let p = pending;
    const moved: MovedEntry[] = [];
    for (const id of ids) {
      const r = rejectPendingCandidate(p, id, reason || NO_REASON, new Date());
      p = r.pending;
      moved.push(...r.moved);
    }
    if (moved.length === 0) return;
    setPending(p);
    setRejected((x) => [...moved, ...x]);
    notify(rejectedMessage(moved.length), prev);
  };

  /** Take joined people off the event, zoned or not. Their place reopens. */
  const leaveEvent = (ids: string[], reason: string, to: "removed" | "rejected") => {
    const prev = snapshot();
    const now = new Date();
    const want = new Set(ids);
    let gs = groups;
    const out: MovedEntry[] = [];
    for (const m of placed)
      if (want.has(m.candidate.id)) {
        gs = bump(gs, m.zone, m.role, -1);
        out.push({ ...m, reason: reason || NO_REASON, date: now, source: CURRENT_ROLE });
      }
    for (const j of joined)
      if (want.has(j.candidate.id)) {
        out.push({
          candidate: j.candidate,
          role: j.role,
          date: now,
          reason: reason || NO_REASON,
          source: CURRENT_ROLE,
        });
      }
    if (out.length === 0) return;
    setGroups(gs);
    setPlaced((x) => x.filter((m) => !want.has(m.candidate.id)));
    setJoined((x) => x.filter((j) => !want.has(j.candidate.id)));
    (to === "removed" ? setRemoved : setRejected)((x) => [...out, ...x]);
    notify(
      out.length === 1
        ? `Applicant ${to} successfully.`
        : `${out.length} applicants ${to} successfully.`,
      prev,
    );
  };
  const removeJoined = (ids: string[], reason: string) => leaveEvent(ids, reason, "removed");
  const rejectJoined = (ids: string[], reason: string) => leaveEvent(ids, reason, "rejected");

  const assignZone = (ids: string[], groupId: string) => {
    const g = groups.find((x) => x.id === groupId);
    if (!g) return;
    const prev = snapshot();
    const now = new Date();
    const want = new Set(ids);
    const fits = (r: string) => g.roles.some((x) => x.role === r);
    let gs = groups;
    const moved: MovedEntry[] = [];
    let skipped = 0;
    const keepJoined: JoinedEntry[] = [];
    for (const j of joined) {
      if (!want.has(j.candidate.id)) keepJoined.push(j);
      else if (!fits(j.role)) {
        skipped++;
        keepJoined.push(j);
      } else {
        gs = bump(gs, g.zone, j.role, 1);
        moved.push({
          candidate: j.candidate,
          zone: g.zone,
          role: j.role,
          shift: j.shift ?? g.shift,
          date: now,
          ...carried(j),
        });
      }
    }
    const nextPlaced = placed.map((m) => {
      if (!want.has(m.candidate.id) || m.zone === g.zone) return m;
      if (!fits(m.role)) {
        skipped++;
        return m;
      }
      gs = bump(bump(gs, m.zone, m.role, -1), g.zone, m.role, 1);
      moved.push(m);
      return { ...m, zone: g.zone, shift: g.shift, date: now };
    });
    const fromJoined = moved.filter((m) => !placed.includes(m));
    if (moved.length === 0) {
      dsToast("info", `${g.zone} has no place for ${skipped === 1 ? "this role" : "these roles"}`);
      return;
    }
    setGroups(gs);
    setJoined(keepJoined);
    setPlaced([...fromJoined, ...nextPlaced]);
    notify(
      `Assigned ${moved.length} ${moved.length === 1 ? "person" : "people"} to ${g.zone}`,
      prev,
      skipped ? `${skipped} skipped: ${g.zone} doesn't need their role` : undefined,
    );
  };

  const unassignZone = (ids: string[]) => {
    const prev = snapshot();
    const want = new Set(ids);
    const back = placed.filter((m) => want.has(m.candidate.id));
    if (back.length === 0) return;
    let gs = groups;
    for (const m of back) gs = bump(gs, m.zone, m.role, -1);
    setGroups(gs);
    setPlaced((x) => x.filter((m) => !want.has(m.candidate.id)));
    setJoined((x) => [
      ...back.map((m) => ({
        candidate: m.candidate,
        role: m.role as Role,
        date: m.date,
        ...carried(m),
      })),
      ...x,
    ]);
    notify(
      back.length === 1
        ? `${back[0]!.candidate.name} has no zone now`
        : `Unassigned ${back.length} people`,
      prev,
    );
  };

  /** Proposal 3: every decision in the draft happens now, in one go. */
  const publishPlan = () => {
    if (!plan) return;
    // An Undo of an earlier change would bring the draft back.
    toast.dismiss();
    const prev = snapshot();
    const next = publishPlanFn(prev, plan, new Date());
    const sent = applicants.reduce((n, pg) => n + pg.candidates.length, 0);
    const left = next.pending.reduce((n, pg) => n + pg.candidates.length, 0);
    const n = sent - left - (next.rejected.length - rejected.length);
    restore({ ...next, plan: null });
    notifyAfterPopup(
      n > 0
        ? `Plan published. ${n} ${n === 1 ? "contract" : "contracts"} sent.`
        : "Plan published.",
      prev,
    );
  };

  /** Someone declined: they leave the event and the next backup for the role gets their place. */
  const offerToBackup = (ids: string[]) => {
    const prev = snapshot();
    const now = new Date();
    let queue = pending;
    const swaps = new Map<string, MovedEntry["candidate"]>();
    for (const e of [...placed, ...joined]) {
      if (!ids.includes(e.candidate.id) || e.contract !== "declined") continue;
      const c = nextBackup(queue, e.role);
      if (!c) continue;
      swaps.set(e.candidate.id, c);
      queue = queue.map((pg) => ({
        ...pg,
        candidates: pg.candidates.filter((x) => x.id !== c.id),
      }));
    }
    if (swaps.size === 0) return;
    const offer = <T extends JoinedEntry | MovedEntry>(e: T): T => {
      const c = swaps.get(e.candidate.id);
      return c
        ? {
            ...e,
            candidate: c,
            date: now,
            accepted: { by: CURRENT_USER, via: "ai", at: now },
            contract: "sent",
          }
        : e;
    };
    const out = [...placed, ...joined]
      .filter((e) => swaps.has(e.candidate.id))
      .map((e) => ({
        ...e,
        date: now,
        reason: "Declined the contract",
        source: CURRENT_ROLE,
      }));
    setPending(queue);
    setPlaced(placed.map(offer));
    setJoined(joined.map(offer));
    setRemoved([...out, ...removed]);
    const names = [...swaps.values()].map((c) => c.name);
    notify(
      names.length === 1 ? `Offered to ${names[0]}` : `Offered to ${names.length} backups`,
      prev,
      names.length === 1
        ? `${out[0]!.candidate.name} moved to Removed.`
        : "Those who declined moved to Removed.",
    );
  };

  const keepWithoutZone = (ids: string[]) => {
    const prev = snapshot();
    const want = new Set(ids);
    setJoined((x) =>
      x.map((j) => (want.has(j.candidate.id) ? { ...j, keptWithoutZone: true } : j)),
    );
    notify(
      ids.length === 1
        ? "Applicant kept without a zone."
        : `${ids.length} applicants kept without a zone.`,
      prev,
      "They stay in Joined. You can allocate them to a zone anytime.",
    );
  };

  const editRole = (ids: string[], change: { role: Role; shift: string }) => {
    const prev = snapshot();
    const now = new Date();
    const want = new Set(ids);
    let gs = groups;
    let n = 0;
    const unzoned: JoinedEntry[] = [];
    const nextPlaced = placed.flatMap((m) => {
      if (!want.has(m.candidate.id)) return [m];
      n++;
      gs = bump(gs, m.zone, m.role, -1);
      const fits = groups.find((g) => g.zone === m.zone)?.roles.some((r) => r.role === change.role);
      if (fits) {
        gs = bump(gs, m.zone, change.role, 1);
        return [{ ...m, ...change }];
      }
      unzoned.push({ candidate: m.candidate, date: now, ...carried(m), ...change });
      return [];
    });
    const nextJoined = joined.map((j) => {
      if (!want.has(j.candidate.id)) return j;
      n++;
      return { ...j, ...change, keptWithoutZone: false };
    });
    if (n === 0) return;
    setGroups(gs);
    setPlaced(nextPlaced);
    setJoined([...unzoned, ...nextJoined]);
    notify(
      n === 1 ? "Role updated. Applicant notified." : `Role updated for ${n} applicants.`,
      prev,
      unzoned.length
        ? `${unzoned.length} now without a zone: their zone doesn't need a ${change.role}`
        : undefined,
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
        splitIntoZones,
        placeInZones,
        approve,
        rejectMany,
        removeJoined,
        rejectJoined,
        assignZone,
        unassignZone,
        editRole,
        keepWithoutZone,
        plan,
        setPlan,
        publishPlan,
        offerToBackup,
        scenario,
        setScenario,
      }}
    >
      {children}
    </CrewMatchContext.Provider>
  );
}
