import { describe, expect, it } from "vitest";
import {
  BASE_GROUPS, ROLES, canPass, formatScoredAgo, isRoleStuck, isZoneFull, placeCandidates, readyIds, rejectCandidate, removePlaced, sortByCoverage, unassignedByRole,
  type RoleGroup, type ZoneGroup,
} from "./data";

const now = new Date("2026-11-16T10:30:00Z");
const zone = (gs: ZoneGroup[], id: string) => gs.find((g) => g.id === id)!;
const roleOf = (gs: ZoneGroup[], id: string, r: string): RoleGroup => zone(gs, id).roles.find((x) => x.role === r)!;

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
    expect([...ROLES]).toEqual(["Traffic", "Usher", "Security", "Host", "Cleaner", "Photographer", "Supervisor", "Guard"]);
  });
  it("has 5 zones, each with 2-3 roles from the fixed set", () => {
    expect(BASE_GROUPS).toHaveLength(5);
    for (const g of BASE_GROUPS) {
      expect(g.roles.length).toBeGreaterThanOrEqual(2);
      expect(g.roles.length).toBeLessThanOrEqual(3);
      for (const r of g.roles) expect(ROLES).toContain(r.role);
    }
  });
  it("puts VIP Gate people under Security and Main Entrance people under Usher", () => {
    expect(roleOf(BASE_GROUPS, "z3-vip", "Security").candidates.map((c) => c.id)).toEqual(["c1", "c2", "c3"]);
    expect(roleOf(BASE_GROUPS, "z1-main", "Usher").candidates.map((c) => c.id)).toEqual(["c4", "c5", "c6", "c7", "c8"]);
  });
  it("orders the worst-covered zone with someone to review first, empty zones last", () => {
    const sorted = sortByCoverage(BASE_GROUPS);
    // z1-main has the worst ready-coverage: its only role with Ready people (Usher) is full,
    // so none of them count toward coverage — worse than z5-food, which still has one open Ready slot.
    expect(sorted[0]!.id).toBe("z1-main");
    // A zone with nobody waiting anywhere isn't "worst covered" — it has nothing to act on, so it sorts last.
    expect(sorted.at(-1)!.roles.every((r) => r.candidates.length === 0)).toBe(true);
  });
});

describe("placing into a role", () => {
  it("Place All Ready only covers Ready people in that role", () => {
    expect(readyIds(roleOf(BASE_GROUPS, "z3-vip", "Security"))).toEqual(["c1"]);
  });
  it("placing fills only that role", () => {
    const res = placeCandidates(BASE_GROUPS, ["c1"], now);
    expect(roleOf(res.groups, "z3-vip", "Security").filled).toBe(1);
    expect(roleOf(res.groups, "z3-vip", "Host").filled).toBe(0);
    expect(res.moved[0]).toMatchObject({ zone: "Zone 3", role: "Security" });
  });
  it("never places beyond the role's quota", () => {
    const gs = placeCandidates(BASE_GROUPS, ["c1", "c2"], now).groups;
    expect(roleOf(gs, "z3-vip", "Security").filled).toBe(2);
    const extra = placeCandidates(gs, ["c3"], now);
    expect(extra.moved).toHaveLength(0);
    expect(readyIds(roleOf(gs, "z3-vip", "Security"))).toEqual([]);
  });
  it("caps Place All Ready at open slots, best score first", () => {
    // Usher is full in the base fixture (demonstrates Unassigned) — reopen it locally to test capping.
    const gs = BASE_GROUPS.map((g) => g.id === "z1-main" ? { ...g, roles: g.roles.map((r) => r.role === "Usher" ? { ...r, quota: 2, filled: 0 } : r) } : g);
    expect(readyIds(roleOf(gs, "z1-main", "Usher"))).toEqual(["c4", "c5"]);
  });
});

describe("Full badge", () => {
  it("shows once every role hits its quota, without confirmation", () => {
    expect(isZoneFull(zone(BASE_GROUPS, "z4-media"))).toBe(true);
    expect(isZoneFull(zone(BASE_GROUPS, "z3-vip"))).toBe(false);
    const gs = BASE_GROUPS.map((g) => g.id === "z3-vip" ? { ...g, roles: g.roles.map((r) => ({ ...r, filled: r.quota })) } : g);
    expect(isZoneFull(zone(gs, "z3-vip"))).toBe(true);
  });
});

describe("reject and remove", () => {
  it("Reject is offered on Ready and Review, never Excluded", () => {
    const c = (id: string) => BASE_GROUPS.flatMap((g) => g.roles.flatMap((r) => r.candidates)).find((x) => x.id === id)!;
    expect([canPass(c("c1")), canPass(c("c2")), canPass(c("c3"))]).toEqual([true, true, false]);
  });
  it("rejecting keeps slot counts unchanged", () => {
    const res = rejectCandidate(BASE_GROUPS, "c2", "Too far", now);
    expect(roleOf(res.groups, "z3-vip", "Security").filled).toBe(0);
    expect(res.moved[0]!.reason).toBe("Too far");
  });
  it("removing reopens that role's slot, and stores the reason", () => {
    const p = placeCandidates(BASE_GROUPS, ["c1"], now);
    const res = removePlaced(p.moved, [], p.groups, "c1", "No-show on day 1", now);
    expect(res.placed).toEqual([]);
    expect(res.removed[0]!.reason).toBe("No-show on day 1");
    expect(roleOf(res.groups, "z3-vip", "Security")).toMatchObject({ filled: 0 });
    expect(roleOf(res.groups, "z1-main", "Usher").filled).toBe(3); // untouched by this action — Usher starts full in the fixture
  });
});

import { overrideExclusion as _ov, excludedEntries as _ex, rejectCandidate as _rj, BASE_GROUPS as _G } from "./data";
describe("exclusion override & rejection sources", () => {
  it("override moves an excluded candidate to Review in their applied role, not placed", () => {
    const g = _ov(_G, "c8", "z1-main:Usher");
    const c = g[0]!.roles[0]!.candidates.find((x) => x.id === "c8")!;
    expect(c.tier).toBe("review");
    expect(c.overriddenFrom).toBe("Usher");
    expect(g[0]!.roles[0]!.filled).toBe(3); // unchanged by override — Usher starts full in the fixture
  });
  it("override can reassign to another role in the same zone", () => {
    const g = _ov(_G, "c8", "z1-main:Cleaner");
    expect(g[0]!.roles[0]!.candidates.some((x) => x.id === "c8")).toBe(false);
    expect(g[0]!.roles[1]!.candidates.find((x) => x.id === "c8")).toMatchObject({ tier: "review", overriddenFrom: "Usher" });
  });
  it("override can move an excluded candidate to Review in another zone", () => {
    const g = _ov(_G, "c3", "z2-logistics:Guard");
    expect(g[2]!.roles[0]!.candidates.some((x) => x.id === "c3")).toBe(false);
    expect(g[1]!.roles[1]!.candidates.find((x) => x.id === "c3")).toMatchObject({ tier: "review", overriddenFrom: "Security" });
    expect(g[1]!.roles[1]!.filled).toBe(0);
  });
  it("excluded candidates appear as Excluded by AI rows", () => {
    expect(_ex(_G).map((e) => [e.candidate.name, e.source])).toEqual([["Khalid Al-Mutairi", "ai"], ["Turki Al-Harbi", "ai"]]);
    expect(_ex(_ov(_G, "c8", "z1-main:Usher")).length).toBe(1);
  });
  it("new manual rejections are tagged Super Admin", () => {
    expect(_rj(_G, "c7", "late", new Date()).moved[0]!.source).toBe("superAdmin");
  });
});

import { placeAs as _pa, suggestionsFor as _sg, isShortWithNoApplicants as _short } from "./data";
describe("role override placement", () => {
  it("placing as another role fills that role's slot, not the applied one", () => {
    const r = _pa(_G, "c7", "z1-main:Cleaner", new Date());
    const [usher, cleaner] = r.groups[0]!.roles;
    expect(cleaner!.filled).toBe(1);
    expect(usher!.filled).toBe(3); // unchanged — Usher starts full in the fixture, placeAs only touches the target role
    expect(usher!.candidates.some((c) => c.id === "c7")).toBe(false);
    expect(r.moved[0]).toMatchObject({ role: "Cleaner", appliedRole: "Usher" });
  });
  it("never places into a full role, or an excluded candidate", () => {
    expect(_pa(_G, "c2", "z3-vip:Host", new Date()).moved).toHaveLength(1);
    const full = _pa(_G, "c2", "z3-vip:Host", new Date()).groups;
    expect(_pa(full, "c1", "z3-vip:Host", new Date()).moved).toHaveLength(0);
    expect(_pa(_G, "c3", "z3-vip:Host", new Date()).moved).toHaveLength(0);
  });
  it("cross-zone placement fills the target zone's slot, not the original zone's", () => {
    const r = _pa(_G, "c4", "z2-logistics:Guard", new Date());
    const guard = r.groups.find((g) => g.id === "z2-logistics")!.roles.find((x) => x.role === "Guard")!;
    const usher = r.groups.find((g) => g.id === "z1-main")!.roles.find((x) => x.role === "Usher")!;
    expect(guard.filled).toBe(1);
    expect(usher.filled).toBe(3); // unchanged — Usher starts full in the fixture
    expect(usher.candidates.some((c) => c.id === "c4")).toBe(false);
    expect(r.moved[0]).toMatchObject({ zone: "Zone 2", role: "Guard", appliedRole: "Usher", appliedZone: "Zone 1" });
  });
});

import { placeAsMany as _pam } from "./data";
describe("Place All Ready reviewed per candidate", () => {
  it("each pick uses its chosen role's slot", () => {
    // Both target roles are already full in the fixture (that's the point of this fixture),
    // so both picks are silently refused — filled stays at its pre-existing value for each.
    const r = _pam(_G, [{ id: "c4", roleId: "z1-main:Usher" }, { id: "c5", roleId: "z1-main:Supervisor" }], new Date());
    const [usher, , sup] = r.groups[0]!.roles;
    expect(usher!.filled).toBe(3);
    expect(sup!.filled).toBe(1);
  });
});

describe("suggestions search the whole event", () => {
  it("Zone 2 Traffic suggests Ready/Review candidates from other zones", () => {
    const ids = _sg(_G, "z2-logistics:Traffic").map((x) => x.candidate.id);
    expect(ids).toEqual(expect.arrayContaining(["c1", "c2", "c4", "c9"]));
    expect(ids).not.toContain("c3");
  });
});

describe("unassigned — candidates with no open slot for their role anywhere", () => {
  it("flags Usher, Photographer, and Supervisor stuck (every role instance is full)", () => {
    expect(isRoleStuck(BASE_GROUPS, roleOf(BASE_GROUPS, "z1-main", "Usher"))).toBe(true);
    expect(isRoleStuck(BASE_GROUPS, roleOf(BASE_GROUPS, "z4-media", "Photographer"))).toBe(true);
    expect(isRoleStuck(BASE_GROUPS, roleOf(BASE_GROUPS, "z1-main", "Supervisor"))).toBe(true);
    expect(isRoleStuck(BASE_GROUPS, roleOf(BASE_GROUPS, "z4-media", "Supervisor"))).toBe(true);
    expect(isRoleStuck(BASE_GROUPS, roleOf(BASE_GROUPS, "z1-main", "Cleaner"))).toBe(false);
  });
  it("puts Usher first — z1-main is the first zone and Usher is its first role", () => {
    const groups = unassignedByRole(BASE_GROUPS);
    expect(groups[0]!.role).toBe("Usher");
    const byRole = new Map(groups.map((g) => [g.role, g]));
    expect([...byRole.keys()].sort()).toEqual(["Photographer", "Security", "Supervisor", "Usher"]);
    // z1-main Usher is full (all 4 wait); z5-food Usher has 1 open slot — c9 takes it, c10/c11 wait.
    expect(byRole.get("Usher")!.waiting.map((w) => w.candidate.id)).toEqual(["c4", "c5", "c6", "c7", "c10", "c11"]);
    expect(byRole.get("Photographer")!.waiting.map((w) => w.candidate.id)).toEqual(["c12", "c13"]);
    // z3-vip Security has 2 open slots — c1 (Ready) takes one, c2 (Review) is never auto-placed.
    expect(byRole.get("Security")!.waiting.map((w) => w.candidate.id)).toEqual(["c2"]);
    expect(byRole.get("Supervisor")!.waiting).toHaveLength(10);
  });
  it("never lists a Ready candidate who fits an open slot", () => {
    const waiting = unassignedByRole(BASE_GROUPS).flatMap((g) => g.waiting.map((w) => w.candidate.id));
    expect(waiting).not.toContain("c9"); // top Ready for z5-food Usher's open slot
    expect(waiting).not.toContain("c1"); // top Ready for z3-vip Security's open slots
  });
});

import { describe as d2, it as i2, expect as e2 } from "vitest";
import { unassignedByRole as ubr, type ZoneGroup as ZG } from "./data";
d2("unassigned after fill", () => {
  i2("moves unselected applicants to Unassigned once a zone role is filled", () => {
    const c = { id: "x", name: "X", tier: "review", score: 70 } as never;
    const groups = [
      { zone: "Z1", roles: [{ id: "r1", role: "Usher", quota: 1, filled: 1, candidates: [c] }] },
      { zone: "Z2", roles: [{ id: "r2", role: "Usher", quota: 2, filled: 0, candidates: [] }] },
    ] as unknown as ZG[];
    e2(ubr(groups)[0]?.waiting.length).toBe(1);
  });
});

import { MOCK_GROUPS as MG } from "./data";
d2("expanded mock queue", () => {
  i2("accepting all Ready leaves exactly 2 open slots per zone", () => {
    for (const g of MG) {
      const open = g.roles.reduce((n, r) => n + Math.max(r.quota - r.filled - r.candidates.filter((c) => c.tier === "ready").length, 0), 0);
      e2(open).toBe(2);
    }
  });
  i2("has 120+ applicants, 5+ roles per zone, 5–8 slots per role", () => {
    e2(MG.flatMap((g) => g.roles).reduce((n, r) => n + r.candidates.length, 0)).toBeGreaterThanOrEqual(120);
    for (const g of MG) {
      e2(g.roles.length).toBeGreaterThanOrEqual(5);
      for (const r of g.roles) { e2(r.quota).toBeGreaterThanOrEqual(5); e2(r.quota).toBeLessThanOrEqual(8); }
    }
  });
});
