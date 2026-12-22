import { describe, expect, it } from "vitest";
import { availableZoneRoles, emptyZoneRoles, setZoneRoleCount, zoneProblem } from "./types";

describe("zone roles", () => {
  it("new zones start with one role to pick", () => {
    expect(emptyZoneRoles().map((r) => r.role)).toEqual([""]);
  });
  it("a zone needs a name and at least one role with people", () => {
    expect(zoneProblem({ name: "", roles: [] })).toBe("Enter a zone name");
    expect(zoneProblem({ name: "Gate", roles: [] })).toBe("Add at least one role");
    expect(zoneProblem({ name: "Gate", roles: emptyZoneRoles() })).toBe(
      "Pick a role for every row",
    );
    expect(zoneProblem({ name: "Gate", roles: [{ role: "Usher", male: 0, female: 0 }] })).toMatch(
      /how many/,
    );
    expect(
      zoneProblem({ name: "Gate", roles: [{ role: "Usher", male: 2, female: 0 }] }),
    ).toBeUndefined();
  });
  it("counts stay whole and non-negative", () => {
    expect(setZoneRoleCount({ role: "Usher", male: 0, female: 0 }, "male", 12).male).toBe(12);
    expect(setZoneRoleCount({ role: "Usher", male: 3, female: 0 }, "male", -5).male).toBe(0);
  });
  it("a role already used in the zone can't be picked again", () => {
    const opts = availableZoneRoles([{ role: "Traffic", male: 1, female: 0 }]);
    expect(opts).toEqual(["Usher", "Security", "Host", "Photographer", "Cleaner", "Guard"]);
  });
  it("Supervisor is not offered in the zone role dropdown", () => {
    expect(availableZoneRoles([])).not.toContain("Supervisor");
  });
});
