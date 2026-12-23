import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { CrewMatchProvider } from "./store";
import { useCrewMatch } from "./context";
import { MOCK_GROUPS, MOCK_PENDING, ONE_ZONE_GROUPS, pendingByZone } from "./data";

afterEach(cleanup);
const setup = () => renderHook(() => useCrewMatch(), { wrapper: CrewMatchProvider });

describe("Approve Request (manual accept)", () => {
  it("approves with the current role", () => {
    const { result } = setup();
    act(() => result.current.approve(["c1"]));
    const j = result.current.joined.find((x) => x.candidate.id === "c1");
    expect(j?.role).toBe("Security");
  });

  it("changes role and shift before approving, counted against the new role", () => {
    const { result } = setup();
    const usherFilled = result.current.pending.find((p) => p.role === "Usher")!.filled;
    act(() => result.current.approve(["c1"], { role: "Usher", shift: "Evening" }));
    const j = result.current.joined.find((x) => x.candidate.id === "c1");
    expect(j).toMatchObject({ role: "Usher", shift: "Evening" });
    expect(result.current.pending.find((p) => p.role === "Usher")!.filled).toBe(usherFilled + 1);
  });

  it("places straight into the chosen zone when one is given", () => {
    const { result } = setup();
    const g = result.current.groups.find((x) => x.roles.some((r) => r.role === "Security"))!;
    act(() => result.current.approve(["c1"], { groupId: g.id }));
    expect(result.current.placed.find((m) => m.candidate.id === "c1")?.zone).toBe(g.zone);
  });
});

describe("Joined bulk actions", () => {
  it("assigns, moves and unassigns zones, keeping filled counts right", () => {
    const { result } = setup();
    act(() => result.current.approve(["c1"]));
    const [a, b] = result.current.groups.filter((x) => x.roles.some((r) => r.role === "Security"));
    const filled = (zone: string) =>
      result.current.groups.find((x) => x.zone === zone)!.roles.find((r) => r.role === "Security")!
        .filled;
    const a0 = filled(a!.zone),
      b0 = filled(b!.zone);
    act(() => result.current.assignZone(["c1"], a!.id));
    expect(filled(a!.zone)).toBe(a0 + 1);
    act(() => result.current.assignZone(["c1"], b!.id));
    expect([filled(a!.zone), filled(b!.zone)]).toEqual([a0, b0 + 1]);
    act(() => result.current.unassignZone(["c1"]));
    expect(filled(b!.zone)).toBe(b0);
    expect(result.current.joined.some((j) => j.candidate.id === "c1")).toBe(true);
  });

  it("bulk reject moves several Pending people to Rejected with one reason", () => {
    const { result } = setup();
    act(() => result.current.rejectMany(["c1", "c2"], "No show last event"));
    const r = result.current.rejected.filter((m) => ["c1", "c2"].includes(m.candidate.id));
    expect(r.map((m) => m.reason)).toEqual(["No show last event", "No show last event"]);
  });
});

describe("Pending by zone preview", () => {
  it("lists every Pending applicant once: in a zone that needs their role, or unassigned", () => {
    const { zones, unassigned } = pendingByZone(MOCK_GROUPS, MOCK_PENDING);
    for (const pg of MOCK_PENDING) {
      const seen = [...zones.flatMap((z) => z.roles), ...unassigned]
        .filter((r) => r.role === pg.role)
        .flatMap((r) => r.candidates.map((c) => c.id));
      expect(seen.sort()).toEqual(pg.candidates.map((c) => c.id).sort());
    }
  });
});

describe("Proposal 2 one-zone event", () => {
  it("has one zone holding every role, with the same needs as the 5-zone event, and one supervisor", () => {
    expect(ONE_ZONE_GROUPS).toHaveLength(1);
    for (const pg of MOCK_PENDING) {
      // One place per role and shift; together they hold the role's whole need.
      const quota = ONE_ZONE_GROUPS[0]!.roles
        .filter((x) => x.role === pg.role)
        .reduce((n, x) => n + x.quota, 0);
      expect(quota).toBe(pg.role === "Supervisor" ? 1 : pg.quota);
    }
  });
  it("switching the scenario resets to that layout", () => {
    const { result } = setup();
    act(() => result.current.approve(["c1"]));
    act(() => result.current.setScenario("oneZone"));
    expect(result.current.groups).toHaveLength(1);
    expect(result.current.joined.some((j) => j.candidate.id === "c1")).toBe(false);
  });
});

describe("Rejecting", () => {
  it("works without a reason, for one or many", () => {
    const { result } = setup();
    act(() => result.current.reject("c1", ""));
    const ids = result.current.pending[0]!.candidates.slice(0, 2).map((c) => c.id);
    act(() => result.current.rejectMany(ids, ""));
    for (const id of ["c1", ...ids])
      expect(result.current.rejected.find((m) => m.candidate.id === id)?.reason).toBe(
        "No reason given",
      );
  });
});

describe("Without a zone", () => {
  const filledOf = (r: { current: ReturnType<typeof useCrewMatch> }, role: string) =>
    r.current.pending.find((p) => p.role === role)!.filled;

  it("accepting without a zone takes no place until they get one", () => {
    const { result } = setup();
    const before = filledOf(result, "Security");
    act(() => result.current.approve(["c1"], { zoneOf: { c1: null } }));
    expect(result.current.joined.find((j) => j.candidate.id === "c1")?.keptWithoutZone).toBe(true);
    expect(filledOf(result, "Security")).toBe(before);
    const g = result.current.groups.find((x) => x.roles.some((r) => r.role === "Security"))!;
    act(() => result.current.assignZone(["c1"], g.id));
    expect(filledOf(result, "Security")).toBe(before + 1);
    act(() => result.current.removeJoined(["c1"], ""));
    expect(filledOf(result, "Security")).toBe(before);
  });

  it("rejecting a joined person moves them to Rejected with the reason", () => {
    const { result } = setup();
    act(() => result.current.rejectJoined(["j7"], "Score below 40%"));
    expect(result.current.joined.some((j) => j.candidate.id === "j7")).toBe(false);
    expect(result.current.rejected[0]).toMatchObject({ reason: "Score below 40%" });
  });
});

describe("Edit Role on Joined", () => {
  it("keeps the zone when it needs the new role, and clears it when it doesn't", () => {
    const { result } = setup();
    const z = result.current.groups.find((g) => g.roles.some((r) => r.role === "Security"))!;
    const other = z.roles.find((r) => r.role !== "Security")!.role;
    const missing = MOCK_PENDING.find((p) => !z.roles.some((r) => r.role === p.role))!.role;
    act(() => result.current.approve(["c1"], { groupId: z.id }));
    act(() => result.current.editRole(["c1"], { role: other, shift: "Night" }));
    expect(result.current.placed.find((m) => m.candidate.id === "c1")).toMatchObject({
      zone: z.zone,
      role: other,
      shift: "Night",
    });
    act(() => result.current.editRole(["c1"], { role: missing, shift: "Night" }));
    expect(result.current.placed.some((m) => m.candidate.id === "c1")).toBe(false);
    expect(result.current.joined.find((j) => j.candidate.id === "c1")?.role).toBe(missing);
    // Back where it started: nobody extra is counted in the zone.
    expect(result.current.groups.find((g) => g.id === z.id)).toEqual(z);
  });
});

describe("Who accepted them", () => {
  it("records AI or manual, and keeps it when they get a zone", () => {
    const { result } = setup();
    act(() => result.current.approve(["c1", "c2"], { suggested: ["c1"] }));
    const via = (id: string) =>
      [...result.current.joined, ...result.current.placed].find((e) => e.candidate.id === id)
        ?.accepted?.via;
    expect([via("c1"), via("c2")]).toEqual(["ai", "manual"]);
    const z = result.current.groups.find((g) => g.roles.some((r) => r.role === "Security"))!;
    act(() => result.current.assignZone(["c1"], z.id));
    expect(via("c1")).toBe("ai");
    act(() => result.current.unassignZone(["c1"]));
    expect(via("c1")).toBe("ai");
  });
});

describe("Choosing the zone", () => {
  it("approves into the picked zone with the new role and shift", () => {
    const { result } = setup();
    const g = result.current.groups.find((x) => x.roles.some((r) => r.role === "Host"))!;
    act(() =>
      result.current.approve(["c1"], { role: "Host", shift: "Night", zoneOf: { c1: g.id } }),
    );
    expect(result.current.placed.find((m) => m.candidate.id === "c1")).toMatchObject({
      zone: g.zone,
      role: "Host",
      shift: "Night",
    });
  });

  it("Edit placement confirms a joined person into another zone, role and shift", () => {
    const { result } = setup();
    const j = result.current.joined[0]!;
    const g = result.current.groups.find((x) =>
      x.roles.some((r) => r.role === "Guard" && r.filled < r.quota),
    )!;
    const filled = () =>
      result.current.groups.find((x) => x.id === g.id)!.roles.find((r) => r.role === "Guard")!
        .filled;
    const before = filled();
    act(() =>
      result.current.placeInZones([
        { id: j.candidate.id, groupId: g.id, role: "Guard", shift: "Night" },
      ]),
    );
    expect(filled()).toBe(before + 1);
    expect(result.current.joined.some((x) => x.candidate.id === j.candidate.id)).toBe(false);
    expect(result.current.placed.find((m) => m.candidate.id === j.candidate.id)).toMatchObject({
      zone: g.zone,
      role: "Guard",
      shift: "Night",
    });
  });
});

describe("One supervisor per zone", () => {
  it("a zone takes one supervisor, by accept or by assign", () => {
    const { result } = setup();
    const ids = result.current.pending
      .find((p) => p.role === "Supervisor")!
      .candidates.slice(0, 3)
      .map((c) => c.id);
    // A zone whose supervisor place is still open.
    const g = result.current.groups.find((x) =>
      x.roles.some((r) => r.role === "Supervisor" && r.filled === 0),
    )!;
    const sup = () =>
      result.current.groups.find((x) => x.id === g.id)!.roles.find((r) => r.role === "Supervisor")!;
    act(() => result.current.approve(ids.slice(0, 2), { groupId: g.id }));
    expect(sup().filled).toBe(1);
    expect(result.current.joined.filter((j) => ids.includes(j.candidate.id))).toHaveLength(1);
    act(() => result.current.approve([ids[2]!]));
    act(() => result.current.assignZone([ids[2]!], g.id));
    expect(sup().filled).toBe(1);
    expect(result.current.placed.filter((m) => ids.includes(m.candidate.id))).toHaveLength(1);
  });
  it("AI never suggests a second supervisor for a zone", () => {
    for (const p of [pendingByZone(MOCK_GROUPS, MOCK_PENDING)])
      for (const z of p.zones)
        for (const r of z.roles.filter((x) => x.role === "Supervisor"))
          expect(r.filled + r.candidates.length).toBeLessThanOrEqual(1);
  });
});
