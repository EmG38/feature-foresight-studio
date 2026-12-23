import { emptyZoneRoles } from "./types";
import type { BasicInfo, DraftRole, DraftZone, LogisticalRequirement } from "./types";

/** What Create event starts with. */
export const SEED_INFO: BasicInfo = {
  eventName: "Summer Sound Festival 2026",
  eventType: "Entertainment",
  city: "Riyadh",
  location: "",
  brief: "",
  recurrency: "Monthly",
  singleDayEvent: true,
  numberOfDays: "",
  paidDaysOff: "",
  locationBoundaries: "1000",
  buildUpStart: "",
  buildUpEnd: "",
  actualStart: "",
  actualEnd: "",
  dismantlingStart: "",
  dismantlingEnd: "",
  checkInMethod: "Basic Verification",
  managers: [{ id: "pm-1", name: "Sami Al-Harbi", role: "Operations Lead" }],
  clientName: "",
};
const blankShift = (id: string, shiftRole: string) => ({
  id,
  shiftRole,
  payrollAmountHourly: "",
  payrollPerDay: "",
  startTime: "",
  endTime: "",
  checkInMargin: "",
  checkInAfter: "",
  checkOutMargin: "",
  checkOutAfter: "",
  paidTraining: false,
});
/** Every role works every shift, so a zone can pick any role + shift ("Usher · Night"). */
const SEED_SHIFTS = ["Morning", "Evening", "Night", "Full"];
/**
 * Roles & Shifts as Create event starts. A new event, apart from the demo event: every demo role
 * with its four shifts, but small counts, so the crew size starts under its limit (60 of 75).
 */
const SEED_ROLE_SIZES: [string, number, number][] = [
  ["Usher", 8, 6],
  ["Security", 6, 4],
  ["Traffic", 5, 3],
  ["Cleaner", 4, 4],
  ["Host", 3, 5],
  ["Guard", 4, 2],
  ["Photographer", 3, 3],
];
/** The crew size Create event starts on (Medium). */
export const SEED_CREW_LIMIT = 75;
export const SEED_ROLES: DraftRole[] = SEED_ROLE_SIZES.map(([name, male, female], i) => ({
  id: `role-${i + 1}`,
  name,
  male,
  female,
  uniformCode: "",
  shifts: SEED_SHIFTS.map((sh, k) => ({
    ...blankShift(`shift-${i + 1}-${k + 1}`, sh),
    ...(i === 0 && k === 0
      ? { payrollAmountHourly: "0.00", checkInMargin: "30", checkInAfter: "30", checkOutMargin: "30", checkOutAfter: "30" }
      : {}),
  })),
}));
export const SEED_ZONES: DraftZone[] = [
  {
    id: "zone-1",
    name: "",
    zoneManager: "",
    managerEmail: "",
    managerPhone: "",
    roles: [{ role: "Usher", shiftId: "shift-1-1", male: 4, female: 3 }],
  },
  {
    id: "zone-2",
    name: "",
    zoneManager: "",
    managerEmail: "",
    managerPhone: "",
    roles: emptyZoneRoles(),
  },
];
export const SEED_REQUIREMENTS: LogisticalRequirement[] = [
  {
    id: "req-1",
    name: "Walkie Talkies",
    quantity: "15",
    explanation: "Required for supervisors and team leads",
  },
  {
    id: "req-2",
    name: "Safety Vests",
    quantity: "50",
    explanation: "High-visibility for all Zone 1 staff",
  },
];
