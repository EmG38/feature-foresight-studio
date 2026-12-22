/** Step 1 — matches the real "Basic Information" screen: Event Identity, Location, Event Timeline, Management & Client. */
export interface ProjectManager { id: string; name: string; role: string; }

export interface BasicInfo {
  eventName: string;
  eventType: string;
  city: string;
  location: string;
  brief: string;
  recurrency: "Daily" | "Monthly";
  singleDayEvent: boolean;
  numberOfDays: string;
  paidDaysOff: string;
  locationBoundaries: string;
  buildUpStart: string; buildUpEnd: string;
  actualStart: string; actualEnd: string;
  dismantlingStart: string; dismantlingEnd: string;
  checkInMethod: string;
  managers: ProjectManager[];
  clientName: string;
}

/** Step 2 — the real screen is a SaaS pricing-tier picker, not a "who defines crew size" choice. */
export type CrewSizeTierId = "small" | "medium" | "large" | "huge";
export interface CrewSizeTier { id: CrewSizeTierId; name: string; range: string; rateLabel: string; ratePerDay: number; note: string }
export const CREW_SIZE_TIERS: CrewSizeTier[] = [
  { id: "small", name: "Small", range: "Up to 15 applicants", rateLabel: "175 SAR/day", ratePerDay: 175, note: "+10 free extra capacity" },
  { id: "medium", name: "Medium", range: "26 – 65 applicants", rateLabel: "175 SAR/day", ratePerDay: 175, note: "+10 free extra capacity" },
  { id: "large", name: "Large", range: "76 – 140 applicants", rateLabel: "175 SAR/day", ratePerDay: 175, note: "+10 free extra capacity" },
  { id: "huge", name: "Huge", range: "151 – 290 applicants", rateLabel: "175 SAR/day", ratePerDay: 175, note: "+10 free extra capacity" },
];

/** Step 3 — per role: identity + one shift configuration (Paid Training Session sub-form deferred, not built). */
export interface Shift {
  id: string;
  shiftRole: string;
  payrollAmountHourly: string;
  payrollPerDay: string;
  startTime: string;
  endTime: string;
  checkInMargin: string;
  checkInAfter: string;
  checkOutMargin: string;
  checkOutAfter: string;
  paidTraining: boolean;
}
export interface DraftRole {
  id: string;
  name: string;
  male: number;
  female: number;
  uniformCode: string;
  shifts: Shift[];
}
export const roleTotal = (r: DraftRole) => r.male + r.female;

/** Step 4 — Zone Management (identity + manager contact) and a separate, event-wide Logistical Requirements list. */
export interface DraftZone {
  id: string;
  name: string;
  zoneManager: string;
  managerEmail: string;
  managerPhone: string;
  /** Staff needed per role in this zone; male + female = total for that role. */
  roles: ZoneRoleNeed[];
}
export const ZONE_ROLES = ["Traffic", "Usher", "Security", "Host", "Photographer", "Cleaner", "Guard"] as const;
export type ZoneRoleName = (typeof ZONE_ROLES)[number];
/** role is a name from Roles & Shifts; "" until the admin picks one. */
export interface ZoneRoleNeed { role: string; male: number; female: number }
/** A new zone starts with one role to pick: every zone needs at least one role. */
export const emptyZoneRoles = (): ZoneRoleNeed[] => [{ role: "", male: 0, female: 0 }];
/** Apply a male/female edit, keeping counts whole and non-negative. */
export function setZoneRoleCount(need: ZoneRoleNeed, field: "male" | "female", value: number): ZoneRoleNeed {
  const v = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  return { ...need, [field]: v };
}
/** Roles a row may pick: any role not already used by another row in the zone. Supervisor has its own field. */
export const availableZoneRoles = (
  rows: ZoneRoleNeed[],
  current?: string,
  options: readonly string[] = ZONE_ROLES,
): string[] => options.filter((r) => r !== "Supervisor" && (r === current || !rows.some((x) => x.role === r)));
/** Why a zone can't be saved yet, or undefined when it can. */
export function zoneProblem(zone: Pick<DraftZone, "name" | "roles">): string | undefined {
  if (!zone.name.trim()) return "Enter a zone name";
  if (zone.roles.length === 0) return "Add at least one role";
  if (zone.roles.some((r) => !r.role)) return "Pick a role for every row";
  if (zone.roles.some((r) => r.male + r.female === 0)) return "Set how many males or females each role needs";
  return undefined;
}
/** How many of each role the zone needs in total. */
export const zoneHeadcount = (zone: Pick<DraftZone, "roles">) => zone.roles.reduce((n, r) => n + r.male + r.female, 0);
/** What Roles & Shifts allows for a role: the zones share it. */
export interface RoleCapacity { name: string; male: number; female: number }

/** The roles defined in Roles & Shifts, as the zones see them. */
export const capacityOf = (roles: DraftRole[]): RoleCapacity[] =>
  roles.filter((r) => r.name.trim()).map((r) => ({ name: r.name.trim(), male: r.male, female: r.female }));

/** How many of a role every zone but one takes. */
export const usedOutside = (zones: Pick<DraftZone, "id" | "roles">[], id: string) => (role: string) =>
  zones.filter((z) => z.id !== id).flatMap((z) => z.roles).filter((r) => r.role === role)
    .reduce((n, r) => ({ male: n.male + r.male, female: n.female + r.female }), { male: 0, female: 0 });

export interface LogisticalRequirement { id: string; name: string; quantity: string; explanation: string }

/** Step 5 — Publish & Pay. */
export type PaymentMethod = "offline" | "online";
