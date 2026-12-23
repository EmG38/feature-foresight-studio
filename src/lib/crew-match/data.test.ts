import { describe, expect, it } from "vitest";
import { BATCH } from "./batch";
import {
  BASE_GROUPS,
  MOCK_GROUPS,
  ONE_ZONE_GROUPS,
  MOCK_PENDING,
  ROLES,
  acceptByRole,
  formatScoredAgo,
  isLowScore,
  isZoneFull,
  openSlots,
  overCapacity,
  pendingOpen,
  joinedByZone,
  pendingByRoleShift,
  pendingByRole,
  pendingByZone,
  suggestForJoined,
  suggestForRoles,
  suggestForZones,
  samePlan,
  shuffleZones,
  rejectPendingCandidate,
  removePlaced,
  splitIntoZones,
  zoneOpenForRole,
  type PendingRoleGroup,
  type ZoneGroup,
  slotShift,
  roleShiftPlaces,
} from "./data";
import { MOCK_JOINED, SCENARIOS, scenarioData, type ScenarioId } from "./scenarios";

const now = new Date("2026-11-16T10:30:00Z");
const pendingOf = (ps: PendingRoleGroup[], role: string) => ps.find((p) => p.role === role)!;
const zoneOf = (gs: ZoneGroup[], id: string) => gs.find((g) => g.id === id)!;
const roleOf = (gs: ZoneGroup[], id: string, r: string) =>
  zoneOf(gs, id).roles.find((x) => x.role === r)!;

describe("scored-ago label", () => {
  it("reads minutes, hours, days", () => {
    expect(formatScoredAgo(0)).toBe("Scored just now");
    expect(formatScoredAgo(2)).toBe("Scored 2 min ago");
    expect(formatScoredAgo(60)).toBe("Scored 1 hr ago");
    expect(formatScoredAgo(2880)).toBe("Scored 2 days ago");
  });
});

describe("roles and zones", () => {
  it("uses the fixed set of 8 roles", () => {
    expect([...ROLES]).toEqual([
      "Supervisor",
      "Traffic",
      "Usher",
      "Security",
      "Host",
      "Cleaner",
      "Photographer",
      "Guard",
    ]);
  });
  it("has 5 zones, each with 2-3 roles from the fixed set, and no candidates of their own anymore", () => {
    expect(BASE_GROUPS).toHaveLength(5);
    for (const g of BASE_GROUPS) {
      expect(g.roles.length).toBeGreaterThanOrEqual(2);
      expect(g.roles.length).toBeLessThanOrEqual(3);
      for (const r of g.roles) expect(ROLES).toContain(r.role);
    }
  });
});

describe("Full badge", () => {
  it("shows once every role hits its quota, without confirmation", () => {
    // Seed fixture, before expand() overwrites quotas to the 5-8 demo range — same fixture the "full" baseline was authored against.
    expect(isZoneFull(zoneOf(BASE_GROUPS, "z4-media"))).toBe(true);
    const gs = MOCK_GROUPS.map((g) =>
      g.id === "z3-vip" ? { ...g, roles: g.roles.map((r) => ({ ...r, filled: r.quota })) } : g,
    );
    expect(isZoneFull(zoneOf(gs, "z3-vip"))).toBe(true);
  });
});

describe("Pending pool is event-wide, by role only", () => {
  it("merges applicants for the same role across every zone (Usher applied in z1-main and z5-food)", () => {
    const usher = pendingOf(MOCK_PENDING, "Usher");
    expect(usher.candidates.some((c) => c.id === "c4")).toBe(true); // z1-main
    expect(usher.candidates.some((c) => c.id === "c9")).toBe(true); // z5-food
  });
  it("a role's quota is the sum of every zone's need for it", () => {
    const security = pendingOf(MOCK_PENDING, "Security");
    const total = MOCK_GROUPS.reduce(
      (n, g) => n + g.roles.filter((r) => r.role === "Security").reduce((m, r) => m + r.quota, 0),
      0,
    );
    expect(security.quota).toBe(total);
  });
  it("people with something to check stay in Pending with a score, and are never swept up as Ready", () => {
    const flagged = MOCK_PENDING.flatMap((p) => p.candidates).filter((c) => c.headsUp);
    expect(flagged.length).toBeGreaterThan(5);
    expect(flagged.every((c) => c.score != null && c.tier === "review")).toBe(true);
  });
});

describe("Suggest by role", () => {
  it("accepting moves people from Pending straight to Joined, no zone attached", () => {
    const pg: PendingRoleGroup = {
      role: "Security",
      quota: 2,
      filled: 0,
      candidates: [
        {
          id: "s1",
          staffId: "#1",
          nationality: "SA",
          name: "A",
          tier: "ready",
          score: 96,
          reason: "",
          scoredMinutesAgo: 1,
        },
      ],
    };
    const r = acceptByRole([pg], ["s1"], now);
    expect(r.joined).toEqual([{ candidate: pg.candidates[0], role: "Security", date: now }]);
    expect(r.pending[0]!.filled).toBe(1);
    expect(r.pending[0]!.candidates).toEqual([]);
  });
  it("never accepts beyond the role's remaining open capacity", () => {
    const pg: PendingRoleGroup = {
      role: "Security",
      quota: 1,
      filled: 0,
      candidates: [
        {
          id: "s1",
          staffId: "#1",
          nationality: "SA",
          name: "A",
          tier: "ready",
          score: 96,
          reason: "",
          scoredMinutesAgo: 1,
        },
        {
          id: "s2",
          staffId: "#2",
          nationality: "SA",
          name: "B",
          tier: "ready",
          score: 90,
          reason: "",
          scoredMinutesAgo: 1,
        },
      ],
    };
    const r = acceptByRole([pg], ["s1", "s2"], now);
    expect(r.joined).toHaveLength(1);
    expect(r.pending[0]!.candidates).toHaveLength(1);
  });
  it("rejecting a Pending candidate never touches event-wide capacity", () => {
    const pg: PendingRoleGroup = {
      role: "Security",
      quota: 2,
      filled: 0,
      candidates: [
        {
          id: "s1",
          staffId: "#1",
          nationality: "SA",
          name: "A",
          tier: "review",
          score: 70,
          reason: "",
          scoredMinutesAgo: 1,
        },
      ],
    };
    const r = rejectPendingCandidate([pg], "s1", "Too far", now);
    expect(r.pending[0]!.filled).toBe(0);
    expect(r.moved[0]).toMatchObject({ reason: "Too far" });
    expect(r.moved[0]!.zone).toBeUndefined();
  });
});

const ALL = [...new Set(Object.values(SCENARIOS).flat())];

describe("scenarios", () => {
  it("starts with joined crew who have no zone, and the AI can place all of them", () => {
    for (const id of ["empty"] as const) {
      const d = scenarioData(id);
      expect(d.joined).toHaveLength(MOCK_JOINED.length);
      expect(d.placed).toEqual([]);
      expect(splitIntoZones(d.groups, d.joined, now).joined).toEqual([]);
    }
  });
  it("normal has crew in some zones, one supervisor at most, and crew without a zone", () => {
    const d = scenarioData("normal");
    const roles = d.groups.flatMap((g) => g.roles);
    expect(roles.some((r) => r.filled > 0)).toBe(true);
    expect(roles.some((r) => r.filled === 0)).toBe(true);
    expect(roles.every((r) => r.filled < r.quota || r.role === "Supervisor")).toBe(true);
    // 55 crew without a zone for each zone place of their role (11 places).
    expect(d.joined).toHaveLength(55 * 11);
    for (const g of d.groups)
      expect(g.roles.find((r) => r.role === "Supervisor")!.filled).toBeLessThanOrEqual(1);
  });
  it("nobody in a zone yet has no filled role, and someone to suggest for each", () => {
    const d = scenarioData("empty");
    expect(d.groups.flatMap((g) => g.roles).every((r) => r.filled === 0)).toBe(true);
    for (const p of d.pending) {
      expect(p.filled).toBeLessThan(p.quota);
      expect(p.candidates.length).toBeGreaterThan(0);
    }
  });

  it("some roles filled shows every case of the board", () => {
    const d = scenarioData("someFilled");
    const { zones, unassigned } = pendingByZone(d.groups, d.pending);
    const cells = zones.flatMap((z) => z.roles);
    const gap = (r: (typeof cells)[number]) => r.quota - r.filled - r.candidates.length;
    const spare = (role: string) => unassigned.some((u) => u.role === role);
    const short = cells.filter((r) => gap(r) > 0 && !spare(r.role));
    expect(cells.some((r) => r.filled === r.quota)).toBe(true);
    expect(cells.some((r) => r.filled > 0 && r.candidates.length > 0 && gap(r) === 0)).toBe(true);
    expect(short.some((r) => r.filled > 0)).toBe(true);
    expect(short.some((r) => r.filled === 0 && r.candidates.length === 0)).toBe(true);
    expect(cells.some((r) => r.candidates.some((c) => c.tier === "review"))).toBe(true);
  });
  it("every scenario has a zone, and only one is over capacity", () => {
    for (const id of ALL) {
      const d = scenarioData(id);
      expect(d.groups.length).toBeGreaterThan(0);
      expect(overCapacity(d.groups, d.joined, d.placed).total).toBe(id === "overCapacity" ? 8 : 0);
    }
  });
  it("only the scenarios about filled places start with any, and each has a person in it", () => {
    const some = [
      "normal",
      "someFilled",
      "fullZone",
      "allFilled",
      "oneZoneFilled",
      "overCapacity",
      "allZoned",
    ];
    for (const id of ALL) {
      const d = scenarioData(id);
      const filled = d.groups.flatMap((g) => g.roles).reduce((n, r) => n + r.filled, 0);
      expect(filled > 0, id).toBe(some.includes(id));
      expect(d.placed, id).toHaveLength(filled);
      for (const g of d.groups)
        for (const r of g.roles)
          expect(
            d.placed.filter(
              (p) => p.zone === g.zone && p.role === r.role && p.shift === slotShift(r, g),
            ),
          ).toHaveLength(r.filled);
    }
  });
  it("by role offers nothing about zones", () => {
    for (const id of ["oneZone", "oneZoneFilled", "fullZone", "emptyZone"] as const)
      expect(SCENARIOS.role).not.toContain(id);
  });
  it("heads-ups are only documents that expired, and fit the person", () => {
    for (const id of ALL)
      for (const c of scenarioData(id).pending.flatMap((p) => p.candidates)) {
        if (!c.headsUp) continue;
        expect(c.headsUp).toMatch(/expired/);
        if (c.headsUp.includes("Iqama")) expect(c.nationality).not.toBe("Saudi Arabia");
        if (c.headsUp.includes("National ID")) expect(c.nationality).toBe("Saudi Arabia");
        if (c.reason.includes("certificates valid")) expect(c.headsUp).not.toContain("certificate");
      }
  });
  it("each empty or full case really is one", () => {
    const people = (id: ScenarioId) => scenarioData(id).pending.flatMap((p) => p.candidates);
    expect(people("noPending")).toEqual([]);
    expect(scenarioData("allZoned").joined).toEqual([]);
    expect([...scenarioData("noJoined").joined, ...scenarioData("noJoined").placed]).toEqual([]);
    expect(scenarioData("allKept").joined.every((j) => j.keptWithoutZone)).toBe(true);
    expect(scenarioData("fullZone").groups.filter(isZoneFull)).toHaveLength(1);
    expect(scenarioData("allFilled").groups.every(isZoneFull)).toBe(true);
    expect(people("headsUp").filter((c) => c.headsUp).length).toBeGreaterThan(50);

    const empty = scenarioData("emptyZone");
    const { zones } = pendingByZone(empty.groups, empty.pending);
    expect(zones.filter((z) => z.roles.every((r) => r.candidates.length === 0))).toHaveLength(1);

    const role = scenarioData("emptyRole");
    expect(role.pending.filter((p) => p.candidates.length === 0).map((p) => p.role)).toEqual([
      "Supervisor",
    ]);

    for (const p of scenarioData("notEnough").pending)
      expect(p.candidates.length).toBeLessThanOrEqual(pendingOpen(p));
  });
});

describe("zones get exactly what they need", () => {
  it("Pending: exactly a role's open places, and everyone else is unassigned", () => {
    for (const id of ALL) {
      const d = scenarioData(id);
      const { zones, unassigned } = pendingByZone(d.groups, d.pending);
      for (const pg of d.pending) {
        const inZones = zones.flatMap((z) => z.roles.filter((r) => r.role === pg.role));
        for (const r of inZones)
          expect(r.candidates.length).toBeLessThanOrEqual(Math.max(r.quota - r.filled, 0));
        const suggested = inZones.reduce((n, r) => n + r.candidates.length, 0);
        const open = inZones.reduce((n, r) => n + Math.max(r.quota - r.filled, 0), 0);
        // Never more than the open places, or than the people who applied (some only for a
        // shift with no place left).
        expect(suggested, `${id} ${pg.role}`).toBeLessThanOrEqual(
          Math.min(open, pg.candidates.length),
        );
        const rest = unassigned.find((u) => u.role === pg.role)?.candidates.length ?? 0;
        expect(suggested + rest).toBe(pg.candidates.length);
      }
    }
  });
  it("Normal and Event with 1 zone are happy paths: every open place has a suggestion", () => {
    for (const id of ["normal", "oneZone"] as const) {
      const d = scenarioData(id);
      for (const z of pendingByZone(d.groups, d.pending).zones)
        for (const r of z.roles) expect(r.filled + r.candidates.length).toBe(r.quota);
      for (const r of pendingByRole(d.pending, suggestForRoles(d.pending)).roles)
        expect(r.candidates.length).toBe(pendingOpen(r));
      // Every crew member waiting in Joined has a place to go.
      expect(splitIntoZones(d.groups, d.joined, now).joined).toEqual([]);
    }
  });
  it("Joined's normal start has crew waiting for every open place", () => {
    for (const id of ["normalJoined", "oneZone"] as const) {
      const d = scenarioData(id);
      const s = splitIntoZones(d.groups, d.joined, now);
      for (const g of s.groups) for (const r of g.roles) expect(r.filled, id).toBe(r.quota);
      expect(s.joined).toEqual([]);
    }
  });
  it("Joined: fills every role to its exact need, and only the extras have no place", () => {
    const d = scenarioData("enoughCrew");
    const s = splitIntoZones(d.groups, d.joined, now);
    for (const g of s.groups) for (const r of g.roles) expect(r.filled).toBe(r.quota);
    expect(s.joined).toEqual([]);
    const over = scenarioData("overCapacity");
    expect(splitIntoZones(over.groups, over.joined, now).joined).toHaveLength(8);
  });
  it("a full event leaves every applicant unassigned, with 5 zones or 1", () => {
    for (const id of ["allFilled", "oneZoneFilled"] as const) {
      const d = scenarioData(id);
      const { unassigned } = pendingByZone(d.groups, d.pending);
      expect(unassigned.flatMap((u) => u.candidates)).toHaveLength(
        d.pending.flatMap((p) => p.candidates).length,
      );
    }
  });
});

describe("a place someone leaves stays open", () => {
  const d = scenarioData("normal");
  const without = (id: string) =>
    d.pending.map((pg) => ({ ...pg, candidates: pg.candidates.filter((c) => c.id !== id) }));

  it("Pending by zone: nobody moves up, and everyone else keeps their zone", () => {
    const plan = suggestForZones(d.groups, d.pending);
    const before = pendingByZone(d.groups, d.pending, plan);
    expect(before).toEqual(pendingByZone(d.groups, d.pending));
    const cell = before.zones[0]!.roles.find((r) => r.candidates.length > 1)!;
    const gone = cell.candidates[0]!.id;
    const after = pendingByZone(d.groups, without(gone), plan);
    const ids = (p: typeof before) =>
      p.zones.map((z) => z.roles.map((r) => r.candidates.map((c) => c.id)));
    expect(ids(after)).toEqual(ids(before).map((z) => z.map((r) => r.filter((id) => id !== gone))));
    expect(after.unassigned).toEqual(before.unassigned);
  });

  it("Pending by role: the same", () => {
    const plan = suggestForRoles(d.pending);
    const before = pendingByRole(d.pending, plan);
    for (const r of before.roles) {
      const pg = d.pending.find((x) => x.role === r.role)!;
      expect(r.candidates.length).toBe(Math.min(pendingOpen(pg), pg.candidates.length));
    }
    const first = before.roles.find((r) => r.candidates.length > 1)!;
    const after = pendingByRole(without(first.candidates[0]!.id), plan);
    expect(after.roles.find((r) => r.role === first.role)!.candidates).toEqual(
      first.candidates.slice(1),
    );
  });

  it("Pending by zone: a place taken by hand drops the weakest suggestion, not the zone's need", () => {
    const plan = suggestForZones(d.groups, d.pending);
    const z = pendingByZone(d.groups, d.pending, plan).zones[0]!;
    const cell = z.roles.find((r) => r.candidates.length > 1)!;
    const groups = d.groups.map((g) =>
      g.id !== z.group.id
        ? g
        : {
            ...g,
            roles: g.roles.map((r) => (r.role === cell.role ? { ...r, filled: r.filled + 1 } : r)),
          },
    );
    const now = pendingByZone(groups, d.pending, plan).zones[0]!.roles.find(
      (r) => r.role === cell.role,
    )!;
    expect(now.candidates.length).toBe(
      Math.min(cell.candidates.length, cell.quota - cell.filled - 1),
    );
  });

  it("Joined: everyone planned is in their zone, the rest have no place", () => {
    const x = scenarioData("overCapacity");
    const plan = suggestForJoined(x.groups, x.joined);
    const { placed, left } = joinedByZone(x.groups, x.joined, plan);
    expect(placed).toHaveLength(plan.size);
    expect(left).toHaveLength(8);
    const gone = placed[0]!.entry.candidate.id;
    const again = joinedByZone(
      x.groups,
      x.joined.filter((j) => j.candidate.id !== gone),
      plan,
    );
    expect([again.placed.length, again.left.length]).toEqual([plan.size - 1, 8]);
  });
});

describe("low scores", () => {
  it("most roles have someone under 40, and nobody under 40 is Ready", () => {
    const withLow = MOCK_PENDING.filter((p) => p.candidates.some(isLowScore));
    expect(withLow.length).toBeGreaterThanOrEqual(6);
    const low = [
      ...MOCK_PENDING.flatMap((p) => p.candidates),
      ...MOCK_JOINED.map((j) => j.candidate),
    ].filter(isLowScore);
    expect(low.every((c) => c.tier === "review")).toBe(true);
    expect(MOCK_JOINED.some((j) => isLowScore(j.candidate))).toBe(true);
  });
});

describe("reshuffle", () => {
  it("gives people other zones, and keeps who is suggested and every zone's number", () => {
    const d = scenarioData("normal");
    const roleOf = (id: string) => {
      const c = d.pending.flatMap((p) => p.candidates).find((x) => x.id === id);
      return c && `${d.pending.find((p) => p.candidates.includes(c))!.role}·${c.shift}`;
    };
    const plan = suggestForZones(d.groups, d.pending);
    const next = shuffleZones(plan, roleOf, 1);
    expect(samePlan(plan, next)).toBe(false);
    expect([...next.keys()]).toEqual([...plan.keys()]);
    const counts = (p: typeof plan) =>
      pendingByZone(d.groups, d.pending, p).zones.map((z) =>
        z.roles.map((r) => r.candidates.length),
      );
    expect(counts(next)).toEqual(counts(plan));
  });
  it("changes nothing with a single zone", () => {
    const d = scenarioData("oneZone");
    const plan = suggestForZones(d.groups, d.pending);
    expect(
      samePlan(
        plan,
        shuffleZones(
          plan,
          (id) => {
            const pg = d.pending.find((p) => p.candidates.some((c) => c.id === id));
            return pg && `${pg.role}·${pg.candidates.find((c) => c.id === id)!.shift}`;
          },
          1,
        ),
      ),
    ).toBe(true);
  });
});

describe("over capacity", () => {
  it("counts the extra people per role and names the ones the AI can't place", () => {
    const d = scenarioData("overCapacity");
    const o = overCapacity(d.groups, d.joined, d.placed);
    expect(o.roles).toEqual([
      { role: "Security", over: 6 },
      { role: "Usher", over: 2 },
    ]);
    const left = splitIntoZones(d.groups, d.joined, now).joined.map((j) => j.candidate.id);
    expect([...o.ids].sort()).toEqual(left.sort());
  });
  it("placing people doesn't hide the problem; keeping them without a zone settles it", () => {
    const d = scenarioData("overCapacity");
    const s = splitIntoZones(d.groups, d.joined, now);
    expect(overCapacity(s.groups, s.joined, s.placed).total).toBe(8);
    const kept = s.joined.map((j) => ({ ...j, keptWithoutZone: true }));
    expect(overCapacity(s.groups, kept, s.placed).total).toBe(0);
    expect(splitIntoZones(d.groups, kept, now).placed).toEqual([]);
  });
  it("still names the extras when they were pushed into a full zone", () => {
    const d = scenarioData("overCapacity");
    const z = d.groups.find((g) => g.roles.some((r) => r.role === "Security"))!;
    const groups = d.groups.map((g) =>
      g !== z
        ? g
        : {
            ...g,
            roles: g.roles.map((r) =>
              r.role === "Security" ? { ...r, filled: r.filled + 14 } : r,
            ),
          },
    );
    const isSec = (j: { role: string }) => j.role === "Security";
    const placed = d.joined
      .filter(isSec)
      .map((j) => ({ candidate: j.candidate, role: j.role, date: j.date, zone: z.zone }));
    const o = overCapacity(
      groups,
      d.joined.filter((j) => !isSec(j)),
      placed,
    );
    expect(o.roles[0]).toEqual({ role: "Security", over: 6 });
    expect(o.ids.size).toBe(8);
  });
});

describe("Split into zones", () => {
  const groups: ZoneGroup[] = [
    {
      id: "zA",
      zone: "Zone A",
      area: "Gate",
      shift: "Day",
      roles: [{ id: "zA:Usher", role: "Usher", quota: 2, filled: 0 }],
    },
    {
      id: "zB",
      zone: "Zone B",
      area: "Dock",
      shift: "Day",
      roles: [{ id: "zB:Usher", role: "Usher", quota: 1, filled: 0 }],
    },
  ];
  const cand = (id: string, score: number) => ({
    id,
    staffId: `#${id}`,
    nationality: "SA",
    name: id,
    tier: "ready" as const,
    score,
    reason: "",
    scoredMinutesAgo: 1,
  });
  const joined = [
    { candidate: cand("a", 90), role: "Usher" as const, date: now },
    { candidate: cand("b", 85), role: "Usher" as const, date: now },
    { candidate: cand("c", 80), role: "Usher" as const, date: now },
  ];

  it("fills the zone with the most open places first, best score first, leftovers stay in Joined", () => {
    const r = splitIntoZones(groups, joined, now);
    expect(roleOf(r.groups, "zA", "Usher").filled).toBe(2); // most open (2) got the first two picks
    expect(roleOf(r.groups, "zB", "Usher").filled).toBe(1); // then the single open slot in Zone B
    expect(r.placed.map((p) => p.candidate.id)).toEqual(["a", "b", "c"]);
    expect(r.joined).toEqual([]);
  });

  it("never touches anyone already zone-placed on a re-run — additive only", () => {
    const first = splitIntoZones(groups, joined.slice(0, 1), now); // only "a" joins, fills one of Zone A's two slots
    expect(roleOf(first.groups, "zA", "Usher").filled).toBe(1);
    const second = splitIntoZones(first.groups, [joined[1]!], now); // "b" joins later, re-run
    expect(roleOf(second.groups, "zA", "Usher").filled).toBe(2); // only the new arrival moved the count
    expect(second.placed.map((p) => p.candidate.id)).toEqual(["b"]);
  });

  it("leaves people in Joined-no-zone when every zone is already full for that role", () => {
    const full = groups.map((g) => ({
      ...g,
      roles: g.roles.map((r) => ({ ...r, filled: r.quota })),
    }));
    const r = splitIntoZones(full, joined, now);
    expect(r.placed).toEqual([]);
    expect(r.joined).toHaveLength(3);
  });

  it("a role filter only touches that role's Joined pool", () => {
    const other = { candidate: cand("d", 99), role: "Cleaner" as const, date: now };
    const r = splitIntoZones(groups, [...joined, other], now, "Usher");
    expect(r.joined).toEqual([other]);
  });
});

describe("zone-open-for-role — whether Also assign zones now can do anything", () => {
  it("is 0 when no zone has room for that role", () => {
    const full: ZoneGroup[] = [
      {
        id: "zA",
        zone: "Zone A",
        area: "Gate",
        shift: "Day",
        roles: [{ id: "zA:Usher", role: "Usher", quota: 1, filled: 1 }],
      },
    ];
    expect(zoneOpenForRole(full, "Usher")).toBe(0);
  });
  it("sums open slots for that role across every zone", () => {
    const gs: ZoneGroup[] = [
      {
        id: "zA",
        zone: "Zone A",
        area: "Gate",
        shift: "Day",
        roles: [{ id: "zA:Usher", role: "Usher", quota: 3, filled: 1 }],
      },
      {
        id: "zB",
        zone: "Zone B",
        area: "Dock",
        shift: "Day",
        roles: [{ id: "zB:Usher", role: "Usher", quota: 2, filled: 2 }],
      },
    ];
    expect(zoneOpenForRole(gs, "Usher")).toBe(2);
    expect(openSlots(gs[1]!.roles[0]!)).toBe(0);
  });
});

describe("remove (zone-placed only)", () => {
  it("removing reopens that role's slot in its zone, and stores the reason", () => {
    const groups: ZoneGroup[] = [
      {
        id: "zA",
        zone: "Zone A",
        area: "Gate",
        shift: "Day",
        roles: [{ id: "zA:Usher", role: "Usher", quota: 1, filled: 1 }],
      },
    ];
    const placed = [
      {
        candidate: {
          id: "a",
          staffId: "#a",
          nationality: "SA",
          name: "A",
          tier: "ready" as const,
          score: 90,
          reason: "",
          scoredMinutesAgo: 1,
        },
        zone: "Zone A",
        role: "Usher",
        shift: "Day",
        date: now,
      },
    ];
    const res = removePlaced(placed, [], groups, "a", "No-show on day 1", now);
    expect(res.placed).toEqual([]);
    expect(res.removed[0]!.reason).toBe("No-show on day 1");
    expect(res.groups[0]!.roles[0]!.filled).toBe(0);
  });
});

describe("pendingOpen", () => {
  it("never goes negative", () => {
    expect(pendingOpen({ role: "Usher", quota: 2, filled: 5, candidates: [] })).toBe(0);
    expect(pendingOpen({ role: "Usher", quota: 5, filled: 2, candidates: [] })).toBe(3);
  });
});

describe("expanded mock data", () => {
  it("has 120+ applicants across the event, merged by role", () => {
    expect(MOCK_PENDING.reduce((n, pg) => n + pg.candidates.length, 0)).toBeGreaterThanOrEqual(120);
  });
  it("has 5 zones at a real event's size, each with one supervisor first", () => {
    expect(MOCK_GROUPS).toHaveLength(5);
    for (const g of MOCK_GROUPS) {
      const [first, ...rest] = g.roles;
      expect(first).toMatchObject({ role: "Supervisor", quota: 1 });
      // Two roles per zone; Zone 1 has its Ushers in two shifts.
      expect(new Set(rest.map((r) => r.role)).size).toBe(2);
      for (const r of rest) {
        expect(r.role).not.toBe("Supervisor");
        expect(r.quota).toBeGreaterThanOrEqual(80);
        expect(r.quota).toBeLessThanOrEqual(150);
      }
    }
    const applied = MOCK_PENDING.reduce((n, pg) => n + pg.candidates.length, 0);
    expect(applied).toBeGreaterThanOrEqual(1000);
    expect(applied).toBeLessThanOrEqual(1800);
    expect(ONE_ZONE_GROUPS[0]!.roles[0]).toMatchObject({ role: "Supervisor", quota: 1 });
  });
  it("Normal and Event with 1 zone: every role and shift has more than 50 open places, and enough applicants for them", () => {
    for (const id of ["normal", "oneZone"] as const) {
      const d = scenarioData(id);
      const applied = (role: string, shift: string | undefined) =>
        d.pending.find((pg) => pg.role === role)!.candidates.filter((c) => c.shift === shift)
          .length;
      // By zone: each zone place.
      for (const g of d.groups)
        for (const r of g.roles.filter((x) => x.role !== "Supervisor")) {
          expect(openSlots(r), `${id} ${g.zone} ${r.role}`).toBeGreaterThan(50);
          expect(applied(r.role, slotShift(r, g))).toBeGreaterThanOrEqual(openSlots(r));
        }
      // By role (only the 5-zone event has it): each role and shift across the event, after the
      // crew who joined without a zone.
      if (id === "normal")
        for (const x of roleShiftPlaces(d.groups, d.joined).filter((x) => x.role !== "Supervisor"))
          expect(x.quota - x.filled, `${id} ${x.key}`).toBeGreaterThan(50);
      // The AI fills every open place by zone, with a full batch of 50 or more each.
      const plan = pendingByZone(d.groups, d.pending, suggestForZones(d.groups, d.pending));
      for (const z of plan.zones)
        for (const r of z.roles.filter((x) => x.role !== "Supervisor"))
          expect(r.candidates.length).toBe(r.quota - r.filled);
    }
  });
  it("Normal: Traffic · Morning needs 120, so the AI suggests 50, 50, then 20", () => {
    const d = scenarioData("normal");
    const z2 = d.groups.find((g) => g.id === "z2-logistics")!;
    const traffic = z2.roles.find((r) => r.role === "Traffic")!;
    expect(openSlots(traffic)).toBe(120);
    const plan = pendingByZone(d.groups, d.pending, suggestForZones(d.groups, d.pending));
    const row = plan.zones
      .find((z) => z.group.id === z2.id)!
      .roles.find((r) => r.role === "Traffic")!;
    expect(row.candidates).toHaveLength(120);
    // By role, the 55 Traffic crew who joined without a zone count as filled: 65 open, 50 + 15.
    const role = roleShiftPlaces(d.groups, d.joined).find((x) => x.key === "Traffic·Morning")!;
    expect(role.quota - role.filled).toBe(65);
  });
  it("every proposal and flow: 60+ open places and a full batch of 50 for each role and shift", () => {
    // The scenarios made to show a shortage or a full event are left out on purpose.
    for (const id of ["normal", "normalJoined", "oneZone", "empty"] as const) {
      const d = scenarioData(id);
      const first = (n: number) => Math.min(n, BATCH);
      // P1 by zone and P2 (by zone).
      const byZone = pendingByZone(d.groups, d.pending, suggestForZones(d.groups, d.pending));
      for (const z of byZone.zones)
        for (const r of z.roles.filter((x) => x.role !== "Supervisor")) {
          const at = `${id} ${z.group.zone} ${r.role}`;
          expect(r.quota - r.filled, at).toBeGreaterThanOrEqual(60);
          expect(first(r.candidates.length), at).toBe(BATCH);
        }
      // P1 by role (the crew who joined without a zone count as filled there).
      // (Not for normalJoined: its crew already cover every place, so Pending has nothing open.)
      if (id === "normal" || id === "empty")
        for (const x of pendingByRoleShift(d.pending, d.groups, d.joined).roles.filter(
          (x) => x.role !== "Supervisor",
        )) {
          expect(x.quota - x.filled, `${id} ${x.key}`).toBeGreaterThanOrEqual(60);
          expect(first(x.candidates.length), `${id} ${x.key}`).toBe(BATCH);
        }
      // Joined: Split into zones, for each zone role with places left.
      if (id === "empty") continue;
      const waiting = d.joined.filter((j) => !j.keptWithoutZone);
      const split = joinedByZone(d.groups, waiting, suggestForJoined(d.groups, waiting));
      for (const g of d.groups)
        for (const r of g.roles.filter((x) => x.role !== "Supervisor")) {
          expect(openSlots(r), `${id} joined ${g.zone} ${r.role}`).toBeGreaterThanOrEqual(60);
          const n = split.placed.filter(
            (p) =>
              p.groupId === g.id &&
              p.entry.role === r.role &&
              (p.entry.shift ?? p.entry.candidate.shift) === slotShift(r, g),
          ).length;
          expect(first(n), `${id} joined ${g.zone} ${r.role}`).toBe(BATCH);
        }
    }
  });
});
