import { describe, expect, it } from "vitest";
import { MOCK_GROUPS } from "./data";
import { ZONES, sortZones, zoneSummary } from "./zones";

describe("Zones accordion overview", () => {
  it("includes Logistics Area without adding candidates to Crew Match", () => {
    const logistics = ZONES.find((zone) => zone.id === "z2-logistics");
    expect(logistics?.type).toBe("Logistics Area");
    if (!logistics) throw new Error("Missing logistics zone");
    expect(zoneSummary(logistics, MOCK_GROUPS, []).openSlots).toBe(0);
    expect(zoneSummary(logistics, MOCK_GROUPS, []).applicants).toHaveLength(0);
  });

  it("defaults to the zone with most open slots, using current shared counts", () => {
    expect(sortZones(ZONES, MOCK_GROUPS)[0]?.id).toBe("z1-main");
    const changed = MOCK_GROUPS.map((group) => group.id === "z1-main" ? { ...group, openSlots: 1 } : group);
    expect(sortZones(ZONES, changed)[0]?.id).toBe("z3-vip");
  });

  it("reads open slots from Crew Match and retains applicant totals after placement", () => {
    const vip = ZONES.find((zone) => zone.id === "z3-vip");
    const group = MOCK_GROUPS.find((item) => item.id === "z3-vip");
    const candidate = group?.candidates.find((item) => item.id === "c1");
    if (!vip || !group || !candidate) throw new Error("Missing VIP mock data");
    const changed = MOCK_GROUPS.map((item) => item.id === group.id ? { ...item, openSlots: 1, candidates: item.candidates.filter((person) => person.id !== candidate.id) } : item);
    const summary = zoneSummary(vip, changed, [{ candidate, zone: group.zone, role: group.role, shift: group.shift, date: new Date() }]);
    expect(summary.openSlots).toBe(1);
    expect(summary.totalStaff).toBe(1);
    expect(summary.applicants).toHaveLength(3);
    expect(summary.male + summary.female).toBe(3);
  });
});