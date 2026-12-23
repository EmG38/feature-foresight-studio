import type { JoinedEntry, MovedEntry, ZoneGroup } from "@/lib/crew-match/data";
import { applicantMeta } from "@/lib/crew-match/score";
import { eventFromGroups } from "@/lib/create-event/from-crew";
import type { Counts, DraftRole, DraftZone, ZoneRoleNeed } from "@/lib/create-event/types";

export type Gender = "Male" | "Female";
/** An accepted applicant as the zone lists see them. Gender and rating are mock profile data. */
export interface CrewMember {
  id: string;
  staffId: string;
  name: string;
  role: string;
  /** One of their role's shifts from Roles & Shifts; "" when the role has none. */
  shiftId: string;
  gender: Gender;
  rating: number;
  /** The zone they're assigned to, if any. */
  zoneId: string | undefined;
}
export interface Profile { gender: Gender; shiftId: string }

const hash = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 7);
const mockGender = (id: string): Gender => (hash(id) % 5 < 3 ? "Male" : "Female");

/**
 * The running event's zones and roles, plus a fixed gender and shift for everyone already in a
 * zone, chosen so they fit the zone's role cards (the crew data has neither).
 */
export function seedPlan(groups: ZoneGroup[], placed: MovedEntry[]) {
  const { roles, zones } = eventFromGroups(groups, placed);
  const profiles: Record<string, Profile> = {};
  groups.forEach((g, gi) => {
    for (const need of zones[gi]?.roles ?? []) {
      const slot = roles
        .find((x) => x.name === need.role)
        ?.shifts.find((sh) => sh.id === need.shiftId)?.shiftRole;
      placed
        .filter(
          (m) => m.zone === g.zone && m.role === need.role && (!m.shift || m.shift === slot),
        )
        .forEach((m, i) => {
          profiles[m.candidate.id] = { gender: i < need.male ? "Male" : "Female", shiftId: need.shiftId };
        });
    }
  });
  return { roles, zones, profiles };
}

/** Everyone accepted for the event except supervisors, with the zone each is in. */
export function crewOf(
  placed: MovedEntry[],
  joined: JoinedEntry[],
  roles: DraftRole[],
  zones: Pick<DraftZone, "id" | "roles">[],
  profiles: Record<string, Profile>,
  zoneIdOf: (id: string, storeZone: string | undefined) => string | undefined,
): CrewMember[] {
  return [...placed, ...joined]
    .filter((e) => e.role !== "Supervisor")
    .map((e) => {
      const c = e.candidate;
      const zoneId = zoneIdOf(c.id, "zone" in e ? e.zone : undefined);
      const shifts = roles.find((r) => r.name === e.role)?.shifts ?? [];
      const saved = profiles[c.id];
      const inZone = zones.find((z) => z.id === zoneId)?.roles.find((r) => r.role === e.role)?.shiftId;
      const shiftId =
        saved && shifts.some((s) => s.id === saved.shiftId)
          ? saved.shiftId
          : (inZone ?? shifts[hash(c.id) % Math.max(shifts.length, 1)]?.id ?? "");
      return {
        id: c.id,
        staffId: c.staffId,
        name: c.name,
        role: e.role,
        shiftId,
        gender: saved?.gender ?? mockGender(c.id),
        rating: applicantMeta(c.id, c.score).rating,
        zoneId,
      };
    });
}

const key = (g: Gender) => (g === "Male" ? "male" : "female");

/** How many applicants of a role + shift are assigned to a zone, by gender. */
export const assignedIn =
  (crew: CrewMember[], zoneId: string) =>
  (role: string, shiftId: string): Counts =>
    crew
      .filter((m) => m.zoneId === zoneId && m.role === role && m.shiftId === shiftId)
      .reduce((n, m) => ({ ...n, [key(m.gender)]: n[key(m.gender)] + 1 }), { male: 0, female: 0 });

export const zoneCrew = (crew: CrewMember[], zoneId: string) => crew.filter((m) => m.zoneId === zoneId);

/**
 * Why someone can't be ticked in "Assign zone applicants", or undefined when they can: the zone
 * must have a card for their role + shift with a place left for their gender, counting the people
 * already assigned and the ones ticked so far.
 */
export function assignBlock(
  person: CrewMember,
  zoneRoles: ZoneRoleNeed[],
  crew: CrewMember[],
  zoneId: string,
  picked: ReadonlySet<string>,
): string | undefined {
  const card = zoneRoles.find((r) => r.role === person.role && r.shiftId === person.shiftId);
  if (!card) return "Not needed in this zone";
  if (picked.has(person.id)) return undefined;
  const g = key(person.gender);
  const taken =
    assignedIn(crew, zoneId)(person.role, person.shiftId)[g] +
    crew.filter(
      (m) => picked.has(m.id) && m.role === person.role && m.shiftId === person.shiftId && m.gender === person.gender,
    ).length;
  return taken >= card[g] ? `No ${g} places left` : undefined;
}
