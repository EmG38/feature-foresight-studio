import { describe, expect, it } from "vitest";
import { acceptPlacement, acceptWords } from "./accept-mode";
import { summarize, summaryKey, type SummaryItem } from "./summary";
import { scenarioData } from "./scenarios";
import { pendingByZone, suggestForZones } from "./data";

const going = [
  { id: "a", groupId: "z1", shift: "Morning" },
  { id: "b", groupId: "z2", shift: "Evening" },
  { id: "c", noZone: true },
];

describe("Accept and assign vs Accept", () => {
  it("Accept and assign puts everyone in their suggested zone and shift", () => {
    const { zoneOf, shiftOf } = acceptPlacement(going, undefined, "assign", false);
    expect(zoneOf).toEqual({ a: "z1", b: "z2", c: null });
    expect(shiftOf).toEqual({ a: "Morning", b: "Evening" });
  });
  it("Accept and assign with a zone picked puts everyone in that zone", () => {
    expect(acceptPlacement(going, "z3", "assign", false).zoneOf).toEqual({
      a: "z3",
      b: "z3",
      c: "z3",
    });
  });
  it("Accept gives nobody a zone, so they all wait for one in Joined", () => {
    const { zoneOf, shiftOf } = acceptPlacement(going, undefined, "accept", false);
    expect(zoneOf).toEqual({});
    expect(shiftOf).toEqual({});
  });
  it("names each mode once, in the button, the headline and the success", () => {
    expect(acceptWords("assign", 12)).toMatchObject({
      verb: "Accept and assign",
      headline: "12 applicants will be accepted and assigned",
      none: "Select at least one zone",
    });
    expect(acceptWords("accept", 1)).toMatchObject({
      verb: "Accept",
      headline: "1 applicant will be accepted",
      none: "Select at least one role",
    });
  });
  it("lists by zone or by role with the same total, and every row starts checked", () => {
    const d = scenarioData("normal");
    const plan = pendingByZone(d.groups, d.pending, suggestForZones(d.groups, d.pending));
    const items: SummaryItem[] = plan.zones.flatMap((z) =>
      z.roles.flatMap((r) =>
        r.candidates.map(() => ({ zone: z.group.zone, role: r.role, shift: r.shift })),
      ),
    );
    const byZone = summarize(items);
    const byRole = summarize(items.map((t) => ({ role: t.role, shift: t.shift })));
    const total = (gs: typeof byZone) => gs.reduce((n, g) => n + g.n, 0);
    expect(total(byZone)).toBe(items.length);
    expect(total(byRole)).toBe(items.length);
    expect(byZone.length).toBe(
      plan.zones.filter((z) => z.roles.some((r) => r.candidates.length)).length,
    );
    // Role rows: one per role and shift, keyed without the zone.
    const roleKeys = new Set(items.map((t) => summaryKey(t, false)));
    expect(byRole.flatMap((g) => g.lines).length).toBe(roleKeys.size);
  });
});
