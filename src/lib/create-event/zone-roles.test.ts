import { describe, expect, it } from "vitest";
import { capacityOf, emptyZoneRoles, needLabel, newZoneRole, setZoneRoleCount, usedOutside, zoneProblem, type RoleCapacity } from "./types";

const usher = (shiftId: string, male: number, female: number) => ({ role: "Usher", shiftId, male, female });
const capacity: RoleCapacity[] = [
  { name: "Usher", male: 5, female: 2, shifts: [{ id: "s1", label: "Shift 1", slot: "Morning" }, { id: "s2", label: "Shift 2", slot: "Night" }] },
];

describe("zone roles", () => {
  it("new zones start with one empty role card", () => {
    expect(emptyZoneRoles()).toEqual([newZoneRole()]);
  });
  it("a zone needs a name and at least one card with role, shift and people", () => {
    expect(zoneProblem({ name: "", roles: [] })).toBe("Enter a zone name");
    expect(zoneProblem({ name: "Gate", roles: [] })).toBe("Add at least one role");
    expect(zoneProblem({ name: "Gate", roles: [newZoneRole()] })).toBe("Role 1: Choose a role");
    expect(zoneProblem({ name: "Gate", roles: [usher("", 2, 0)] })).toBe("Role 1: Choose a shift");
    expect(zoneProblem({ name: "Gate", roles: [usher("s1", 0, 0)] })).toBe("Role 1: Add at least 1 person");
    expect(zoneProblem({ name: "Gate", roles: [usher("s1", 2, 0)] })).toBeUndefined();
  });
  it("a shift must be one of the role's shifts", () => {
    expect(zoneProblem({ name: "Gate", roles: [usher("gone", 1, 0)] }, { capacity })).toBe("Role 1: Choose a shift");
  });
  it("counts stay whole and non-negative", () => {
    expect(setZoneRoleCount(usher("s1", 0, 0), "male", 12).male).toBe(12);
    expect(setZoneRoleCount(usher("s1", 3, 0), "male", -5).male).toBe(0);
  });
  it("the same role can be added again with another shift, but a role + shift pair only once", () => {
    expect(zoneProblem({ name: "A", roles: [usher("s1", 1, 0), usher("s2", 1, 0)] })).toBeUndefined();
    expect(zoneProblem({ name: "A", roles: [usher("s1", 1, 0), usher("s1", 1, 0)] })).toBe("Role 2: Usher is already in this zone");
  });
  it("names are unique", () => {
    expect(zoneProblem({ name: "gate ", roles: [usher("s1", 1, 0)] }, { otherNames: ["Gate"] })).toBe("A zone with this name already exists");
  });
  it("what is left counts per role + shift + gender across all zones", () => {
    const zones = [
      { id: "a", roles: [usher("s1", 4, 0)] },
      { id: "b", roles: [usher("s2", 1, 1)] },
    ];
    const usedElsewhere = usedOutside(zones, "c");
    expect(usedElsewhere("Usher", "s1")).toEqual({ male: 4, female: 0 });
    expect(usedElsewhere("Usher", "s2")).toEqual({ male: 1, female: 1 });
    const ctx = { capacity, usedElsewhere };
    expect(zoneProblem({ name: "C", roles: [usher("s1", 3, 0)] }, ctx)).toBe("Role 1: Only 1 left");
    expect(zoneProblem({ name: "C", roles: [usher("s1", 1, 2)] }, ctx)).toBeUndefined();
    // The other shift has its own places.
    expect(zoneProblem({ name: "C", roles: [usher("s2", 4, 1)] }, ctx)).toBeUndefined();
    expect(zoneProblem({ name: "C", roles: [usher("s2", 4, 2)] }, ctx)).toBe("Role 1: Only 1 left");
  });
  it("a count can't go below the applicants already assigned", () => {
    const ctx = { capacity, assigned: () => ({ male: 2, female: 1 }) };
    expect(zoneProblem({ name: "C", roles: [usher("s1", 1, 1)] }, ctx)).toBe("Role 1: 2 already assigned");
    expect(zoneProblem({ name: "C", roles: [usher("s1", 2, 1)] }, ctx)).toBeUndefined();
  });
  it("shifts are named in order and cards read role · shift", () => {
    const shift = (id: string, shiftRole: string) => ({ id, shiftRole, payrollAmountHourly: "", payrollPerDay: "", startTime: "", endTime: "", checkInMargin: "", checkInAfter: "", checkOutMargin: "", checkOutAfter: "", paidTraining: false });
    const cap = capacityOf([{ id: "r", name: "Usher", male: 1, female: 1, uniformCode: "", shifts: [shift("s1", "Morning"), shift("s2", "Night")] }]);
    expect(cap[0]?.shifts.map((s) => s.label)).toEqual(["Shift 1", "Shift 2"]);
    expect(needLabel(usher("s2", 0, 0), cap)).toBe("Usher · Night");
    expect(needLabel(usher("", 0, 0), cap)).toBe("Usher");
    expect(needLabel(newZoneRole(), cap)).toBe("New role");
  });
});
