import {
  MOCK_GROUPS,
  MOCK_PENDING,
  MOCK_REJECTED,
  MOCK_REMOVED,
  ONE_ZONE_GROUPS,
  headsUpFor,
  joinedCrew,
  openSlots,
  placesByShift,
  spreadShifts,
  splitIntoZones,
  zoneOpenForRole,
  slotShift,
  type Candidate,
  type JoinedEntry,
  type MovedEntry,
  type PendingRoleGroup,
  type Role,
  type ZoneGroup,
} from "./data";
import { seedTags, type Tags } from "./tags";

/** Every situation the prototype can show, with its name. "normal" is the starting event. */
export const SCENARIO_LABEL = {
  normal: "Normal, some crew in zones",
  empty: "Nobody in a zone yet",
  oneZone: "Event with 1 zone",
  someFilled: "Some roles filled",
  fullZone: "1 of 5 zones is full",
  allFilled: "All roles filled",
  oneZoneFilled: "Event with 1 zone, all filled",
  notEnough: "Not enough applicants",
  emptyZone: "A zone with no applicants",
  emptyRole: "A role with no applicants",
  headsUp: "Many applicants to check",
  noResults: "Search with no results",
  noPending: "No pending applicants",
  enoughCrew: "Crew for every place",
  overCapacity: "Over zone capacity",
  allZoned: "Everyone has a zone",
  allKept: "Everyone kept without a zone",
  noJoined: "No crew yet",
} as const;
export type ScenarioId = keyof typeof SCENARIO_LABEL;

/** The AI views. Scenarios can only be picked inside one of them. */
export type ScenarioView = "role" | "zones" | "joined";

/** What the navigator offers in each view: only what that view can really show. */
export const SCENARIOS: Record<ScenarioView, ScenarioId[]> = {
  role: [
    "normal",
    "empty",
    "someFilled",
    "allFilled",
    "notEnough",
    "emptyRole",
    "headsUp",
    "noResults",
    "noPending",
  ],
  zones: [
    "normal",
    "empty",
    "oneZone",
    "someFilled",
    "fullZone",
    "allFilled",
    "oneZoneFilled",
    "notEnough",
    "emptyZone",
    "emptyRole",
    "headsUp",
    "noResults",
    "noPending",
  ],
  joined: [
    "normal",
    "empty",
    "oneZone",
    "someFilled",
    "fullZone",
    "enoughCrew",
    "overCapacity",
    "allZoned",
    "allKept",
    "noResults",
    "noJoined",
  ],
};

/** Nothing on screen to keep: leaving the tab goes back to the normal event. */
export const BLANK_SCENARIOS: ScenarioId[] = ["noResults", "noPending", "noJoined"];

/** What "Search with no results" types into the search box. */
export const NO_RESULTS_QUERY = "Layan Qureshi";

type Counts = [Role, number, string?][];
type Shares = Record<string, Partial<Record<Role, number>>>;
/** Crew who already joined but have no zone yet (on top of the crew in zones). */
const STARTING_CREW: Counts = [
  ["Usher", 20],
  ["Security", 20],
  ["Cleaner", 12],
  ["Host", 12],
];
export const MOCK_JOINED = joinedCrew(STARTING_CREW);
/** Normal: crew who joined without a zone, for each zone place of their role. */
const NORMAL_CREW_PER_PLACE = 55;

/** Over-capacity event: 14 Security for 8 places left and 7 Ushers for 5. */
const TOO_MANY_CREW: Counts = [
  ["Security", 14],
  ["Usher", 7],
  ["Cleaner", 3],
  ["Host", 3],
];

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
const SHOWCASE_FILLED: Shares = {
  "z1-main": { Usher: 1, Cleaner: 1, Supervisor: 1 },
  "z2-logistics": { Cleaner: 0.2 },
  "z3-vip": { Usher: 0.6, Guard: 0.7 },
  "z4-media": { Photographer: 0.6, Supervisor: 1 },
  "z5-food": { Cleaner: 1, Usher: 0.4 },
};
/**
 * The normal event: crew already in some zones, some zones partly filled, a supervisor in three of
 * the five zones, nothing over capacity. The crew without a zone come on top (STARTING_CREW).
 */
const NORMAL_FILLED: Shares = {
  "z1-main": { Supervisor: 1, Usher: 0.2, Security: 0.2 },
  "z2-logistics": { Traffic: 0.2, Cleaner: 0.2 },
  "z3-vip": { Supervisor: 1, Guard: 0.2, Host: 0.2 },
  "z4-media": { Supervisor: 1, Photographer: 0.2, Security: 0.2 },
  "z5-food": { Usher: 0.2, Cleaner: 0.2 },
};
/** How much of a role's places are filled in a zone, from 0 to 1 (1: full). */
const share = (s: Shares, g: ZoneGroup, r: ZoneGroup["roles"][number]) =>
  Math.round(r.quota * (s[g.id]?.[r.role as Role] ?? 0));

/** How many people applied, for the roles that run short. */
const SHOWCASE_APPLIED: Partial<Record<Role, number>> = {
  Traffic: 0,
  Supervisor: 1,
  Photographer: 0,
};

/** The empty-zone event: these roles are needed in Zone 1 only, and nobody applied for them. */
const EMPTY_ZONE_ROLES: Role[] = ["Security", "Supervisor"];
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

const mapFilled = (
  groups: ZoneGroup[],
  filled: (g: ZoneGroup, r: ZoneGroup["roles"][number]) => number,
): ZoneGroup[] =>
  groups.map((g) => ({
    ...g,
    roles: g.roles.map((r) => ({ ...r, filled: Math.min(filled(g, r), r.quota) })),
  }));

/** Crew without a zone, plus one real person for every place the zones count as filled. */
function crewFor(waiting: Counts, groups: ZoneGroup[]) {
  const seats = groups.flatMap((g) =>
    g.roles.flatMap((r) =>
      Array.from({ length: r.filled }, () => ({
        role: r.role as Role,
        zone: g.zone,
        shift: slotShift(r, g),
      })),
    ),
  );
  // Crew without a zone joined for the shifts that still have open places, so a split can seat them.
  const shifted: Counts = waiting.flatMap(([r, n, sh]): Counts => {
    if (sh) return [[r, n, sh]];
    const open = placesByShift(groups, r, true);
    const slots = open.some((x) => x.places > 0) ? open : placesByShift(groups, r);
    return spreadShifts(n, slots).map((x): [Role, number, string] => [r, 1, x]);
  });
  const all = joinedCrew([
    ...shifted,
    ...seats.map((s): [Role, number, string?] => [s.role, 1, s.shift]),
  ]);
  const joined = all.slice(0, all.length - seats.length);
  const placed: MovedEntry[] = all
    .slice(joined.length)
    .map((j, i) => ({ ...j, zone: seats[i]!.zone, shift: seats[i]!.shift }));
  return { joined, placed };
}

/**
 * The starting data for one scenario. Normal has crew in some zones; the other scenarios, unless
 * they're about filled places, start with every place open.
 */
/**
 * The data behind a scenario. "normalJoined" is the normal event as Joined's AI opens it: the same
 * zones, with crew waiting for every open place (Pending's normal keeps those places for applicants).
 */
export type ScenarioDataId = ScenarioId | "normalJoined";
export function scenarioData(id: ScenarioDataId): ScenarioData {
  const oneZone = id === "oneZone" || id === "oneZoneFilled";
  const full = id === "allFilled" || id === "oneZoneFilled";
  let groups = mapFilled(oneZone ? ONE_ZONE_GROUPS : MOCK_GROUPS, (_, r) => (full ? r.quota : 0));
  let waiting: Counts = full || id === "noJoined" ? [] : STARTING_CREW;
  let applicants = (pg: PendingRoleGroup, _open: number): Candidate[] =>
    full ? pg.candidates : pg.candidates.slice(0, STARTING_APPLIED[pg.role]);

  if (id === "normal" || id === "normalJoined")
    groups = mapFilled(groups, (g, r) => share(NORMAL_FILLED, g, r));
  // The happy paths (and Nobody in a zone yet): every applicant applied, so every open place in every zone has someone to suggest.
  if (id === "normal" || id === "normalJoined" || id === "oneZone" || id === "empty")
    applicants = (pg) => pg.candidates;
  if (id === "oneZone") {
    // One zone holds the whole event: never ask for more of a role than there are fitting applicants.
    const fit = (r: string, shift: string | undefined) =>
      MOCK_PENDING.find((pg) => pg.role === r)?.candidates.filter(
        (c) => (c.score ?? 0) >= 40 && c.shift === shift,
      ).length ?? 0;
    groups = groups.map((g) => ({
      ...g,
      roles: g.roles.map((r) => ({
        ...r,
        quota: Math.min(r.quota, r.filled + fit(r.role, r.shift ?? g.shift)),
      })),
    }));
  }
  // Joined's happy path: crew without a zone for every open place, in every role and zone.
  // Event with 1 zone opens only by zone or in Joined, so it has both at once.
  if (id === "normalJoined" || id === "oneZone")
    waiting = MOCK_PENDING.map((pg) => [pg.role, zoneOpenForRole(groups, pg.role)]);
  // Normal: 55 crew without a zone for each zone place, so Joined's split starts with a full batch
  // of 50 everywhere, and by role every role and shift still has more than 50 places open.
  if (id === "normal")
    waiting = MOCK_PENDING.filter((pg) => pg.role !== "Supervisor").map((pg) => [
      pg.role,
      NORMAL_CREW_PER_PLACE *
        groups.reduce((n, g) => n + g.roles.filter((r) => r.role === pg.role).length, 0),
    ]);
  if (id === "someFilled") {
    groups = mapFilled(MOCK_GROUPS, (g, r) =>
      SHOWCASE_FILLED[g.id]?.[r.role as Role] !== undefined
        ? share(SHOWCASE_FILLED, g, r)
        : r.filled,
    );
    applicants = (pg) => pg.candidates.slice(0, SHOWCASE_APPLIED[pg.role]);
  }
  if (id === "fullZone") groups = mapFilled(groups, (g, r) => (g === groups[0] ? r.quota : 0));
  if (id === "overCapacity") {
    waiting = TOO_MANY_CREW;
    groups = leaveOpen(leaveOpen(groups, "Security", 8), "Usher", 5);
  }
  if (id === "enoughCrew")
    waiting = MOCK_PENDING.map((pg) => [pg.role, zoneOpenForRole(groups, pg.role)]);
  if (id === "emptyZone") {
    const only = (role: string) => EMPTY_ZONE_ROLES.includes(role as Role);
    groups = groups.map((g, i) => ({
      ...g,
      roles: g.roles.filter((r) => only(r.role) === (i === 0)),
    }));
    applicants = (pg) => (only(pg.role) ? [] : pg.candidates.slice(0, STARTING_APPLIED[pg.role]));
  }
  if (id === "emptyRole")
    applicants = (pg) =>
      pg.role === EMPTY_ROLE ? [] : pg.candidates.slice(0, STARTING_APPLIED[pg.role]);
  if (id === "noPending") applicants = () => [];
  if (id === "notEnough")
    applicants = (pg, open) => pg.candidates.slice(0, Math.max(1, Math.floor(open * 0.6)));
  if (id === "headsUp")
    applicants = (pg) =>
      pg.candidates
        .slice(0, STARTING_APPLIED[pg.role])
        .map((c, i) =>
          i % 2 ? c : { ...c, tier: "review", headsUp: c.headsUp ?? headsUpFor(c, i / 2) },
        );

  let { joined, placed } = crewFor(waiting, groups);
  if (id === "allZoned") ({ groups, joined, placed } = splitIntoZones(groups, joined, new Date()));
  if (id === "allKept") joined = joined.map((j) => ({ ...j, keptWithoutZone: true }));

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
    rejected: MOCK_REJECTED,
    removed: MOCK_REMOVED,
  };
}
