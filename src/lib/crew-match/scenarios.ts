import {
  HEADS_UP,
  MOCK_GROUPS,
  MOCK_PENDING,
  MOCK_REJECTED,
  ONE_ZONE_GROUPS,
  REMOVED_NAMES,
  joinedCrew,
  openSlots,
  splitIntoZones,
  zoneOpenForRole,
  type Candidate,
  type JoinedEntry,
  type MovedEntry,
  type PendingRoleGroup,
  type Role,
  type ZoneGroup,
} from "./data";
import { seedTags, type Tags } from "./tags";

/** Every situation the prototype can show. "normal" is the starting event. */
export type ScenarioId =
  | "normal"
  | "someFilled"
  | "oneZone"
  | "emptyZone"
  | "emptyRole"
  | "allFilled"
  | "oneZoneFilled"
  | "notEnough"
  | "noPending"
  | "noResults"
  | "headsUp"
  | "allZoned"
  | "overCapacity"
  | "extraCrew"
  | "noJoined"
  | "noRejected"
  | "someRemoved";

export type ScenarioTab = "Pending" | "Joined" | "Rejected" | "Removed";

export interface ScenarioOption {
  id: ScenarioId;
  label: string;
  /** Where the situation is visible. Left out: stay in the current view. */
  opens?: "table" | "ai";
}

/** What the navigator offers on each tab in both proposals. */
export const SCENARIOS: Record<ScenarioTab, ScenarioOption[]> = {
  Pending: [
    { id: "normal", label: "Normal (5 zones)" },
    { id: "someFilled", label: "Some roles filled", opens: "ai" },
    { id: "oneZone", label: "Event with 1 zone", opens: "ai" },
    { id: "emptyZone", label: "A zone with no applicants", opens: "ai" },
    { id: "emptyRole", label: "A role nobody applied for", opens: "ai" },
    { id: "allFilled", label: "All roles filled, extra applicants", opens: "ai" },
    { id: "oneZoneFilled", label: "1 zone, all roles filled", opens: "ai" },
    { id: "notEnough", label: "Not enough applicants", opens: "ai" },
    { id: "headsUp", label: "Applicants with a heads up", opens: "ai" },
    { id: "noResults", label: "Search with no results" },
    { id: "noPending", label: "No pending applicants", opens: "table" },
  ],
  Joined: [
    { id: "normal", label: "Crew without a zone (5 zones)" },
    { id: "someFilled", label: "Some roles filled", opens: "ai" },
    { id: "allZoned", label: "Everyone has a zone", opens: "ai" },
    { id: "overCapacity", label: "Over zone capacity" },
    { id: "extraCrew", label: "Every role covered, extra crew", opens: "ai" },
    { id: "oneZone", label: "Event with 1 zone", opens: "ai" },
    { id: "noJoined", label: "No one joined yet", opens: "table" },
  ],
  Rejected: [
    { id: "normal", label: "Some rejected" },
    { id: "noRejected", label: "No one rejected yet" },
  ],
  Removed: [
    { id: "normal", label: "No one removed yet" },
    { id: "someRemoved", label: "Some removed" },
  ],
};

/** The name to show for a scenario: this tab's wording first, as "normal" reads differently per tab. */
export const scenarioLabel = (id: ScenarioId, tab: ScenarioTab) =>
  [...SCENARIOS[tab], ...Object.values(SCENARIOS).flat()].find((s) => s.id === id)!.label;

/** What "Search with no results" types into the search box. */
export const NO_RESULTS_QUERY = "Layan Qureshi";

/** Crew who already joined but have no zone yet: where the Joined tab starts. */
export const MOCK_JOINED = joinedCrew([
  ["Usher", 5],
  ["Security", 5],
  ["Cleaner", 3],
  ["Host", 3],
]);

/** Over-capacity event: 14 Security for 8 places left and 7 Ushers for 5. */
const OVER_JOINED = joinedCrew([
  ["Security", 14],
  ["Usher", 7],
  ["Cleaner", 3],
  ["Host", 3],
]);

const MOCK_REMOVED: MovedEntry[] = joinedCrew(
  [
    ["Usher", 1],
    ["Security", 2],
  ],
  REMOVED_NAMES,
).map((j, i) => ({
  candidate: { ...j.candidate, id: `x${i}`, staffId: `#${112900 + i * 17}` },
  role: j.role,
  date: j.date,
  zone: MOCK_GROUPS[i]!.zone,
  shift: "Full Time",
  reason: ["No show on the first day", "Asked to leave the event", "No reason given"][i]!,
  source: i === 1 ? "admin" : "superAdmin",
}));

/** Fill a role's places, zone by zone, until only `open` are left across the event. */
function leaveOpen(groups: ZoneGroup[], r: Role, open: number): ZoneGroup[] {
  let extra = zoneOpenForRole(groups, r) - open;
  return groups.map((g) => ({
    ...g,
    roles: g.roles.map((x) => {
      if (x.role !== r || extra <= 0) return x;
      const add = Math.min(openSlots(x), extra);
      extra -= add;
      return { ...x, filled: x.filled + add };
    }),
  }));
}

/**
 * The starting event has every place still open. These roles get fewer applicants than they need,
 * so the board shows both cells that suggestions can fill and cells that stay short.
 */
const STARTING_APPLIED: Partial<Record<Role, number>> = {
  Traffic: 2,
  Supervisor: 6,
  Photographer: 2,
};

/**
 * "Some roles filled" shows every case of the board at once: filled, filled by suggestions, short
 * with people in place, and needed with nobody at all. Made up for the design, not realistic.
 */
const SHOWCASE_FILLED: Record<string, Partial<Record<Role, number>>> = {
  "z1-main": { Usher: 5, Cleaner: 6, Supervisor: 5 },
  "z2-logistics": { Cleaner: 4 },
  "z3-vip": { Usher: 4 },
  "z4-media": { Photographer: 3, Supervisor: 6 },
  "z5-food": { Cleaner: 5, Usher: 3 },
};
/** How many people applied, for the roles that run short. */
const SHOWCASE_APPLIED: Partial<Record<Role, number>> = {
  Traffic: 0,
  Supervisor: 1,
  Photographer: 0,
};

/** The empty-zone event: these roles are needed in Zone 1 only, and nobody applied for them. */
const EMPTY_ZONE_ROLES: Role[] = ["Cleaner", "Supervisor"];
/** The empty-role event: needed in the zones, but nobody applied. */
const EMPTY_ROLE: Role = "Supervisor";

export interface ScenarioData {
  groups: ZoneGroup[];
  pending: PendingRoleGroup[];
  joined: JoinedEntry[];
  placed: MovedEntry[];
  rejected: MovedEntry[];
  removed: MovedEntry[];
  tags: Tags;
}

/** The starting data for one scenario. */
export function scenarioData(id: ScenarioId): ScenarioData {
  let groups: ZoneGroup[] =
    id === "oneZone" || id === "oneZoneFilled" ? ONE_ZONE_GROUPS : MOCK_GROUPS;
  let joined: JoinedEntry[] = MOCK_JOINED;
  let placed: MovedEntry[] = [];
  let applicants: (pg: PendingRoleGroup, open: number) => Candidate[] = (pg) => pg.candidates;

  if (id === "normal") {
    groups = groups.map((g) => ({ ...g, roles: g.roles.map((r) => ({ ...r, filled: 0 })) }));
    applicants = (pg) => pg.candidates.slice(0, STARTING_APPLIED[pg.role]);
  }
  if (id === "someFilled") {
    groups = groups.map((g) => ({
      ...g,
      roles: g.roles.map((r) => ({
        ...r,
        filled: Math.min(SHOWCASE_FILLED[g.id]?.[r.role] ?? r.filled, r.quota),
      })),
    }));
    applicants = (pg) => pg.candidates.slice(0, SHOWCASE_APPLIED[pg.role]);
  }
  if (id === "overCapacity") {
    joined = OVER_JOINED;
    groups = leaveOpen(leaveOpen(groups, "Security", 8), "Usher", 5);
  }
  if (id === "extraCrew") {
    // Enough joined people for every open place, plus a few more than the zones can take.
    const extra: Partial<Record<Role, number>> = { Security: 3, Usher: 2, Host: 2 };
    joined = joinedCrew(
      MOCK_PENDING.map((pg) => [pg.role, zoneOpenForRole(groups, pg.role) + (extra[pg.role] ?? 0)]),
    );
  }
  if (id === "noJoined") {
    joined = [];
    groups = groups.map((g) => ({ ...g, roles: g.roles.map((r) => ({ ...r, filled: 0 })) }));
  }
  if (id === "emptyZone") {
    const only = (r: { role: Role }) => EMPTY_ZONE_ROLES.includes(r.role);
    groups = groups.map((g, i) => ({
      ...g,
      roles: g.roles.filter((r) => (i === 0 ? only(r) : !only(r))),
    }));
    joined = joined.filter((j) => !only(j));
    applicants = (pg) => (only(pg) ? [] : pg.candidates);
  }
  if (id === "emptyRole") applicants = (pg) => (pg.role === EMPTY_ROLE ? [] : pg.candidates);
  if (id === "noPending") applicants = () => [];
  if (id === "notEnough")
    applicants = (pg, open) => pg.candidates.slice(0, Math.max(1, Math.floor(open * 0.6)));
  if (id === "headsUp")
    applicants = (pg) =>
      pg.candidates.map((c, i) =>
        i % 2 ? c : { ...c, tier: "review", headsUp: c.headsUp ?? HEADS_UP[(i / 2) % 3]! },
      );
  const full = id === "allFilled" || id === "oneZoneFilled";
  if (id === "allZoned" || full)
    ({ groups, joined, placed } = splitIntoZones(groups, joined, new Date()));
  if (full)
    groups = groups.map((g) => ({
      ...g,
      roles: g.roles.map((r) => ({ ...r, filled: Math.max(r.filled, r.quota) })),
    }));

  const pending = MOCK_PENDING.map((pg) => {
    const inZones = groups.flatMap((g) => g.roles.filter((r) => r.role === pg.role));
    const quota = inZones.reduce((n, r) => n + r.quota, 0);
    // Event-wide need already used up: places filled in the zones, plus joined without a zone.
    const filled =
      inZones.reduce((n, r) => n + r.filled, 0) + joined.filter((j) => j.role === pg.role).length;
    const open = Math.max(quota - filled, 0);
    return { role: pg.role, quota, filled, candidates: applicants(pg, open) };
  });
  return {
    groups,
    joined,
    placed,
    pending,
    tags: seedTags([
      ...pending.map((pg) => pg.candidates.map((c) => c.id)),
      [...placed, ...joined].map((e) => e.candidate.id),
    ]),
    rejected: id === "noRejected" ? [] : MOCK_REJECTED,
    removed: id === "someRemoved" ? MOCK_REMOVED : [],
  };
}
