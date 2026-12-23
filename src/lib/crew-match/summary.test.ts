import { describe, expect, it } from "vitest";
import { summarize, summaryKey, summaryLine, type SummaryItem } from "./summary";
import { scenarioData } from "./scenarios";
import { pendingByZone, slotShift, suggestForZones } from "./data";

describe("Accept all summary", () => {
  it("gives every zone the sum of its roles, and everyone is counted once", () => {
    const d = scenarioData("normal");
    const plan = pendingByZone(d.groups, d.pending, suggestForZones(d.groups, d.pending));
    const items: SummaryItem[] = plan.zones.flatMap((z) =>
      z.roles.flatMap((r) =>
        r.candidates.map(() => ({ zone: z.group.zone, role: r.role, shift: r.shift })),
      ),
    );
    const groups = summarize(items);
    expect(groups.length).toBeGreaterThan(1);
    for (const g of groups) expect(g.n).toBe(g.lines.reduce((n, l) => n + l.n, 0));
    expect(groups.reduce((n, g) => n + g.n, 0)).toBe(items.length);
    // Each zone's number matches what the AI suggested there.
    for (const z of plan.zones) {
      const want = z.roles.reduce((n, r) => n + r.candidates.length, 0);
      expect(groups.find((g) => g.name === z.group.zone)?.n ?? 0).toBe(want);
    }
    expect(d.groups.every((g) => g.roles.every((r) => slotShift(r, g)))).toBe(true);
  });
  it("groups by role, with its shifts inside, when nobody has a zone", () => {
    const groups = summarize([
      { role: "Usher", shift: "Evening" },
      { role: "Usher", shift: "Morning" },
      { role: "Usher", shift: "Morning" },
      { role: "Security", shift: "Night" },
    ]);
    expect(groups.map((g) => [g.name, g.n])).toEqual([
      ["Usher", 3],
      ["Security", 1],
    ]);
    expect(summaryLine(groups[0]!, false)).toBe("Morning, Evening");
  });
  it("names two roles and counts the rest", () => {
    const g = summarize(
      ["Usher", "Security", "Host", "Cleaner"].map((role) => ({
        zone: "Zone 1",
        role: role as SummaryItem["role"],
        shift: "Morning",
      })),
    )[0]!;
    expect(summaryLine(g, true)).toBe("Usher · Morning, Security · Morning, +2");
  });
});

describe("skipping a line", () => {
  it("each person's key is the key of the line they are counted in", () => {
    const items = [
      { zone: "Zone 1", role: "Usher" as const, shift: "Morning" },
      { zone: "Zone 1", role: "Usher" as const, shift: "Evening" },
      { zone: "Zone 2", role: "Usher" as const, shift: "Morning" },
    ];
    const keys = summarize(items).flatMap((g) => g.lines.map((l) => l.key));
    expect(new Set(items.map((t) => summaryKey(t, true)))).toEqual(new Set(keys));
    expect(keys).toHaveLength(3);
  });
});
