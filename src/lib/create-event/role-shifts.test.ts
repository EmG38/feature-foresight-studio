import { describe, expect, it } from "vitest";
import { scenarioData } from "@/lib/crew-match/scenarios";
import { SHIFTS } from "@/lib/crew-match/data";
import { eventFromGroups } from "./from-crew";
import { SEED_CREW_LIMIT, SEED_ROLES, SEED_ZONES } from "./seed";
import { capacityOf, roleTotal } from "./types";

const slots = (roles: typeof SEED_ROLES) =>
  capacityOf(roles).map((c) => `${c.name}: ${c.shifts.map((s) => s.slot).join(", ")}`);

describe("a zone's Role field offers every role with each of its shifts", () => {
  it("Zones tab and Edit event: every role works every shift", () => {
    const d = scenarioData("normal");
    const { roles, zones } = eventFromGroups(d.groups, d.placed);
    expect(roles.length).toBeGreaterThan(5);
    for (const line of slots(roles)) expect(line).toMatch(new RegExp(`: ${SHIFTS.join(", ")}$`));
    // Every zone role still points at its own shift.
    for (const r of zones.flatMap((z) => z.roles)) expect(r.shiftId).not.toBe("");
  });
  it("Create event: Roles & Shifts starts with several roles, each with every shift", () => {
    expect(SEED_ROLES.length).toBeGreaterThan(5);
    for (const line of slots(SEED_ROLES)) expect(line).toMatch(new RegExp(`: ${SHIFTS.join(", ")}$`));
    const first = SEED_ZONES[0]!.roles[0]!;
    expect(SEED_ROLES[0]!.shifts.some((s) => s.id === first.shiftId)).toBe(true);
    // Its zone card fits in what Roles & Shifts allows.
    expect(first.male).toBeLessThanOrEqual(SEED_ROLES[0]!.male);
    expect(first.female).toBeLessThanOrEqual(SEED_ROLES[0]!.female);
  });
  it("Create event is a new event: its crew size starts at or under the limit", () => {
    const total = SEED_ROLES.reduce((n, r) => n + roleTotal(r), 0);
    expect(total).toBe(60);
    expect(total).toBeLessThanOrEqual(SEED_CREW_LIMIT);
  });
});
