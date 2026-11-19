import { roleTotal, zoneHasNeeds, type DraftRole, type DraftZone } from "./types";

/** Zones Spread will never touch — the admin already entered at least one number here. */
export const knownZones = (zones: DraftZone[]) => zones.filter(zoneHasNeeds);
/** Zones with nothing entered yet — the only ones Spread fills. */
export const unknownZones = (zones: DraftZone[]) => zones.filter((z) => !zoneHasNeeds(z));

/** Sum of a role's need already assigned across every zone that has numbers. */
export function assignedForRole(zones: DraftZone[], roleId: string): number {
  return zones.reduce((sum, z) => sum + (z.needs[roleId] ?? 0), 0);
}

/**
 * Split a role's leftover count evenly across the given (ticked) zone ids; any remainder
 * goes to the first zones in the list, one each. Mirrors the PM spec's worked examples exactly.
 */
export function splitEvenly(leftover: number, zoneIds: string[]): Record<string, number> {
  if (zoneIds.length === 0) return {};
  const base = Math.floor(leftover / zoneIds.length);
  const remainder = leftover - base * zoneIds.length;
  return Object.fromEntries(zoneIds.map((id, i) => [id, base + (i < remainder ? 1 : 0)]));
}

/**
 * Apply Spread: for every role, split its leftover (total − already assigned to known zones)
 * across the ticked unknown zones for that role. Zones unticked for a role get 0 (a real,
 * saved "none needed here" — not left unset). Known zones are never touched.
 */
export function applySpread(
  zones: DraftZone[],
  roles: DraftRole[],
  ticks: Record<string, Set<string>>, // roleId -> set of zone ids ticked for that role
): DraftZone[] {
  const targets = unknownZones(zones);
  return zones.map((zone) => {
    if (!targets.some((z) => z.id === zone.id)) return zone;
    const needs = { ...zone.needs };
    for (const role of roles) {
      const tickedIds = targets.filter((z) => ticks[role.id]?.has(z.id)).map((z) => z.id);
      const leftover = Math.max(roleTotal(role) - assignedForRole(zones, role.id), 0);
      const split = splitEvenly(leftover, tickedIds);
      needs[role.id] = split[zone.id] ?? 0;
    }
    return { ...zone, needs };
  });
}

export type NeedStatus = "exact" | "under" | "over";
export interface RoleNeedCheck { role: DraftRole; assigned: number; status: NeedStatus }

/** Per role: how many places zones have claimed vs. the role's event-wide total. */
export function validateNeeds(zones: DraftZone[], roles: DraftRole[]): RoleNeedCheck[] {
  return roles.map((role) => {
    const assigned = assignedForRole(zones, role.id);
    const total = roleTotal(role);
    return { role, assigned, status: assigned === total ? "exact" : assigned < total ? "under" : "over" };
  });
}

export const hasBlockingOverflow = (checks: RoleNeedCheck[]) => checks.some((c) => c.status === "over");

/** "1 Traffic not given to a zone" per under-assigned role. */
export function underMessages(checks: RoleNeedCheck[]): string[] {
  return checks.filter((c) => c.status === "under")
    .map((c) => `${roleTotal(c.role) - c.assigned} ${c.role.name} not given to a zone`);
}

/** "Zones need 11 Ushers, but the event allows 10." per over-assigned role — this one blocks saving. */
export function overMessages(checks: RoleNeedCheck[]): string[] {
  return checks.filter((c) => c.status === "over")
    .map((c) => `Zones need ${c.assigned} ${c.role.name}s, but the event allows ${roleTotal(c.role)}.`);
}
