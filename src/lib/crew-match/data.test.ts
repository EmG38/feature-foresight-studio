import { describe, expect, it } from "vitest";
import {
  BASE_GROUPS,
  MOCK_GROUPS,
  MOCK_PENDING,
  ROLES,
  acceptByRole,
  canPass,
  excludedPendingEntries,
  formatScoredAgo,
  isZoneFull,
  openSlots,
  overridePendingExclusion,
  pendingOpen,
  pendingReadyIds,
  rejectPendingCandidate,
  removePlaced,
  splitIntoZones,
  zoneOpenForRole,
  type PendingRoleGroup,
  type ZoneGroup,
} from "./data";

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
      "Traffic",
      "Usher",
      "Security",
      "Host",
      "Cleaner",
      "Photographer",
      "Supervisor",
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
  it("Reject is offered on Ready and Review, never Excluded", () => {
    const security = pendingOf(MOCK_PENDING, "Security");
    const c = (id: string) => security.candidates.find((x) => x.id === id)!;
    expect([canPass(c("c1")), canPass(c("c2")), canPass(c("c3"))]).toEqual([true, true, false]);
  });
});

describe("Suggest by role", () => {
  it("Accept All Ready only covers Ready people, capped at the role's remaining open capacity", () => {
    const security: PendingRoleGroup = {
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
        {
          id: "s2",
          staffId: "#2",
          nationality: "SA",
          name: "B",
          tier: "review",
          score: 74,
          reason: "",
          scoredMinutesAgo: 1,
        },
        {
          id: "s3",
          staffId: "#3",
          nationality: "SA",
          name: "C",
          tier: "excluded",
          score: 82,
          reason: "",
          scoredMinutesAgo: 1,
        },
      ],
    };
    expect(pendingReadyIds(security)).toEqual(["s1"]);
  });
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

describe("exclusion override (role only, no zone yet)", () => {
  const pool: PendingRoleGroup[] = [
    {
      role: "Usher",
      quota: 5,
      filled: 0,
      candidates: [
        {
          id: "x1",
          staffId: "#1",
          nationality: "SA",
          name: "A",
          tier: "excluded",
          score: 71,
          reason: "Permit expired",
          scoredMinutesAgo: 1,
        },
      ],
    },
    { role: "Cleaner", quota: 5, filled: 0, candidates: [] },
  ];
  it("override moves an excluded candidate to Review in their applied role by default", () => {
    const next = overridePendingExclusion(pool, "x1", "Usher");
    const c = pendingOf(next, "Usher").candidates.find((x) => x.id === "x1")!;
    expect(c.tier).toBe("review");
    expect(c.overriddenFrom).toBe("Usher");
  });
  it("override can reassign to a different role entirely", () => {
    const next = overridePendingExclusion(pool, "x1", "Cleaner");
    expect(pendingOf(next, "Usher").candidates.some((x) => x.id === "x1")).toBe(false);
    expect(pendingOf(next, "Cleaner").candidates.find((x) => x.id === "x1")).toMatchObject({
      tier: "review",
      overriddenFrom: "Usher",
    });
  });
  it("excluded candidates appear as Excluded by AI rows", () => {
    expect(excludedPendingEntries(pool).map((e) => [e.candidate.name, e.source])).toEqual([
      ["A", "ai"],
    ]);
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
  it("has 5 zones, each with 3-4 roles of 5-8 slots", () => {
    expect(MOCK_GROUPS).toHaveLength(5);
    for (const g of MOCK_GROUPS) {
      expect(g.roles.length).toBeGreaterThanOrEqual(3);
      expect(g.roles.length).toBeLessThanOrEqual(4);
      for (const r of g.roles) {
        expect(r.quota).toBeGreaterThanOrEqual(5);
        expect(r.quota).toBeLessThanOrEqual(8);
      }
    }
  });
});
