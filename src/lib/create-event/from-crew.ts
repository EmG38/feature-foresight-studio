import type { JoinedEntry, MovedEntry, ZoneGroup } from "@/lib/crew-match/data";
import { SHIFTS, slotShift } from "@/lib/crew-match/data";
import type { DraftRole, DraftZone, Shift } from "./types";

/** Illustrative split of a zone's places into males and females (the crew data has no gender). */
const split = (n: number) => ({ male: Math.ceil(n * 0.6), female: n - Math.ceil(n * 0.6) });

const shift = (id: string, slot: string): Shift => ({
  id,
  shiftRole: slot,
  payrollAmountHourly: "0.00",
  payrollPerDay: "",
  startTime: "",
  endTime: "",
  checkInMargin: "30",
  checkInAfter: "30",
  checkOutMargin: "30",
  checkOutAfter: "30",
  paidTraining: false,
});

/**
 * The running event as Edit event and the Zones tab see it: each zone with its roles (Supervisor
 * is the zone's own field), and each role with room for a few more than the zones take.
 */
export function eventFromGroups(
  groups: ZoneGroup[],
  placed: MovedEntry[] = [],
): { roles: DraftRole[]; zones: DraftZone[] } {
  const zones: DraftZone[] = groups.map((g) => ({
    id: g.id,
    name: g.area,
    zoneManager:
      placed.find((m) => m.zone === g.zone && m.role === "Supervisor")?.candidate.name ?? "",
    supervisorId: placed.find((m) => m.zone === g.zone && m.role === "Supervisor")?.candidate.id,
    managerEmail: "",
    managerPhone: "",
    roles: g.roles
      .filter((r) => r.role !== "Supervisor")
      .map((r) => {
        // Never fewer places than people already in the zone for the role and shift.
        const at = slotShift(r, g);
        const here = placed.filter(
          (m) => m.zone === g.zone && m.role === r.role && (m.shift ?? at) === at,
        ).length;
        // The shift id is set below, once the role's shifts exist.
        return { role: r.role, shiftId: at, ...split(Math.max(r.quota, here)) };
      }),
  }));
  const names = [...new Set(zones.flatMap((z) => z.roles.map((r) => r.role)))];
  const order = (x: string) => SHIFTS.indexOf(x as (typeof SHIFTS)[number]);
  const roles: DraftRole[] = names.map((name, i) => {
    const needs = zones.flatMap((z) => z.roles).filter((r) => r.role === name);
    // The shifts the zones use for this role.
    const used = [...new Set(needs.map((r) => r.shiftId))].sort((x, y) => order(x) - order(y));
    // Every role works every shift, so a zone can pick any role + shift.
    const slots = [...used, ...SHIFTS.filter((x) => !used.includes(x))].sort(
      (x, y) => order(x) - order(y),
    );
    // The role's maximum holds for each shift: the busiest shift sets it, plus a few spare.
    const most = (k: "male" | "female") =>
      Math.max(
        0,
        ...slots.map((sl) =>
          needs.filter((r) => r.shiftId === sl).reduce((n, r) => n + r[k], 0),
        ),
      );
    return {
      id: `role-${i + 1}`,
      name,
      male: most("male") + 3,
      female: most("female") + 2,
      uniformCode: "",
      shifts: slots.map((sl, k) => shift(`shift-${i + 1}-${k + 1}`, sl)),
    };
  });
  // Each zone role takes the role's shift with the same name.
  for (const z of zones)
    for (const r of z.roles)
      r.shiftId =
        roles.find((x) => x.name === r.role)?.shifts.find((sh) => sh.shiftRole === r.shiftId)?.id ??
        "";
  return { roles, zones };
}

/** Accepted crew with the Supervisor role, in a zone or not: who the Supervisor field offers. */
export function supervisorPool(joined: JoinedEntry[], placed: MovedEntry[]) {
  return [...placed, ...joined]
    .filter((e) => e.role === "Supervisor")
    .map((e) => ({ id: e.candidate.id, name: e.candidate.name, staffId: e.candidate.staffId }));
}

/** The pool, with each supervisor already leading another zone marked as taken. */
export function supervisorChoices(
  pool: { id: string; name: string; staffId: string }[],
  zones: { id: string; name: string; supervisorId?: string | undefined }[],
  forZone: string,
) {
  return pool.map((s) => ({
    ...s,
    takenBy: zones.find((z) => z.id !== forZone && z.supervisorId === s.id)?.name || undefined,
  }));
}
