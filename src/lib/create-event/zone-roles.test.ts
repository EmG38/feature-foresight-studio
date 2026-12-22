import { describe, expect, it } from "vitest";
import { availableZoneRoles, emptyZoneRoles, setZoneRoleCount, zoneProblem } from "./types";

describe("zone roles", () => {
  it("new zones start with one role to pick", () => {
    expect(emptyZoneRoles().map((r) => r.role)).toEqual([""]);
  });
  it("a zone needs a name and at least one role with people", () => {
    expect(zoneProblem({ name: "", roles: [] })).toBe("Enter a zone name");
    expect(zoneProblem({ name: "Gate", roles: [] })).toBe("Add at least one role");
    expect(zoneProblem({ name: "Gate", roles: emptyZoneRoles() })).toBe("Role 1: Choose a role");
    expect(zoneProblem({ name: "Gate", roles: [{ role: "Usher", male: 0, female: 0 }] })).toBe(
      "Role 1: Add at least 1 person",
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
  it("names are unique, roles appear once, and counts stay within what is left", () => {
    expect(
      zoneProblem(
        { name: "gate ", roles: [{ role: "Usher", male: 1, female: 0 }] },
        { otherNames: ["Gate"] },
      ),
    ).toBe("A zone with this name already exists");
    const twice = [
      { role: "Usher", male: 1, female: 0 },
      { role: "Usher", male: 1, female: 0 },
    ];
    expect(zoneProblem({ name: "A", roles: twice })).toBe(
      "Role 2: This role is already in this zone",
    );
    const ctx = {
      capacity: [{ name: "Usher", male: 5, female: 2 }],
      usedElsewhere: () => ({ male: 4, female: 0 }),
    };
    expect(zoneProblem({ name: "A", roles: [{ role: "Usher", male: 3, female: 0 }] }, ctx)).toBe(
      "Role 1: Only 1 left",
    );
    expect(
      zoneProblem({ name: "A", roles: [{ role: "Usher", male: 1, female: 2 }] }, ctx),
    ).toBeUndefined();
  });
});
