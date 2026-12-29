import { toast } from "sonner";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { clearSaved, loadSaved, save } from "./persist";
import { applicants, crew } from "./copy";
import { dsToast } from "@/components/ui/ds-toast";
import { SUCCESS_MS } from "@/components/ui/popup-modal";
import {
  acceptByRole as acceptByRoleFn,
  countFilled,
  openSlots,
  slotOf,
  slotShift,
  rejectPendingCandidate,
  removePlaced,
  carried,
  ROLES,
  CURRENT_ROLE,
  CURRENT_USER,
  splitIntoZones as splitIntoZonesFn,
  type JoinedEntry,
  type MovedEntry,
  type PendingRoleGroup,
  type Role,
  type ZoneGroup,
} from "./data";
import { CrewMatchContext, type ZoneSync } from "./context";
import { scenarioData, type ScenarioDataId, type ScenarioId } from "./scenarios";
import type { Tags } from "./tags";

interface Snapshot {
  groups: ZoneGroup[];
  pending: PendingRoleGroup[];
  joined: JoinedEntry[];
  placed: MovedEntry[];
  rejected: MovedEntry[];
  removed: MovedEntry[];
}

/** Single source of truth shared by Crew Match and Zones. Saved in the browser between visits. */
export function CrewMatchProvider({ children }: { children: ReactNode }) {
  const [scenario, setScenarioId] = useState<ScenarioId>("normal");
  const [data, setData] = useState<ScenarioDataId>("normal");
  // Counts every load of whole data (a scenario, Reset, the saved visit), so views can start over.
  const [dataRun, setDataRun] = useState(0);
  const [start] = useState(() => scenarioData("normal"));
  const [groups, setGroups] = useState<ZoneGroup[]>(start.groups);
  const [queue, setPending] = useState<PendingRoleGroup[]>(start.pending);
  const [joined, setJoined] = useState<JoinedEntry[]>(start.joined);
  // How full each role is always follows from the zones and the joined list, never kept by hand.
  const pending = useMemo(() => countFilled(queue, groups, joined), [queue, groups, joined]);
  const [placed, setPlaced] = useState<MovedEntry[]>(start.placed);
  const [rejected, setRejected] = useState<MovedEntry[]>(start.rejected);
  const [removed, setRemoved] = useState<MovedEntry[]>(start.removed);
  // Outside the snapshots: undoing an accept shouldn't undo a tag added since.
  const [tags, setTags] = useState<Tags>(start.tags);
  const saveTag = (ids: string[], name: string) =>
    setTags((t) => ({
      ...t,
      ...Object.fromEntries(ids.map((id) => [id, { name, by: t[id]?.by ?? CURRENT_USER }])),
    }));
  const deleteTags = (ids: string[]) =>
    setTags((t) => Object.fromEntries(Object.entries(t).filter(([id]) => !ids.includes(id))));
  const setScenario = (id: ScenarioId, dataOf: ScenarioDataId = id) => {
    // An Undo left over from the previous event would bring its data back.
    toast.dismiss();
    setScenarioId(id);
    setData(dataOf);
    setDataRun((n) => n + 1);
    const next = scenarioData(dataOf);
    restore(next);
    setTags(next.tags);
  };
  const resetDemo = () => {
    clearSaved();
    setScenario("normal");
  };

  // The last visit's data comes back after the first render (the server can't read it).
  const restored = useRef(false);
  useEffect(() => {
    const got = loadSaved<Snapshot & { tags: Tags }>();
    restored.current = true;
    if (!got) return;
    setScenarioId(got.scenario);
    setData(got.data);
    setDataRun((n) => n + 1);
    restore(got.state);
    setTags(got.state.tags);
    // Runs once, on the first visit to the page.
  }, []);
  useEffect(() => {
    if (!restored.current) return;
    const t = setTimeout(
      () =>
        save({
          scenario,
          data,
          state: { groups, pending: queue, joined, placed, rejected, removed, tags },
        }),
      300,
    );
    return () => clearTimeout(t);
  }, [scenario, data, groups, queue, joined, placed, rejected, removed, tags]);

  const snapshot = (): Snapshot => ({
    groups,
    pending,
    joined,
    placed,
    rejected,
    removed,
  });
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
    dsToast("success", message, {
      description,
      // Stays until it's closed, so there's time to read what happened.
      duration: Infinity,
      action: { label: "Undo", onClick: () => restore(prev) },
    });
  /**
   * Accepting ends in the success pop-up (title, what happened, Done), so there's no toast as
   * well. Kept as a call so each accept still says, in one place, what it would report.
   */
  const acceptedNote = (..._args: Parameters<typeof notify>) => undefined;
  /** After a pop-up that shows its own success check: the toast follows once that pop-up closes. */
  const notifyAfterPopup = (...args: Parameters<typeof notify>) =>
    window.setTimeout(() => notify(...args), SUCCESS_MS);
  const NO_REASON = "No reason given";

  /** Suggest by role: Pending -> Joined, no zone yet. */
  const acceptByRole = (ids: string[]) => {
    const prev = snapshot();
    const r = acceptByRoleFn(pending, ids, new Date());
    setPending(r.pending);
    setJoined((j) => [...r.joined, ...j]);
    if (r.joined.length === 1)
      acceptedNote(`${r.joined[0]!.candidate.name} accepted`, prev, r.joined[0]!.role);
    else if (r.joined.length > 1)
      acceptedNote(
        `${applicants(r.joined.length)} accepted`,
        prev,
        [...new Set(r.joined.map((j) => j.role))].join(", "),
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
      acceptedNote(
        `${s.placed[0]!.candidate.name} accepted`,
        prev,
        `${s.placed[0]!.role} · ${s.placed[0]!.zone}`,
      );
    else if (zoned > 1) acceptedNote(`${applicants(zoned)} accepted`, prev, role);
    else if (a.joined.length > 0)
      acceptedNote(
        `${applicants(a.joined.length)} accepted`,
        prev,
        "No open places in the zones yet",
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
      acceptedNote(
        `${applicants(s.placed.length)} accepted`,
        prev,
        s.joined.length > 0 ? `${s.joined.length} joined without a zone` : undefined,
      );
    else if (a.joined.length > 0)
      acceptedNote(
        `${applicants(a.joined.length)} accepted`,
        prev,
        "No open places in the zones yet",
      );
  };

  const reject = (id: string, reason: string) => {
    const prev = snapshot();
    const r = rejectPendingCandidate(pending, id, reason || NO_REASON, new Date());
    setPending(r.pending);
    setRejected((x) => [...r.moved, ...x]);
    if (r.moved[0]) notify(`${applicants(1)} rejected`, prev);
  };

  const remove = (id: string, reason: string) => {
    const prev = snapshot();
    const who = placed.find((m) => m.candidate.id === id);
    const next = removePlaced(placed, removed, groups, id, reason, new Date());
    setPlaced(next.placed);
    setRemoved(next.removed);
    setGroups(next.groups);
    if (who) notify(`${who.candidate.name} removed`, prev);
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
        `${r.placed[0]!.candidate.name} assigned to ${r.placed[0]!.zone}`,
        prev,
        r.placed[0]!.role,
      );
    else if (r.placed.length > 1)
      notify(
        `${crew(r.placed.length)} assigned to zones`,
        prev,
        [...new Set(r.placed.map((m) => `${m.role} · ${m.zone}`))].join(", "),
      );
    else
      dsToast("info", "No one to assign", {
        description: "Everyone has a zone, or the zones are full.",
      });
  };

  const placeInZones = (
    placements: { id: string; groupId: string; role?: Role; shift?: string }[],
  ) => {
    const prev = snapshot();
    const now = new Date();
    const nextGroups = groups.map((g) => ({ ...g, roles: g.roles.map((r) => ({ ...r })) }));
    const target = new Map(placements.map((p) => [p.id, p]));
    const stay: JoinedEntry[] = [];
    const moved: MovedEntry[] = [];
    for (const entry of joined) {
      const to = target.get(entry.candidate.id);
      const role = to?.role ?? entry.role;
      const g = nextGroups.find((x) => x.id === to?.groupId);
      const r = g && slotOf(g, role, to?.shift ?? entry.shift);
      if (!g || !r || r.filled >= r.quota) {
        stay.push(entry);
        continue;
      }
      r.filled += 1;
      moved.push({
        candidate: entry.candidate,
        zone: g.zone,
        role,
        // A shift the admin picked wins; otherwise the shift of the place they take.
        shift: to?.shift ?? slotShift(r, g),
        date: now,
        ...carried(entry),
      });
    }
    // Rebalance: crew already in a zone, moved to another zone's empty place.
    let shifted = 0;
    const nextPlaced = placed.map((m) => {
      const to = target.get(m.candidate.id);
      const g = nextGroups.find((x) => x.id === to?.groupId);
      const from = nextGroups.find((x) => x.zone === m.zone);
      if (!to || !g || g.zone === m.zone) return m;
      const r = slotOf(g, m.role, to.shift ?? m.shift);
      if (!r || r.filled >= r.quota) return m;
      const out = from && slotOf(from, m.role, m.shift);
      if (out) out.filled = Math.max(out.filled - 1, 0);
      r.filled += 1;
      shifted += 1;
      return { ...m, zone: g.zone, shift: slotShift(r, g), date: now };
    });
    if (moved.length + shifted === 0) return;
    setGroups(nextGroups);
    setJoined(stay);
    setPlaced([...moved, ...nextPlaced]);
    const n = moved.length + shifted;
    notifyAfterPopup(
      n === 1 && moved.length === 1
        ? `${moved[0]!.candidate.name} placed in ${moved[0]!.zone}`
        : `${crew(n)} placed in zones`,
      prev,
      shifted > 0 ? `${shifted} moved from another zone` : undefined,
    );
  };

  /** +1 / -1 a zone role's filled count (manual moves may go over quota on purpose). */
  const bump = (
    gs: ZoneGroup[],
    zoneName: string | undefined,
    r: string,
    by: number,
    shift?: string,
  ) =>
    gs.map((g) => {
      if (g.zone !== zoneName) return g;
      // A role in two shifts: only the place in this person's shift moves.
      const slot = slotOf(g, r, shift);
      return {
        ...g,
        roles: g.roles.map((x) => (x === slot ? { ...x, filled: Math.max(x.filled + by, 0) } : x)),
      };
    });
  /** The shift someone gets in a zone: theirs if the zone has it for the role, else the place with room. */
  const shiftIn = (gs: ZoneGroup[], zoneName: string | undefined, role: string, shift?: string) => {
    const g = gs.find((x) => x.zone === zoneName);
    const slot = g && slotOf(g, role, shift);
    return g && slot ? slotShift(slot, g) : shift;
  };

  const approve = (
    ids: string[],
    opts: {
      role?: Role;
      shift?: string;
      groupId?: string;
      zoneOf?: Record<string, string | null>;
      /** The shift of the zone role each person was suggested for (by zone). */
      shiftOf?: Record<string, string>;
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
          shift: opts.shift ?? opts.shiftOf?.[c.id] ?? (opts.role ? undefined : c.shift),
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
      const ng = g && nextGroups.find((x) => x.id === g.id);
      const slot = ng && slotOf(ng, j.role, j.shift);
      const fits = !!slot && (j.role !== "Supervisor" || openSlots(slot) > 0);
      if (g && !fits) missed ??= { zone: g.zone, role: j.role };
      if (g && fits) {
        const shift = shiftIn(nextGroups, g.zone, j.role, j.shift);
        nextGroups = bump(nextGroups, g.zone, j.role, 1, shift);
        zoned.push({
          candidate: j.candidate,
          zone: g.zone,
          role: j.role,
          shift,
          date: now,
          ...carried(j),
        });
      } else stay.push(j);
    }
    setPending(next);
    setGroups(nextGroups);
    setJoined((x) => [...stay, ...x]);
    setPlaced((x) => [...zoned, ...x]);
    acceptedNote(
      `${applicants(newJoined.length)} accepted`,
      prev,
      missed
        ? `Joined without a zone: ${missed.zone} has no ${missed.role} places`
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
    notify(`${applicants(moved.length)} rejected`, prev);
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
        gs = bump(gs, m.zone, m.role, -1, m.shift);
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
    notify(`${crew(out.length)} ${to}`, prev);
  };
  const removeJoined = (ids: string[], reason: string) => leaveEvent(ids, reason, "removed");
  const rejectJoined = (ids: string[], reason: string) => leaveEvent(ids, reason, "rejected");

  const assignZone = (ids: string[], groupId: string, opts?: { quiet?: boolean }) => {
    const g = groups.find((x) => x.id === groupId);
    if (!g) return;
    const prev = snapshot();
    const now = new Date();
    const want = new Set(ids);
    let gs = groups;
    // One supervisor per zone: a full supervisor place can't take another.
    const fits = (r: string) => {
      const z = gs.find((zz) => zz.id === groupId);
      const x = z && slotOf(z, r);
      return !!x && (r !== "Supervisor" || openSlots(x) > 0);
    };
    const moved: MovedEntry[] = [];
    let skipped = 0;
    const keepJoined: JoinedEntry[] = [];
    for (const j of joined) {
      if (!want.has(j.candidate.id)) keepJoined.push(j);
      else if (!fits(j.role)) {
        skipped++;
        keepJoined.push(j);
      } else {
        const shift = shiftIn(gs, g.zone, j.role, j.shift);
        gs = bump(gs, g.zone, j.role, 1, shift);
        moved.push({
          candidate: j.candidate,
          zone: g.zone,
          role: j.role,
          shift,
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
      gs = bump(gs, m.zone, m.role, -1, m.shift);
      const shift = shiftIn(gs, g.zone, m.role, m.shift);
      gs = bump(gs, g.zone, m.role, 1, shift);
      moved.push(m);
      return { ...m, zone: g.zone, shift, date: now };
    });
    const fromJoined = moved.filter((m) => !placed.includes(m));
    if (moved.length === 0) {
      dsToast("info", `${g.zone} has no places for ${skipped === 1 ? "this role" : "these roles"}`);
      return;
    }
    setGroups(gs);
    setJoined(keepJoined);
    setPlaced([...fromJoined, ...nextPlaced]);
    if (!opts?.quiet)
      notify(
        `${crew(moved.length)} assigned to ${g.zone}`,
        prev,
        skipped ? `${skipped} skipped: ${g.zone} has no places for their role` : undefined,
      );
  };

  const unassignZone = (ids: string[], opts?: { quiet?: boolean }) => {
    const prev = snapshot();
    const want = new Set(ids);
    const back = placed.filter((m) => want.has(m.candidate.id));
    if (back.length === 0) return;
    let gs = groups;
    for (const m of back) gs = bump(gs, m.zone, m.role, -1, m.shift);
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
    if (!opts?.quiet)
      notify(
        back.length === 1
          ? `${back[0]!.candidate.name} unassigned`
          : `${crew(back.length)} unassigned`,
        prev,
      );
  };

  const syncZones = (plan: ZoneSync[]) => {
    const rename = new Map<string, string>();
    for (const g of groups) {
      const z = plan.find((p) => p.id === g.id);
      if (z && z.name !== g.zone) rename.set(g.zone, z.name);
    }
    const live = new Set(plan.map((z) => z.name));
    let pl: MovedEntry[] = placed.map((m) => {
      const to = m.zone ? rename.get(m.zone) : undefined;
      return to ? { ...m, zone: to } : m;
    });
    // People left in a removed zone, or a supervisor no longer picked, go back to Joined without a zone.
    const out = pl.filter(
      (m) =>
        (m.zone && !live.has(m.zone)) ||
        (m.role === "Supervisor" &&
          plan.find((z) => z.name === m.zone)?.supervisorId !== m.candidate.id),
    );
    pl = pl.filter((m) => !out.includes(m));
    let jn: JoinedEntry[] = [
      ...out.map((m) => ({
        candidate: m.candidate,
        role: m.role as Role,
        date: m.date,
        ...carried(m),
      })),
      ...joined,
    ];
    const now = new Date();
    for (const z of plan) {
      const id = z.supervisorId;
      if (!id || pl.some((m) => m.candidate.id === id && m.zone === z.name)) continue;
      const there = pl.find((m) => m.candidate.id === id);
      if (there) {
        pl = pl.map((m) => (m === there ? { ...m, zone: z.name } : m));
        continue;
      }
      const j = jn.find((x) => x.candidate.id === id);
      if (!j) continue;
      jn = jn.filter((x) => x !== j);
      pl = [
        {
          candidate: j.candidate,
          zone: z.name,
          role: "Supervisor",
          shift: j.shift,
          date: now,
          ...carried(j),
        },
        ...pl,
      ];
    }
    const gs: ZoneGroup[] = plan.map((z, i) => {
      const old = groups.find((g) => g.id === z.id);
      const totals = new Map<string, number>();
      for (const r of z.roles)
        if (r.role && r.role !== "Supervisor")
          totals.set(r.role, (totals.get(r.role) ?? 0) + r.count);
      const filled = (role: string) =>
        pl.filter((m) => m.zone === z.name && m.role === role).length;
      return {
        id: z.id,
        zone: z.name,
        area: old?.area ?? z.area,
        shift: old?.shift ?? groups[i % Math.max(groups.length, 1)]?.shift ?? "Morning",
        roles: [
          ...[...totals].map(([role, quota]) => ({
            id: `${z.id}:${role}`,
            role: role as Role,
            quota,
            filled: filled(role),
          })),
          {
            id: `${z.id}:Supervisor`,
            role: "Supervisor" as Role,
            quota: 1,
            filled: filled("Supervisor"),
          },
        ],
      };
    });
    setGroups(gs);
    setPlaced(pl);
    setJoined(jn);
  };

  const keepWithoutZone = (ids: string[]) => {
    const prev = snapshot();
    const want = new Set(ids);
    setJoined((x) =>
      x.map((j) => (want.has(j.candidate.id) ? { ...j, keptWithoutZone: true } : j)),
    );
    notify(
      `${crew(ids.length)} kept without a zone`,
      prev,
      "You can assign them in Joined anytime.",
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
      gs = bump(gs, m.zone, m.role, -1, m.shift);
      const fits = groups.find((g) => g.zone === m.zone)?.roles.some((r) => r.role === change.role);
      if (fits) {
        gs = bump(gs, m.zone, change.role, 1, change.shift ?? m.shift);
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
      `Role updated for ${crew(n)}`,
      prev,
      unzoned.length
        ? `${unzoned.length} unassigned: their zone has no ${change.role} places`
        : undefined,
    );
  };

  const bringBack = (kind: "rejected" | "removed", ids: string[]) => {
    const want = new Set(ids);
    const list = kind === "rejected" ? rejected : removed;
    const back = list.filter((e) => want.has(e.candidate.id));
    if (back.length === 0) return;
    const prev = snapshot();
    const now = new Date();
    const toRole = (e: MovedEntry): Role =>
      e.appliedRole ??
      ((ROLES as readonly string[]).includes(e.role) ? (e.role as Role) : ROLES[1]);
    setJoined((j) => [
      ...back.map((e) => ({
        candidate: e.candidate,
        role: toRole(e),
        date: now,
        shift: e.shift,
        ...carried(e),
      })),
      ...j,
    ]);
    (kind === "rejected" ? setRejected : setRemoved)(list.filter((e) => !want.has(e.candidate.id)));
    const who =
      back.length === 1
        ? back[0]!.candidate.name
        : kind === "rejected"
          ? applicants(back.length)
          : crew(back.length);
    (kind === "rejected" ? acceptedNote : notify)(
      `${who} ${kind === "rejected" ? "accepted" : "reactivated"}`,
      prev,
      "In Joined without a zone",
    );
  };

  /** Undo a rejection before they're told: back to Pending, in the role they applied for. */
  const undoReject = (ids: string[]) => {
    const want = new Set(ids);
    const back = rejected.filter((e) => want.has(e.candidate.id));
    if (back.length === 0) return;
    const prev = snapshot();
    const roleOf = (e: MovedEntry): Role =>
      e.appliedRole ??
      ((ROLES as readonly string[]).includes(e.role) ? (e.role as Role) : ROLES[1]);
    setPending((q) =>
      q.map((pg) => {
        const add = back.filter((e) => roleOf(e) === pg.role).map((e) => e.candidate);
        return add.length ? { ...pg, candidates: [...pg.candidates, ...add] } : pg;
      }),
    );
    setRejected((x) => x.filter((e) => !want.has(e.candidate.id)));
    notify(
      back.length === 1
        ? `${back[0]!.candidate.name} is back in Pending`
        : `${applicants(back.length)} back in Pending`,
      prev,
      "They were not notified",
    );
  };

  const editReason = (kind: "rejected" | "removed", ids: string[], reason: string) => {
    const want = new Set(ids);
    const prev = snapshot();
    const list = kind === "rejected" ? rejected : removed;
    (kind === "rejected" ? setRejected : setRemoved)(
      list.map((e) => (want.has(e.candidate.id) ? { ...e, reason: reason || NO_REASON } : e)),
    );
    notify(ids.length === 1 ? "Reason updated" : `Reason updated for ${ids.length} people`, prev);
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
        syncZones,
        editRole,
        keepWithoutZone,
        bringBack,
        undoReject,
        editReason,
        tags,
        saveTag,
        deleteTags,
        scenario,
        data,
        dataRun,
        setScenario,
        resetDemo,
      }}
    >
      {children}
    </CrewMatchContext.Provider>
  );
}
