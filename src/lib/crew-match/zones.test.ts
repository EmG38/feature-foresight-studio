import { describe, expect, it } from "vitest";
import { splitIntoZones, type JoinedEntry, type MovedEntry, type ZoneGroup } from "./data";
import { ZONES, sortZones, zoneSummary } from "./zones";

const z = (id: string) => ZONES.find((zone) => zone.id === id)!;
const now = new Date("2026-11-16T10:30:00Z");

const groups: ZoneGroup[] = [
  {
    id: "z1-main",
    zone: "Zone 1",
    area: "Main Entrance",
    shift: "Day",
    roles: [
      { id: "z1-main:Usher", role: "Usher", quota: 3, filled: 3 },
      { id: "z1-main:Cleaner", role: "Cleaner", quota: 5, filled: 0 },
    ],
  },
  {
    id: "z3-vip",
    zone: "Zone 3",
    area: "VIP Gate",
    shift: "Evening",
    roles: [
      { id: "z3-vip:Security", role: "Security", quota: 2, filled: 0 },
      { id: "z3-vip:Host", role: "Host", quota: 1, filled: 0 },
    ],
  },
  {
    id: "z4-media",
    zone: "Zone 4",
    area: "Media Pit",
    shift: "Evening",
    roles: [{ id: "z4-media:Photographer", role: "Photographer", quota: 2, filled: 2 }],
  },
];

describe("Zones overview", () => {
  it("lists all 5 zones", () => {
    expect(ZONES.map((zone) => zone.badge)).toEqual(["Z1", "Z2", "Z3", "Z4", "Z5"]);
  });
  it("sums open slots across a zone's roles", () => {
    // Usher is full (0 open) in the fixture — only Cleaner (5) contributes.
    expect(zoneSummary(z("z1-main"), groups, []).openSlots).toBe(5);
  });
  it("counts only who's already placed in that zone as its applicants", () => {
    const moved: MovedEntry[] = [
      {
        candidate: {
          id: "c1",
          staffId: "#1",
          nationality: "SA",
          name: "A",
          tier: "ready",
          score: 90,
          reason: "",
          scoredMinutesAgo: 1,
        },
        zone: "Zone 3",
        role: "Security",
        shift: "Evening",
        date: now,
      },
    ];
    expect(zoneSummary(z("z3-vip"), groups, moved).applicants).toHaveLength(1);
    expect(zoneSummary(z("z3-vip"), groups, []).applicants).toHaveLength(0);
  });
  it("marks a zone Full when all roles hit quota", () => {
    expect(zoneSummary(z("z4-media"), groups, []).full).toBe(true);
    expect(zoneSummary(z("z3-vip"), groups, []).full).toBe(false);
  });
  it("Zones Split into zones could act on sort first; zones with nothing to split sort last", () => {
    const joined: JoinedEntry[] = [
      {
        candidate: {
          id: "s1",
          staffId: "#1",
          nationality: "SA",
          name: "A",
          tier: "ready",
          score: 90,
          reason: "",
          scoredMinutesAgo: 1,
        },
        role: "Security",
        date: now,
      },
    ];
    // z3-vip has an open Security slot and someone waiting to fill it; z1-main and z4-media have nothing to split right now.
    expect(sortZones(ZONES, groups, joined)[0]?.id).toBe("z3-vip");
    expect(zoneSummary(z("z3-vip"), groups, [], joined).readyCount).toBe(1);
    expect(zoneSummary(z("z1-main"), groups, [], joined).readyCount).toBe(0);
  });
  it("keeps applicant totals in sync after Split into zones places someone", () => {
    const joined: JoinedEntry[] = [
      {
        candidate: {
          id: "c1",
          staffId: "#1",
          nationality: "SA",
          name: "A",
          tier: "ready",
          score: 90,
          reason: "",
          scoredMinutesAgo: 1,
        },
        role: "Security",
        date: now,
      },
    ];
    const r = splitIntoZones(groups, joined, now);
    const s = zoneSummary(z("z3-vip"), r.groups, r.placed);
    expect(s.openSlots).toBe(2); // Security has 1 left (2 - 1 placed) + Host's untouched 1
    expect(s.totalStaff).toBe(1);
    expect(s.applicants).toHaveLength(1);
  });
});
