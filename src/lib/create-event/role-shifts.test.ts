import { describe, expect, it } from "vitest";
import { scenarioData } from "@/lib/crew-match/scenarios";
import { SHIFTS } from "@/lib/crew-match/data";
import { eventFromGroups } from "./from-crew";
import { SEED_ROLES, SEED_ZONES } from "./seed";
import { capacityOf } from "./types";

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
    for (const r of SEED_ROLES) expect(r.male + r.female).toBeGreaterThanOrEqual(80);
    const first = SEED_ZONES[0]!.roles[0]!;
    expect(SEED_ROLES[0]!.shifts.some((s) => s.id === first.shiftId)).toBe(true);
    expect(first.male + first.female).toBeGreaterThanOrEqual(50);
  });
});
