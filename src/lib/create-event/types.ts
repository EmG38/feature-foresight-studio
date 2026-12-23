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
  /** The accepted Supervisor picked for this zone (one per zone). */
  supervisorId?: string | undefined;
  /** Staff needed per role in this zone; male + female = total for that role. */
  roles: ZoneRoleNeed[];
}
export const ZONE_ROLES = ["Traffic", "Usher", "Security", "Host", "Photographer", "Cleaner", "Guard"] as const;
export type ZoneRoleName = (typeof ZONE_ROLES)[number];
export interface Counts { male: number; female: number }
/**
 * One role card in a zone: a role from Roles & Shifts plus one of that role's shifts.
 * Both are "" until the admin picks them. A role + shift pair appears once per zone.
 */
export interface ZoneRoleNeed { role: string; shiftId: string; male: number; female: number }
/** A new zone: one empty role card, nothing picked yet (the admin picks the role, then the shift). */
export const emptyZoneRoles = (): ZoneRoleNeed[] => [newZoneRole()];
export const newZoneRole = (): ZoneRoleNeed => ({ role: "", shiftId: "", male: 0, female: 0 });
/** Apply a male/female edit, keeping counts whole and non-negative. */
export function setZoneRoleCount(need: ZoneRoleNeed, field: "male" | "female", value: number): ZoneRoleNeed {
  const v = Math.max(0, Math.floor(Number.isFinite(value) ? value : 0));
  return { ...need, [field]: v };
}
/** Whether another card in the zone already holds this role + shift pair. */
export const pairTaken = (rows: ZoneRoleNeed[], role: string, shiftId: string, except = -1) =>
  !!role && !!shiftId && rows.some((x, i) => i !== except && x.role === role && x.shiftId === shiftId);
export interface RoleErrors { role?: string; shift?: string; male?: string; female?: string; total?: string }
export interface ZoneErrors { name?: string; roles?: string; perRole: RoleErrors[] }
export interface ZoneContext {
  /** The other zones' names, to keep names unique. */
  otherNames?: string[];
  capacity?: RoleCapacity[];
  /** How many of a role + shift the other zones take. */
  usedElsewhere?: (role: string, shiftId: string) => Counts;
  /** How many applicants of a role + shift are already assigned to this zone. */
  assigned?: (role: string, shiftId: string) => Counts;
}

/** Everything wrong with a zone, field by field, and the first problem for the button's tooltip. */
export function zoneErrors(zone: Pick<DraftZone, "name" | "roles">, ctx: ZoneContext = {}): { errors: ZoneErrors; first: string | undefined } {
  const errors: ZoneErrors = { perRole: [] };
  const name = zone.name.trim().toLowerCase();
  if (!name) errors.name = "Enter a zone name";
  else if ((ctx.otherNames ?? []).some((n) => n.trim().toLowerCase() === name)) errors.name = "A zone with this name already exists";
  if (zone.roles.length === 0) errors.roles = "Add at least one role";
  zone.roles.forEach((r, i) => {
    const e: RoleErrors = {};
    const cap = ctx.capacity?.find((c) => c.name === r.role);
    if (!r.role) e.role = "Choose a role";
    else if (!r.shiftId || (cap && !cap.shifts.some((s) => s.id === r.shiftId))) e.shift = "Choose a shift";
    else if (zone.roles.findIndex((x) => x.role === r.role && x.shiftId === r.shiftId) !== i) e.shift = `${needLabel(r, cap ? [cap] : [])} is already in this zone`;
    const picked = !!r.role && !!r.shiftId;
    const used = picked && ctx.usedElsewhere ? ctx.usedElsewhere(r.role, r.shiftId) : { male: 0, female: 0 };
    const here = picked && ctx.assigned ? ctx.assigned(r.role, r.shiftId) : { male: 0, female: 0 };
    for (const g of ["male", "female"] as const) {
      if (!Number.isInteger(r[g]) || r[g] < 0) e[g] = "Use a whole number";
      else if (r[g] < here[g]) e[g] = `${here[g]} already assigned`;
      else if (cap && picked && r[g] > cap[g] - used[g]) e[g] = `Only ${Math.max(cap[g] - used[g], 0)} left`;
    }
    if (r.male + r.female === 0) e.total = "Add at least 1 person";
    errors.perRole[i] = e;
  });
  const roleMsg = errors.perRole.map((e, i) => {
    const m = e.role ?? e.shift ?? e.total ?? e.male ?? e.female;
    return m && `Role ${i + 1}: ${m}`;
  }).find(Boolean);
  return { errors, first: errors.name ?? errors.roles ?? roleMsg };
}

/** Why a zone can't be saved yet, or undefined when it can. */
export const zoneProblem = (zone: Pick<DraftZone, "name" | "roles">, ctx: ZoneContext = {}) => zoneErrors(zone, ctx).first;

/** How many of each role the zone needs in total. */
export const zoneHeadcount = (zone: Pick<DraftZone, "roles">) => zone.roles.reduce((n, r) => n + r.male + r.female, 0);
/** A role's shift as the zones name it: "Shift 1", with its slot from Roles & Shifts. */
export interface ShiftOption { id: string; label: string; slot: string }
/** What Roles & Shifts allows for a role, per shift: the zones share it. */
export interface RoleCapacity { name: string; male: number; female: number; shifts: ShiftOption[] }

/** The roles defined in Roles & Shifts, as the zones see them. */
export const capacityOf = (roles: DraftRole[]): RoleCapacity[] =>
  roles.filter((r) => r.name.trim()).map((r) => ({
    name: r.name.trim(), male: r.male, female: r.female,
    shifts: r.shifts.map((s, i) => ({ id: s.id, label: `Shift ${i + 1}`, slot: s.shiftRole })),
  }));

/** "Usher · Shift 1" for a card with both picked; the role alone, or "New role", before that. */
export function needLabel(need: Pick<ZoneRoleNeed, "role" | "shiftId">, capacity: RoleCapacity[]): string {
  const shift = capacity.find((c) => c.name === need.role)?.shifts.find((s) => s.id === need.shiftId);
  return need.role ? (shift ? `${need.role} · ${shift.slot || shift.label}` : need.role) : "New role";
}

/** How many of a role + shift every zone but one takes. */
export const usedOutside = (zones: Pick<DraftZone, "id" | "roles">[], id: string) => (role: string, shiftId: string): Counts =>
  zones.filter((z) => z.id !== id).flatMap((z) => z.roles).filter((r) => r.role === role && r.shiftId === shiftId)
    .reduce((n, r) => ({ male: n.male + r.male, female: n.female + r.female }), { male: 0, female: 0 });

export interface LogisticalRequirement { id: string; name: string; quantity: string; explanation: string }

/** Step 5 — Publish & Pay. */
export type PaymentMethod = "offline" | "online";
