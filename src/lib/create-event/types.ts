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
export const ZONE_ROLES = ["Traffic", "Usher", "Security", "Host", "Photographer", "Supervisor", "Cleaner", "Guard"] as const;
export type ZoneRoleName = (typeof ZONE_ROLES)[number];
export interface ZoneRoleNeed { role: ZoneRoleName; male: number; female: number }
/** Rows a new zone starts with; the admin can add/remove rows afterwards. */
export const DEFAULT_ZONE_ROLES: ZoneRoleName[] = ["Photographer", "Host", "Security", "Usher"];
export const emptyZoneRoles = (): ZoneRoleNeed[] => DEFAULT_ZONE_ROLES.map((role) => ({ role, male: 0, female: 0 }));
/** Max staff per role in one zone (only Supervisor is capped: one per zone). */
export const zoneRoleCap = (role: ZoneRoleName): number | undefined => (role === "Supervisor" ? 1 : undefined);
/** Apply a male/female edit, keeping counts whole, non-negative and within the role's cap. */
export function setZoneRoleCount(need: ZoneRoleNeed, field: "male" | "female", value: number): ZoneRoleNeed {
  let v = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  const cap = zoneRoleCap(need.role);
  if (cap !== undefined) v = Math.min(v, cap - (field === "male" ? need.female : need.male));
  return { ...need, [field]: Math.max(0, v) };
}
/** Change a row's role; switching to a capped role trims its counts to fit. */
export function changeZoneRole(need: ZoneRoleNeed, role: ZoneRoleName): ZoneRoleNeed {
  const cap = zoneRoleCap(role);
  if (cap === undefined) return { ...need, role };
  const male = Math.min(need.male, cap);
  return { role, male, female: Math.min(need.female, cap - male) };
}
/** Roles a row may pick: any role not already used by another row in the zone. */
export const availableZoneRoles = (rows: ZoneRoleNeed[], current?: ZoneRoleName): ZoneRoleName[] =>
  ZONE_ROLES.filter((r) => r === current || !rows.some((x) => x.role === r));

export interface LogisticalRequirement { id: string; name: string; quantity: string; explanation: string }

/** Step 5 — Publish & Pay. */
export type PaymentMethod = "offline" | "online";
