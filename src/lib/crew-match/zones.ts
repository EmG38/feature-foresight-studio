import type { MovedEntry, ZoneGroup } from "./data";

export interface ZoneDetails {
  id: string;
  badge: string;
  name: string;
  type: string;
  supervisor?: string;
}

export const ZONES: ZoneDetails[] = [
  { id: "z1-main", badge: "Z1", name: "Zone 1", type: "Primary Operations" },
  { id: "z2-logistics", badge: "Z2", name: "Zone 2", type: "Logistics Area" },
  { id: "z3-vip", badge: "Z3", name: "Zone 3", type: "VIP Entrance" },
];

// Gender is illustrative profile data for this prototype, not inferred at runtime.
const FEMALE_IDS = new Set(["c2", "c5", "c7"]);

export function zoneSummary(zone: ZoneDetails, groups: ZoneGroup[], moved: MovedEntry[]) {
  const group = groups.find((item) => item.id === zone.id);
  const candidates = [
    ...(group?.candidates ?? []),
    ...moved.filter((entry) => entry.zone === zone.name).map((entry) => entry.candidate),
  ];
  const applicants = [...new Map(candidates.map((candidate) => [candidate.id, candidate])).values()];
  const female = applicants.filter((candidate) => FEMALE_IDS.has(candidate.id)).length;
  return {
    applicants,
    female,
    male: applicants.length - female,
    openSlots: group?.openSlots ?? 0,
    totalStaff: group ? group.totalSlots - group.openSlots : 0,
  };
}

export function sortZones(zones: ZoneDetails[], groups: ZoneGroup[]): ZoneDetails[] {
  const open = (zone: ZoneDetails) => groups.find((group) => group.id === zone.id)?.openSlots ?? 0;
  return [...zones].sort((a, b) => open(b) - open(a) || a.name.localeCompare(b.name));
}