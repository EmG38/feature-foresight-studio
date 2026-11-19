/** One staffing role defined for the whole event, with its event-wide male/female targets. */
export interface DraftRole {
  id: string;
  name: string;
  male: number;
  female: number;
}

export const roleTotal = (r: DraftRole) => r.male + r.female;

/** One zone being configured in the wizard. */
export interface DraftZone {
  id: string;
  name: string;
  supervisor: string;
  /** Staffing need per role id for THIS zone. A role missing from the map (or undefined) means "not set yet" — distinct from 0. */
  needs: Record<string, number | undefined>;
}

/** A zone "has needs" once any role has an explicit number (0 counts — it means "none needed here", not "unknown"). */
export const zoneHasNeeds = (zone: DraftZone) => Object.values(zone.needs).some((v) => v !== undefined);
