import { describe, expect, it } from "vitest";
import { availableZoneRoles, changeZoneRole, emptyZoneRoles, setZoneRoleCount } from "./types";

describe("zone roles", () => {
  it("new zones start with Photographer, Host, Security, Usher", () => {
    expect(emptyZoneRoles().map((r) => r.role)).toEqual(["Photographer", "Host", "Security", "Usher"]);
  });
  it("allows only one supervisor per zone across male and female", () => {
    const one = setZoneRoleCount({ role: "Supervisor", male: 0, female: 0 }, "male", 3);
    expect(one.male).toBe(1);
    expect(setZoneRoleCount(one, "female", 1).female).toBe(0);
  });
  it("switching a row to Supervisor trims counts to one", () => {
    const r = changeZoneRole({ role: "Usher", male: 4, female: 2 }, "Supervisor");
    expect(r.male + r.female).toBe(1);
  });
  it("other roles are not capped", () => {
    expect(setZoneRoleCount({ role: "Usher", male: 0, female: 0 }, "male", 12).male).toBe(12);
  });
  it("a role already used in the zone can't be picked again", () => {
    const opts = availableZoneRoles(emptyZoneRoles());
    expect(opts).toEqual(["Traffic", "Supervisor", "Cleaner", "Guard"]);
  });
});
