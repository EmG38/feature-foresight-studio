import {
  CURRENT_ROLE,
  CURRENT_USER,
  ROLES,
  byScore,
  carried,
  isLowScore,
  openSlots,
  type Candidate,
  type JoinedEntry,
  type MovedEntry,
  type PendingRoleGroup,
  type Role,
  type RoleGroup,
  type ZoneGroup,
} from "./data";
import { mockContract } from "./score";

/** Proposal 3: the draft staffing plan. Only ids and decisions; nothing here has happened yet. */
export interface Plan {
  /** Who the plan puts in each zone and role (see cellKey). */
  cells: Record<string, string[]>;
  /** Stay where they are when the AI refills the plan. */
  locked: string[];
  /** The admin took them out: still backups, but the AI won't pick them again. */
  out: string[];
  /** Review items the admin said are fine: a person's id, or "short:Usher", "leftovers". */
  kept: string[];
  /** Rejected when the plan is published. */
  rejected: string[];
  /** Accepted without a zone when the plan is published. */
  noZone: string[];
}

export interface PlanEvent {
  groups: ZoneGroup[];
  pending: PendingRoleGroup[];
  joined: JoinedEntry[];
}
export interface PlanLists extends PlanEvent {
  placed: MovedEntry[];
  rejected: MovedEntry[];
  removed: MovedEntry[];
}

export interface PlanPerson {
  c: Candidate;
  /** The role they applied for or joined in. */
  role: Role;
  /** Already accepted, only getting a zone. */
  joined: boolean;
}

export const cellKey = (groupId: string, role: Role) => `${groupId}:${role}`;
const ranked = (a: PlanPerson, b: PlanPerson) => byScore(a.c, b.c);

const everyone = (e: PlanEvent): Map<string, PlanPerson> =>
  new Map<string, PlanPerson>([
    ...e.pending.flatMap((pg) =>
      pg.candidates.map((c) => [c.id, { c, role: pg.role, joined: false }] as const),
    ),
    ...e.joined
      .filter((j) => !j.keptWithoutZone)
      .map((j) => [j.candidate.id, { c: j.candidate, role: j.role, joined: true }] as const),
  ]);

/** Fill every open place (of one role, when given): joined people first, then applicants, best score first. */
export function fillPlan(e: PlanEvent, plan: Plan, onlyRole?: Role): Plan {
  const people = everyone(e);
  const cells = Object.fromEntries(
    Object.entries(plan.cells).map(([k, ids]) => [k, ids.filter((id) => people.has(id))]),
  );
  const used = new Set([
    ...Object.values(cells).flat(),
    ...plan.out,
    ...plan.rejected,
    ...plan.noZone,
  ]);
  const pool = [...people.values()]
    .filter((p) => !used.has(p.c.id) && (!onlyRole || p.role === onlyRole))
    .sort((a, b) => Number(b.joined) - Number(a.joined) || ranked(a, b));
  const slots = e.groups.flatMap((g) => g.roles.map((r) => ({ key: cellKey(g.id, r.role), r })));
  const open = (s: { key: string; r: RoleGroup }) => openSlots(s.r) - (cells[s.key]?.length ?? 0);
  for (const p of pool) {
    const target = slots
      .filter((s) => s.r.role === p.role && open(s) > 0)
      .sort((a, b) => open(b) - open(a))[0];
    if (target) cells[target.key] = [...(cells[target.key] ?? []), p.c.id];
  }
  return { ...plan, cells };
}

/** The AI's plan. Given the current one, it redraws it around the admin's decisions and locks. */
export function draftPlan(e: PlanEvent, current?: Plan): Plan {
  if (!current)
    return fillPlan(e, { cells: {}, locked: [], out: [], kept: [], rejected: [], noZone: [] });
  const cells = Object.fromEntries(
    Object.entries(current.cells).map(([k, ids]) => [
      k,
      ids.filter((id) => current.locked.includes(id) || current.kept.includes(id)),
    ]),
  );
  return fillPlan(e, { ...current, cells });
}

export interface PlanCell {
  key: string;
  group: ZoneGroup;
  role: Role;
  quota: number;
  /** People the zone already had. */
  before: number;
  people: PlanPerson[];
  total: number;
  gap: number;
  /** full: green. partial: amber, backups can fill it. short: red, empty or nobody left to add. */
  status: "full" | "partial" | "short";
}

export type ReviewItem =
  | { kind: "person"; key: string; person: PlanPerson; cell: PlanCell; better?: PlanPerson }
  | { kind: "short"; key: string; role: Role; gap: number; zones: string[]; canFill: boolean }
  | { kind: "leftovers"; key: string; people: PlanPerson[] }
  | { kind: "over"; key: string; people: PlanPerson[] };

export interface PlanView {
  roles: Role[];
  cells: Map<string, PlanCell>;
  people: Map<string, PlanPerson>;
  /** Applicants not in the plan, best score first; people the admin took out come last. */
  backups: PlanPerson[];
  review: ReviewItem[];
  filled: number;
  quota: number;
  accepted: number;
  zoned: number;
  shortRoles: Role[];
}

/** Everything the board, the panel and the review list show, worked out from the plan. */
export function viewPlan(e: PlanEvent, plan: Plan): PlanView {
  const people = everyone(e);
  const inPlan = new Set(Object.values(plan.cells).flat());
  const staged = new Set([...plan.rejected, ...plan.noZone]);
  const isOut = (p: PlanPerson) => plan.out.includes(p.c.id);
  const free = [...people.values()].filter((p) => !inPlan.has(p.c.id) && !staged.has(p.c.id));
  const backups = free
    .filter((p) => !p.joined)
    .sort((a, b) => Number(isOut(a)) - Number(isOut(b)) || ranked(a, b));
  const next = (role: Role) => free.filter((p) => p.role === role && !isOut(p));

  const cells = new Map<string, PlanCell>();
  for (const g of e.groups)
    for (const r of g.roles) {
      const key = cellKey(g.id, r.role);
      const list = (plan.cells[key] ?? []).flatMap((id) => people.get(id) ?? []).sort(ranked);
      const total = r.filled + list.length;
      const gap = Math.max(r.quota - total, 0);
      cells.set(key, {
        key,
        group: g,
        role: r.role,
        quota: r.quota,
        before: r.filled,
        people: list,
        total,
        gap,
        status: gap === 0 ? "full" : total === 0 || next(r.role).length === 0 ? "short" : "partial",
      });
    }
  const all = [...cells.values()];
  const roles = ROLES.filter((r) => all.some((c) => c.role === r));
  const shortRoles = roles.filter((r) => all.some((c) => c.role === r && c.gap > 0));

  const review: ReviewItem[] = [];
  for (const cell of all)
    for (const person of cell.people) {
      const { c } = person;
      // Whoever already joined was accepted by an admin: that decision isn't reopened here.
      if (person.joined || plan.kept.includes(c.id) || !(c.headsUp || isLowScore(c))) continue;
      const better = next(cell.role)
        .filter((p) => !p.c.headsUp && !isLowScore(p.c))
        .sort(ranked)[0];
      review.push({ kind: "person", key: c.id, person, cell, ...(better ? { better } : {}) });
    }
  for (const role of shortRoles) {
    const key = `short:${role}`;
    if (plan.kept.includes(key)) continue;
    const gaps = all.filter((c) => c.role === role && c.gap > 0);
    review.push({
      kind: "short",
      key,
      role,
      gap: gaps.reduce((n, c) => n + c.gap, 0),
      zones: gaps.map((c) => c.group.zone),
      canFill: next(role).length > 0,
    });
  }
  const over = free.filter((p) => p.joined).sort(ranked);
  if (over.length > 0 && !plan.kept.includes("over"))
    review.push({ kind: "over", key: "over", people: over });
  // Applicants whose role is covered everywhere. Those of a short role are offered there instead.
  const leftovers = backups.filter((p) => !isOut(p) && !shortRoles.includes(p.role));
  if (leftovers.length > 0 && !plan.kept.includes("leftovers"))
    review.push({ kind: "leftovers", key: "leftovers", people: leftovers });

  const planned = all.flatMap((c) => c.people);
  return {
    roles,
    cells,
    people,
    backups,
    review,
    filled: all.reduce((n, c) => n + Math.min(c.total, c.quota), 0),
    quota: all.reduce((n, c) => n + c.quota, 0),
    accepted:
      planned.filter((p) => !p.joined).length + plan.noZone.filter((id) => people.has(id)).length,
    zoned: planned.filter((p) => p.joined).length,
    shortRoles,
  };
}

const without = (ids: string[], gone: string[]) => ids.filter((id) => !gone.includes(id));

/** Take people out of the plan; their places open up. */
export const takeOut = (plan: Plan, ids: string[]): Plan => ({
  ...plan,
  cells: Object.fromEntries(Object.entries(plan.cells).map(([k, v]) => [k, without(v, ids)])),
  locked: without(plan.locked, ids),
  kept: without(plan.kept, ids),
  out: [...new Set([...plan.out, ...ids])],
});

/** Put someone in a zone and role, instead of `instead` when given. */
export function putIn(plan: Plan, key: string, id: string, instead?: string): Plan {
  const p = instead ? takeOut(plan, [instead]) : plan;
  const cells = Object.fromEntries(Object.entries(p.cells).map(([k, v]) => [k, without(v, [id])]));
  return {
    ...p,
    cells: { ...cells, [key]: [...(cells[key] ?? []), id] },
    out: without(p.out, [id]),
  };
}

/** Who makes room for a swap: nobody while a place is open, else the lowest score that isn't locked. */
export function swapOutFor(plan: Plan, cell: PlanCell): PlanPerson | "open" | "locked" {
  if (cell.gap > 0) return "open";
  const movable = cell.people.filter((p) => !p.joined && !plan.locked.includes(p.c.id));
  return movable.length > 0 ? movable[movable.length - 1]! : "locked";
}

export const rejectInPlan = (plan: Plan, ids: string[]): Plan => {
  const p = takeOut(plan, ids);
  return { ...p, out: without(p.out, ids), rejected: [...new Set([...p.rejected, ...ids])] };
};

/** Make the plan real: accept, place, reject. The contracts get mock answers. */
export function publishPlan(
  lists: PlanLists,
  plan: Plan,
  now: Date,
  manyDeclines = false,
): PlanLists {
  const view = viewPlan(lists, plan);
  const accepted = { by: CURRENT_USER, via: "ai" as const, at: now };
  const before = new Map(lists.joined.map((j) => [j.candidate.id, j]));
  const gone = new Set<string>([...plan.rejected, ...plan.noZone]);
  const placed: MovedEntry[] = [];
  for (const cell of view.cells.values())
    for (const p of cell.people) {
      gone.add(p.c.id);
      const j = before.get(p.c.id);
      placed.push({
        candidate: p.c,
        zone: cell.group.zone,
        role: cell.role,
        shift: j?.shift ?? cell.group.shift,
        date: now,
        ...(j
          ? { ...carried(j), contract: "accepted" as const }
          : { accepted, contract: mockContract(p.c.id, manyDeclines) }),
        ...(p.role !== cell.role ? { appliedRole: p.role } : {}),
      });
    }
  const pick = (ids: string[]) =>
    ids.flatMap((id) => {
      const p = view.people.get(id);
      return p && !p.joined ? [p] : [];
    });
  return {
    groups: lists.groups.map((g) => ({
      ...g,
      roles: g.roles.map((r) => ({
        ...r,
        filled: r.filled + (view.cells.get(cellKey(g.id, r.role))?.people.length ?? 0),
      })),
    })),
    pending: lists.pending.map((pg) => ({
      ...pg,
      candidates: pg.candidates.filter((c) => !gone.has(c.id)),
    })),
    joined: [
      ...pick(plan.noZone).map((p) => ({
        candidate: p.c,
        role: p.role,
        date: now,
        keptWithoutZone: true,
        accepted,
        contract: mockContract(p.c.id, manyDeclines),
      })),
      ...lists.joined
        .filter((j) => !gone.has(j.candidate.id))
        .map((j) => ({
          ...j,
          contract: "accepted" as const,
          ...(plan.kept.includes("over") ? { keptWithoutZone: true } : {}),
        })),
    ],
    placed: [...placed, ...lists.placed],
    rejected: [
      ...pick(plan.rejected).map((p) => ({
        candidate: p.c,
        role: p.role,
        date: now,
        reason: isLowScore(p.c) ? "Score below 40%" : "Not selected in the staffing plan",
        source: CURRENT_ROLE,
      })),
      ...lists.rejected,
    ],
    removed: lists.removed,
  };
}

/** The next backup for a role: the best applicant still waiting, left out while their score is low. */
export const nextBackup = (pending: PendingRoleGroup[], role: string): Candidate | undefined =>
  [...(pending.find((pg) => pg.role === role)?.candidates ?? [])]
    .filter((c) => !isLowScore(c))
    .sort(byScore)[0];
