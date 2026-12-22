import type { ZoneGroup } from "@/lib/crew-match/data";
import { SHIFTS } from "@/lib/crew-match/data";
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
export function eventFromGroups(groups: ZoneGroup[]): { roles: DraftRole[]; zones: DraftZone[] } {
  const zones: DraftZone[] = groups.map((g) => ({
    id: g.id,
    name: g.area,
    zoneManager: "",
    managerEmail: "",
    managerPhone: "",
    roles: g.roles
      .filter((r) => r.role !== "Supervisor")
      .map((r) => ({ role: r.role, ...split(r.quota) })),
  }));
  const names = [...new Set(zones.flatMap((z) => z.roles.map((r) => r.role)))];
  const roles: DraftRole[] = names.map((name, i) => {
    const needs = zones.flatMap((z) => z.roles).filter((r) => r.role === name);
    return {
      id: `role-${i + 1}`,
      name,
      male: needs.reduce((n, r) => n + r.male, 0) + 3,
      female: needs.reduce((n, r) => n + r.female, 0) + 2,
      uniformCode: "",
      shifts: [shift(`shift-${i + 1}`, SHIFTS[i % SHIFTS.length]!)],
    };
  });
  return { roles, zones };
}
