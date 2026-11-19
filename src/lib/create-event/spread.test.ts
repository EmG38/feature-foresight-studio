import { describe, expect, it } from "vitest";
import { applySpread, hasBlockingOverflow, overMessages, splitEvenly, underMessages, validateNeeds } from "./spread";
import type { DraftRole, DraftZone } from "./types";

// Worked example straight from the PM spec: Usher 10, Traffic 5, Cashier 3. Zone 1 already
// known (Usher 3, Traffic 2, Cashier 0). Zones 2-4 unknown. Admin ticks: Usher in all three,
// Traffic in Zone 2 & 3 only (not Zone 4), Cashier in Zone 2 only.
const roles: DraftRole[] = [
  { id: "usher", name: "Usher", male: 10, female: 0 },
  { id: "traffic", name: "Traffic", male: 5, female: 0 },
  { id: "cashier", name: "Cashier", male: 3, female: 0 },
];
const zonesSomeKnown: DraftZone[] = [
  { id: "z1", name: "Zone 1", supervisor: "", needs: { usher: 3, traffic: 2, cashier: 0 } },
  { id: "z2", name: "Zone 2", supervisor: "", needs: {} },
  { id: "z3", name: "Zone 3", supervisor: "", needs: {} },
  { id: "z4", name: "Zone 4", supervisor: "", needs: {} },
];
const ticksSpec = {
  usher: new Set(["z2", "z3", "z4"]),
  traffic: new Set(["z2", "z3"]),
  cashier: new Set(["z2"]),
};

describe("splitEvenly", () => {
  it("gives the remainder to the first zones in order", () => {
    expect(splitEvenly(7, ["z2", "z3", "z4"])).toEqual({ z2: 3, z3: 2, z4: 2 });
    expect(splitEvenly(10, ["z1", "z2", "z3", "z4"])).toEqual({ z1: 3, z2: 3, z3: 2, z4: 2 });
    expect(splitEvenly(5, ["z1", "z2", "z3", "z4"])).toEqual({ z1: 2, z2: 1, z3: 1, z4: 1 });
    expect(splitEvenly(3, ["z1", "z2", "z3", "z4"])).toEqual({ z1: 1, z2: 1, z3: 1, z4: 0 });
  });
  it("returns nothing when no zones are ticked", () => {
    expect(splitEvenly(7, [])).toEqual({});
  });
});

describe("applySpread — PM spec worked example (some zones known)", () => {
  it("leaves the known zone untouched and matches the spec's result table exactly", () => {
    const result = applySpread(zonesSomeKnown, roles, ticksSpec);
    const z1 = result.find((z) => z.id === "z1")!;
    const z2 = result.find((z) => z.id === "z2")!;
    const z3 = result.find((z) => z.id === "z3")!;
    const z4 = result.find((z) => z.id === "z4")!;
    expect(z1.needs).toEqual({ usher: 3, traffic: 2, cashier: 0 }); // untouched
    expect(z2.needs).toEqual({ usher: 3, traffic: 2, cashier: 3 });
    expect(z3.needs).toEqual({ usher: 2, traffic: 1, cashier: 0 });
    expect(z4.needs).toEqual({ usher: 2, traffic: 0, cashier: 0 }); // unticked for traffic/cashier -> explicit 0
  });
});

describe("applySpread — no zone known, all ticked", () => {
  it("splits every role equally over all 4 zones, matching the spec's second table", () => {
    const zones: DraftZone[] = [
      { id: "z1", name: "Zone 1", supervisor: "", needs: {} },
      { id: "z2", name: "Zone 2", supervisor: "", needs: {} },
      { id: "z3", name: "Zone 3", supervisor: "", needs: {} },
      { id: "z4", name: "Zone 4", supervisor: "", needs: {} },
    ];
    const allTicked = { usher: new Set(["z1", "z2", "z3", "z4"]), traffic: new Set(["z1", "z2", "z3", "z4"]), cashier: new Set(["z1", "z2", "z3", "z4"]) };
    const result = applySpread(zones, roles, allTicked);
    expect(result.map((z) => z.needs["usher"])).toEqual([3, 3, 2, 2]);
    expect(result.map((z) => z.needs["traffic"])).toEqual([2, 1, 1, 1]);
    expect(result.map((z) => z.needs["cashier"])).toEqual([1, 1, 1, 0]);
  });
});

describe("validateNeeds", () => {
  it("flags exact, under (allowed) and over (blocking) against each role's event-wide total", () => {
    const zones: DraftZone[] = [
      { id: "z1", name: "Zone 1", supervisor: "", needs: { usher: 10, traffic: 4, cashier: 4 } },
    ];
    const checks = validateNeeds(zones, roles);
    expect(checks.find((c) => c.role.id === "usher")!.status).toBe("exact");
    expect(checks.find((c) => c.role.id === "traffic")!.status).toBe("under");
    expect(checks.find((c) => c.role.id === "cashier")!.status).toBe("over");
    expect(hasBlockingOverflow(checks)).toBe(true);
    expect(underMessages(checks)).toEqual(["1 Traffic not given to a zone"]);
    expect(overMessages(checks)).toEqual(["Zones need 4 Cashiers, but the event allows 3."]);
  });
  it("never blocks when nothing is over", () => {
    const zones: DraftZone[] = [{ id: "z1", name: "Zone 1", supervisor: "", needs: { usher: 5, traffic: 2, cashier: 1 } }];
    expect(hasBlockingOverflow(validateNeeds(zones, roles))).toBe(false);
  });
});
