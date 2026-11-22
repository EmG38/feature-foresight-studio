import { describe, expect, it } from "vitest";
import { BASE_GROUPS, placeCandidates } from "./data";
import { ZONES, sortZones, zoneSummary } from "./zones";

const z = (id: string) => ZONES.find((zone) => zone.id === id)!;

describe("Zones overview", () => {
  it("lists all 5 zones", () => {
    expect(ZONES.map((zone) => zone.badge)).toEqual(["Z1", "Z2", "Z3", "Z4", "Z5"]);
  });
  it("sums open slots across a zone's roles", () => {
    expect(zoneSummary(z("z1-main"), BASE_GROUPS, []).openSlots).toBe(8);
    expect(zoneSummary(z("z2-logistics"), BASE_GROUPS, []).applicants).toHaveLength(0);
  });
  it("defaults to the worst-covered zone that still has someone to review — same order Crew Match uses", () => {
    expect(sortZones(ZONES, BASE_GROUPS)[0]?.id).toBe("z5-food");
  });
  it("marks a zone Full when all roles hit quota", () => {
    expect(zoneSummary(z("z4-media"), BASE_GROUPS, []).full).toBe(true);
    expect(zoneSummary(z("z3-vip"), BASE_GROUPS, []).full).toBe(false);
  });
  it("keeps applicant totals after placement", () => {
    const res = placeCandidates(BASE_GROUPS, ["c1"], new Date());
    const s = zoneSummary(z("z3-vip"), res.groups, res.moved);
    expect(s.openSlots).toBe(2);
    expect(s.totalStaff).toBe(1);
    expect(s.applicants).toHaveLength(3);
  });
});
