import { describe, expect, it } from "vitest";
import { availableZoneRoles, emptyZoneRoles, setZoneRoleCount } from "./types";

describe("zone roles", () => {
  it("new zones start with Photographer, Host, Security, Usher", () => {
    expect(emptyZoneRoles().map((r) => r.role)).toEqual(["Photographer", "Host", "Security", "Usher"]);
  });
  it("counts stay whole and non-negative", () => {
    expect(setZoneRoleCount({ role: "Usher", male: 0, female: 0 }, "male", 12).male).toBe(12);
    expect(setZoneRoleCount({ role: "Usher", male: 3, female: 0 }, "male", -5).male).toBe(0);
  });
  it("a role already used in the zone can't be picked again", () => {
    const opts = availableZoneRoles(emptyZoneRoles());
    expect(opts).toEqual(["Traffic", "Cleaner", "Guard"]);
  });
  it("Supervisor is not offered in the zone role dropdown", () => {
    expect(availableZoneRoles([])).not.toContain("Supervisor");
  });
});
