/** Fixed staffing roles used across the whole product. */
export const ROLES = [
  // Always first: every zone has exactly one.
  "Supervisor",
  "Traffic",
  "Usher",
  "Security",
  "Host",
  "Cleaner",
  "Photographer",
  "Guard",
] as const;
export type Role = (typeof ROLES)[number];

/** ready: strong match. review: worth a look. The AI scores and ranks; it never excludes anyone. */
export type Tier = "ready" | "review";

export interface Candidate {
  id: string;
  /** Display staff ID, e.g. "#114135". */
  staffId: string;
  name: string;
  nationality: string;
  tier: Tier;
  score?: number;
  reason: string;
  /** How long ago the matching engine scored this request, in whole minutes. */
  scoredMinutesAgo: number;
  /** Something to check before accepting (an expired permit, for example). Never blocks or hides them. */
  headsUp?: string;
  /** The shift they applied for. The AI only suggests them for a place in this shift. */
  shift?: string;
}

/** Who accepted someone, how and when. Kept with them wherever they move. */
export interface Accepted {
  by: string;
  /** ai: an AI suggestion the admin accepted. manual: the admin picked them. */
  via: "ai" | "manual";
  at: Date;
}
/** Goes along with a person between Joined and the zones. */
export interface Carried {
  accepted?: Accepted | undefined;
}
export const carried = (e: Carried): Carried => ({ accepted: e.accepted });

/** Who rejected or removed someone. Always a person. */
export type RejectionSource = "admin" | "superAdmin";
export const SOURCE_LABEL: Record<RejectionSource, string> = {
  admin: "Admin · Sara K.",
  superAdmin: "Super admin · Nora A.",
};
/** Mock logged-in role used for every new manual rejection. */
export const CURRENT_ROLE: RejectionSource = "superAdmin";
export const CURRENT_USER = "Nora A.";

export const acceptedLabel = (a: Accepted) => {
  const day = a.at.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  const time = a.at.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  return `${a.via === "ai" ? `Accepted by ${a.by} via AI suggestion` : `Accepted manually by ${a.by}`} · ${day}, ${time}`;
};

/**
 * A zone's staffing need for one role (quota) and how many are already placed there (filled).
 * No longer holds a review pool — candidates only land here once Split into zones assigns them.
 * Pending review happens one level up, in the event-wide PendingRoleGroup (see below).
 */
export interface RoleGroup {
  id: string;
  role: Role;
  /** The shift of this place, from Roles & Shifts. A zone can have one role in two shifts. */
  shift?: string | undefined;
  quota: number;
  filled: number;
}

/** The 4 shift types everywhere. Full is the full day. */
export const SHIFTS = ["Morning", "Evening", "Night", "Full"] as const;

/** A zone role's shift: its own, or the zone's when it has none. */
export const slotShift = (r: Pick<RoleGroup, "shift">, g: Pick<ZoneGroup, "shift">) =>
  r.shift ?? g.shift;
/** "Usher · Morning": the role and its shift, everywhere a zone role is named. */
export const roleShift = (role: string, shift?: string) => (shift ? `${role} · ${shift}` : role);

export interface ZoneGroup {
  id: string;
  zone: string;
  /** Short location label shown in Crew Match, e.g. "Main Entrance". */
  area: string;
  shift: string;
  roles: RoleGroup[];
}

/** Someone who has left Pending: joined into a zone, rejected (never joined), or removed after joining. */
export interface MovedEntry extends Carried {
  candidate: Candidate;
  /** Set once they're placed in a zone (Split into zones, or Remove's source entry). Absent for a Pending-stage rejection — there's no zone yet to attach. */
  zone?: string;
  role: string;
  shift?: string | undefined;
  date: Date;
  reason?: string;
  source?: RejectionSource;
  /** Set when an admin placed them into a different role than they applied for. */
  appliedRole?: Role;
}

/** The event-wide pool of applicants waiting on a role decision — no zone involved yet. */
export interface PendingRoleGroup {
  role: Role;
  /** Total open capacity for this role across every zone in the event. */
  quota: number;
  /** How many of that capacity are already spoken for (Joined-no-zone + zone-placed). */
  filled: number;
  candidates: Candidate[];
}

/** Accepted for a role, but not yet placed into a zone. Split into zones consumes this pool. */
export interface JoinedEntry extends Carried {
  candidate: Candidate;
  role: Role;
  date: Date;
  /** Set when the admin picked a shift while approving (Approve > Change role). */
  shift?: string | undefined;
  /** The admin chose to keep them in Joined without a zone: no more suggestions or warnings. */
  keptWithoutZone?: boolean | undefined;
}

/** The shift someone joined for: the one picked when accepting them, else the one they applied for. */
export const shiftOfEntry = (j: Pick<JoinedEntry, "shift" | "candidate">) =>
  j.shift ?? j.candidate.shift;
/** Whether a place in this shift suits them: their own shift, or any when it isn't known. */
export const fitsShift = (want: string | undefined, shift: string | undefined) =>
  !want || !shift || want === shift;

const role = (
  zoneId: string,
  r: Role,
  quota: number,
  candidates: Candidate[] = [],
  filled = 0,
): GenRole => ({
  id: `${zoneId}:${r}`,
  role: r,
  quota,
  filled,
  candidates,
});

/** Generation-time shape: same as RoleGroup/ZoneGroup plus the seed candidate list, before it's split into the role-level pending pool and the zone-level (candidate-less) staffing record. */
interface GenRole {
  id: string;
  role: Role;
  quota: number;
  filled: number;
  candidates: Candidate[];
}
interface GenZone {
  id: string;
  zone: string;
  area: string;
  shift: string;
  roles: GenRole[];
}

/** Small hand-written fixture (kept for tests); the app uses the expanded MOCK_* exports below. */
export const BASE_GROUPS: GenZone[] = [
  {
    id: "z1-main",
    zone: "Zone 1",
    area: "Main Entrance",
    shift: "Evening",
    roles: [
      // Usher's quota (3) is already fully met by people placed into this zone before this session —
      // the 4 Ready/Review people below are still waiting in the event-wide Usher pool for a zone to open up.
      role(
        "z1-main",
        "Usher",
        3,
        [
          {
            id: "c4",
            staffId: "#114135",
            nationality: "Saudi Arabia",
            name: "Faisal Al-Qahtani",
            tier: "ready",
            score: 93,
            reason:
              "94% attendance, 15 prior entrance shifts, crowd-control cert valid until Aug 2027",
            scoredMinutesAgo: 3,
          },
          {
            id: "c5",
            staffId: "#114142",
            nationality: "Saudi Arabia",
            name: "Reem Al-Dosari",
            tier: "ready",
            score: 90,
            reason:
              "Consistent on-time record, 7 main-entrance shifts this year, lives 4 km from venue",
            scoredMinutesAgo: 6,
          },
          {
            id: "c6",
            staffId: "#114158",
            nationality: "Saudi Arabia",
            name: "Omar Al-Zahrani",
            tier: "ready",
            score: 88,
            reason:
              "Rated 4.8 by last three supervisors, ticket-scanner trained, available full event",
            scoredMinutesAgo: 11,
          },
          {
            id: "c7",
            staffId: "#114163",
            nationality: "Saudi Arabia",
            name: "Lama Al-Otaibi",
            tier: "review",
            score: 68,
            reason:
              "Good ratings but two late arrivals last month, availability ends one day early",
            scoredMinutesAgo: 18,
          },
          {
            id: "c8",
            staffId: "#114171",
            nationality: "Saudi Arabia",
            name: "Khalid Al-Mutairi",
            tier: "review",
            score: 71,
            reason: "Good ratings but limited experience in this role",
            headsUp: "National ID expired before the event dates",
            scoredMinutesAgo: 26,
          },
        ],
        3,
      ),
      role("z1-main", "Cleaner", 5),
      // Supervisor's other zone (z4-media) already has one too — both zones are covered, so every
      // Supervisor applicant below is genuinely waiting until a new zone needs a supervisor.
      role(
        "z1-main",
        "Supervisor",
        1,
        [
          {
            id: "c14",
            staffId: "#114212",
            nationality: "Saudi Arabia",
            name: "Yazan Al-Harbi",
            tier: "ready",
            score: 95,
            reason: "12 years supervising large venues, zero incident reports, fluent in English",
            scoredMinutesAgo: 4,
          },
          {
            id: "c15",
            staffId: "#114219",
            nationality: "Saudi Arabia",
            name: "Lujain Al-Otaibi",
            tier: "ready",
            score: 92,
            reason: "Rated 4.9 by event managers, led teams of 20+, available full event",
            scoredMinutesAgo: 9,
          },
          {
            id: "c16",
            staffId: "#114226",
            nationality: "Saudi Arabia",
            name: "Saad Al-Ghamdi",
            tier: "ready",
            score: 90,
            reason: "8 prior supervisor shifts this year, strong incident-report record",
            scoredMinutesAgo: 13,
          },
          {
            id: "c17",
            staffId: "#114233",
            nationality: "Saudi Arabia",
            name: "Haya Al-Sulaiman",
            tier: "ready",
            score: 87,
            reason: "First-aid certified, bilingual, lives 5 km from venue",
            scoredMinutesAgo: 17,
          },
          {
            id: "c18",
            staffId: "#114240",
            nationality: "Saudi Arabia",
            name: "Bandar Al-Rashidi",
            tier: "ready",
            score: 84,
            reason: "Consistent attendance, trained new ushers at last 2 events",
            scoredMinutesAgo: 22,
          },
          {
            id: "c19",
            staffId: "#114247",
            nationality: "Saudi Arabia",
            name: "Alanoud Al-Mansour",
            tier: "ready",
            score: 79,
            reason: "Good standing, 3 prior festival-scale events, available evenings only",
            scoredMinutesAgo: 28,
          },
          {
            id: "c20",
            staffId: "#114254",
            nationality: "Saudi Arabia",
            name: "Fahad Al-Dossari",
            tier: "ready",
            score: 75,
            reason: "Reliable record, first time at this venue, radio-trained",
            scoredMinutesAgo: 34,
          },
          {
            id: "c21",
            staffId: "#114261",
            nationality: "Saudi Arabia",
            name: "Shahad Al-Qurashi",
            tier: "review",
            score: 65,
            reason: "Decent ratings but one no-show last quarter, needs closer review",
            scoredMinutesAgo: 19,
          },
          {
            id: "c22",
            staffId: "#114268",
            nationality: "Saudi Arabia",
            name: "Nasser Al-Amri",
            tier: "review",
            score: 61,
            reason: "New to supervisor roles, strong usher record, no incident history",
            scoredMinutesAgo: 25,
          },
          {
            id: "c23",
            staffId: "#114275",
            nationality: "Saudi Arabia",
            name: "Jawaher Al-Subaie",
            tier: "review",
            score: 57,
            reason: "Limited availability, certificates valid but expiring in 2 months",
            scoredMinutesAgo: 31,
          },
        ],
        1,
      ),
    ],
  },
  {
    id: "z2-logistics",
    zone: "Zone 2",
    area: "Loading Dock",
    shift: "Morning",
    roles: [
      role("z2-logistics", "Traffic", 2, [
        {
          id: "c24",
          staffId: "#114282",
          nationality: "Saudi Arabia",
          name: "Talal Al-Harbi",
          tier: "ready",
          score: 92,
          reason: "Strong attendance record, prior shifts in this role, certificates valid",
          scoredMinutesAgo: 7,
        },
        {
          id: "c25",
          staffId: "#114289",
          nationality: "Saudi Arabia",
          name: "Munira Al-Otaibi",
          tier: "ready",
          score: 88,
          reason: "Rated 4.7+ by recent supervisors, available full event",
          scoredMinutesAgo: 12,
        },
        {
          id: "c26",
          staffId: "#114296",
          nationality: "Egypt",
          name: "Karim Abdelaziz",
          tier: "review",
          score: 66,
          reason: "Good ratings but limited experience in this role",
          scoredMinutesAgo: 20,
        },
      ]),
      role("z2-logistics", "Guard", 2, [
        {
          id: "c27",
          staffId: "#114303",
          nationality: "Saudi Arabia",
          name: "Salem Al-Dossari",
          tier: "ready",
          score: 90,
          reason: "Lives close to venue, consistent on-time arrivals",
          scoredMinutesAgo: 9,
        },
        {
          id: "c28",
          staffId: "#114310",
          nationality: "Jordan",
          name: "Omar Nasser",
          tier: "ready",
          score: 85,
          reason: "Strong attendance record, prior shifts in this role, certificates valid",
          scoredMinutesAgo: 15,
        },
      ]),
    ],
  },
  {
    id: "z3-vip",
    zone: "Zone 3",
    area: "VIP Gate",
    shift: "Night",
    roles: [
      role("z3-vip", "Security", 2, [
        {
          id: "c1",
          staffId: "#114102",
          nationality: "Saudi Arabia",
          name: "Ahmed Al-Saud",
          tier: "ready",
          score: 96,
          reason:
            "96% attendance over 12 months, 9 prior VIP gate shifts, protocol cert valid until Mar 2027",
          scoredMinutesAgo: 2,
        },
        {
          id: "c2",
          staffId: "#114117",
          nationality: "Saudi Arabia",
          name: "Noura Al-Shammari",
          tier: "review",
          score: 74,
          reason:
            "Strong discipline (92%), no prior VIP-gate experience, nearest zone match by distance",
          scoredMinutesAgo: 4,
        },
        {
          id: "c3",
          staffId: "#114126",
          nationality: "Saudi Arabia",
          name: "Turki Al-Harbi",
          tier: "review",
          score: 82,
          reason: "Strong attendance record, prior shifts in this role",
          headsUp: "Protocol certificate expired 14 days ago",
          scoredMinutesAgo: 9,
        },
      ]),
      role("z3-vip", "Host", 1),
    ],
  },
  {
    id: "z4-media",
    zone: "Zone 4",
    area: "Media Pit",
    shift: "Night",
    roles: [
      // Photographer only exists in this one zone, and it's already full — anyone waiting here is stuck until a zone adds capacity.
      role(
        "z4-media",
        "Photographer",
        2,
        [
          {
            id: "c12",
            staffId: "#114203",
            nationality: "Saudi Arabia",
            name: "Nawaf Al-Rashid",
            tier: "ready",
            score: 89,
            reason: "Covered 6 past events, owns gear, portfolio includes 3 prior festivals",
            scoredMinutesAgo: 7,
          },
          {
            id: "c13",
            staffId: "#114210",
            nationality: "Saudi Arabia",
            name: "Rania Al-Fahad",
            tier: "review",
            score: 70,
            reason: "Strong portfolio, no prior festival-scale event experience",
            scoredMinutesAgo: 20,
          },
        ],
        2,
      ),
      role("z4-media", "Supervisor", 1, [], 1),
    ],
  },
  {
    id: "z5-food",
    zone: "Zone 5",
    area: "Food Court",
    shift: "Evening",
    roles: [
      role(
        "z5-food",
        "Cleaner",
        4,
        [
          {
            id: "c29",
            staffId: "#114317",
            nationality: "Saudi Arabia",
            name: "Noura Al-Qahtani",
            tier: "ready",
            score: 89,
            reason: "Rated 4.7+ by recent supervisors, available full event",
            scoredMinutesAgo: 6,
          },
          {
            id: "c30",
            staffId: "#114324",
            nationality: "Yemen",
            name: "Ahmed Saleh",
            tier: "ready",
            score: 84,
            reason: "Lives close to venue, consistent on-time arrivals",
            scoredMinutesAgo: 13,
          },
        ],
        1,
      ),
      role("z5-food", "Host", 2, [
        {
          id: "c31",
          staffId: "#114331",
          nationality: "Saudi Arabia",
          name: "Dana Al-Shehri",
          tier: "ready",
          score: 91,
          reason: "Strong attendance record, prior shifts in this role, certificates valid",
          scoredMinutesAgo: 4,
        },
        {
          id: "c32",
          staffId: "#114338",
          nationality: "Saudi Arabia",
          name: "Lina Al-Malki",
          tier: "ready",
          score: 87,
          reason: "Rated 4.7+ by recent supervisors, available full event",
          scoredMinutesAgo: 10,
        },
        {
          id: "c33",
          staffId: "#114345",
          nationality: "Egypt",
          name: "Mona Hassan",
          tier: "review",
          score: 63,
          reason: "New applicant, solid references, needs a closer look",
          scoredMinutesAgo: 18,
        },
      ]),
      role("z5-food", "Usher", 1, [
        {
          id: "c9",
          staffId: "#114184",
          nationality: "Saudi Arabia",
          name: "Yousef Al-Ghamdi",
          tier: "ready",
          score: 91,
          reason: "11 food-court shifts, food-safety cert valid until Jan 2027, 95% attendance",
          scoredMinutesAgo: 5,
        },
        {
          id: "c10",
          staffId: "#114190",
          nationality: "Saudi Arabia",
          name: "Hessa Al-Anazi",
          tier: "ready",
          score: 86,
          reason: "Guest-service rating 4.7, bilingual Arabic/English, lives 6 km from venue",
          scoredMinutesAgo: 8,
        },
        {
          id: "c11",
          staffId: "#114197",
          nationality: "Saudi Arabia",
          name: "Majed Al-Subaie",
          tier: "review",
          score: 72,
          reason: "Reliable record but only one prior festival shift, available evenings only",
          scoredMinutesAgo: 14,
        },
      ]),
    ],
  },
];

/** Extra roles per zone so every zone has 4 roles. */
const EXTRA_ROLES: Record<string, Role[]> = {
  "z1-main": ["Security"],
  "z2-logistics": ["Cleaner", "Security"],
  "z3-vip": ["Usher", "Guard"],
  "z4-media": ["Host", "Security"],
  "z5-food": ["Security"],
};
const FIRST =
  "Abdullah Sara Mohammed Maha Ali Dana Hamad Nouf Sultan Rawan Ibrahim Ghada Mansour Lina Waleed Asma Ziyad Hind Majid Reema Khalid Amal Saad Layla Fahad Mona Bandar Salma Yazeed Huda Nasser Areej Turki Jawaher Faris Shahad Hussam Latifa Rayan Abeer Omar Najla Talal Wafa Yousef Bayan Adel Joud Hatem Ruba Anas Lujain Marwan Danah Basil Raghad Nawaf Ohoud Ammar Deema Fawaz Hessa Jamal Kholoud Luay Maram Nabil Rahaf Sami Tahani Waad Zaid Haya Muath Sarah Ali-Reza Badr Nada Qusai Yara Hadi Lama".split(
    " ",
  );
const LAST =
  "Al-Harbi Al-Otaibi Al-Qahtani Al-Shehri Al-Malki Al-Zahrani Al-Juhani Al-Enezi Al-Balawi Al-Shammari Al-Dosari Al-Mutairi Al-Ghamdi Al-Rashidi Al-Subaie Al-Anazi Al-Tamimi Al-Amri Al-Khaldi Al-Yami Al-Sharif Al-Hazmi Al-Saleh Al-Faifi Al-Omari Al-Qarni Al-Sulami Al-Bishi Al-Asmari Al-Jaber Al-Ruwaili Al-Harthi Al-Qurashi Al-Mansour Al-Hamdan Al-Fahad Al-Sudairi Al-Thunayan Al-Rasheed Al-Muhanna Al-Ajmi Al-Kathiri Al-Hajri Al-Marri Al-Dossary Al-Nasser Al-Hussaini Al-Shahrani Al-Zahri Al-Bakr Al-Fifi Al-Hazmi Al-Jaber Al-Khatib Al-Muqbil Al-Nahdi Al-Omari Al-Qarni Al-Rajhi Al-Saadi Al-Thubaiti Al-Yami Al-Zubaidi Al-Baqami Al-Dawsari Al-Hajri Al-Kathiri Al-Mansouri Al-Nami Al-Ruwaili".split(
    " ",
  );
/** Every first and last name pair once, without the hand-written people's names. */
const NAMES: string[] = (() => {
  const taken = new Set([
    "Hassan Mahmoud",
    "Sara Haddad",
    ...BASE_GROUPS.flatMap((g) => g.roles.flatMap((r) => r.candidates.map((c) => c.name))),
  ]);
  return Array.from(
    { length: FIRST.length * LAST.length },
    (_, k) => `${FIRST[k % FIRST.length]} ${LAST[Math.floor(k / FIRST.length) % LAST.length]}`,
  ).filter((n) => !taken.has(n));
})();
/** Where each mock list starts taking names, so no two people ever share one. */
const JOINED_NAMES = 1800;
const NAT = ["Saudi Arabia", "Saudi Arabia", "Saudi Arabia", "Yemen", "Egypt", "Jordan"];
const REASONS: Record<Candidate["tier"], string[]> = {
  ready: [
    "Strong attendance record, prior shifts in this role, certificates valid",
    "Rated 4.7+ by recent supervisors, available full event",
    "Lives close to venue, consistent on-time arrivals",
  ],
  review: [
    "Good ratings but limited experience in this role",
    "One late arrival last month, availability ends early",
    "New applicant, solid references, needs a closer look",
  ],
};
/**
 * Something to check on a mock applicant: an expired certificate, or an expired ID or residency
 * permit by nationality. Never a certificate for someone whose score says theirs are valid.
 */
export const headsUpFor = (c: Pick<Candidate, "nationality" | "reason">, n: number) =>
  n % 2 && !c.reason.includes("certificates valid")
    ? "Required certificate expired"
    : c.nationality === "Saudi Arabia"
      ? "National ID expired before the event dates"
      : "Residency permit (Iqama) expired before the event dates";
/**
 * Places per role and zone, at a real event's size: Usher 100, Security 80, Host 60, Cleaner 50,
 * Guard 50, Traffic 40, Photographer 10, and one supervisor per zone.
 */
const QUOTA: Record<string, Partial<Record<Role, number>>> = {
  // Two roles per zone (plus its supervisor), 150 places each (Zone 1's Ushers: 150 a shift), so
  // every role and shift in every zone has 60+ open places in every flow: the AI suggests 50 and
  // "Suggest next" has more to give, by zone, by role and in Joined's split.
  "z1-main": { Usher: 300, Security: 150 },
  // Traffic: 150 places, 30 filled, so 120 open by zone: batches of 50, 50 and 20.
  "z2-logistics": { Traffic: 150, Cleaner: 150 },
  "z3-vip": { Guard: 150, Host: 150 },
  "z4-media": { Photographer: 150, Security: 150 },
  "z5-food": { Usher: 150, Cleaner: 150 },
};
/** Roles a zone needs in two shifts: Zone 1 has Ushers in the morning and in the evening. */
const SPLIT_SHIFTS: Record<string, Partial<Record<Role, [string, string]>>> = {
  "z1-main": { Usher: ["Morning", "Evening"] },
};
/**
 * One applicant per place: with a fifth of the places already filled, that leaves enough for
 * every open place plus spares, so rejected people can be replaced by "Suggest next".
 */
const APPLIED_PER_PLACE = 1;

function expand(base: GenZone[]): GenZone[] {
  const groups = base.map((g) => ({
    ...g,
    roles: [
      ...g.roles.map((r) => ({ ...r })),
      ...(EXTRA_ROLES[g.id] ?? []).map((r) => role(g.id, r, 0)),
    ].filter((r, i, all) => all.findIndex((x) => x.role === r.role) === i),
  }));
  for (const g of groups)
    for (const r of g.roles) {
      // A role the zone has no places for keeps its applicants for the event, but no places.
      r.quota = r.role === "Supervisor" ? 1 : (QUOTA[g.id]?.[r.role] ?? 0);
      r.filled = Math.min(r.filled, r.quota);
    }
  // Every zone has one supervisor place, listed before the other roles.
  for (const g of groups) {
    if (!g.roles.some((r) => r.role === "Supervisor")) g.roles.push(role(g.id, "Supervisor", 1));
    g.roles.sort((a, b) => ROLES.indexOf(a.role) - ROLES.indexOf(b.role));
  }
  // Supervisors apply for the whole event: about four for each zone.
  const all = groups.flatMap((g) => g.roles);
  let i = 0;
  for (const r of all) {
    const want = r.role === "Supervisor" ? 4 : Math.ceil(r.quota * APPLIED_PER_PLACE);
    while (r.candidates.length < want) {
      const flagged = i % 7 === 6;
      const t = flagged || i % 3 === 2 ? "review" : "ready";
      const nationality = NAT[i % NAT.length]!;
      const reason = REASONS[t][i % 3]!;
      const score =
        t === "ready" ? 80 + ((i * 7) % 18) : flagged ? 40 + ((i * 3) % 40) : 55 + ((i * 5) % 20);
      r.candidates = [
        ...r.candidates,
        {
          id: `g${i}`,
          staffId: `#${115000 + i * 7}`,
          nationality,
          name: NAMES[i % NAMES.length]!,
          tier: t,
          score,
          reason,
          ...(flagged ? { headsUp: headsUpFor({ nationality, reason }, i) } : {}),
          scoredMinutesAgo: 1 + ((i * 11) % 240),
        },
      ];
      i++;
    }
    r.candidates.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
  }
  return groups;
}

const EXPANDED: GenZone[] = expand(BASE_GROUPS);

/** Zone staffing needs and already-zoned headcount — no pending review pool anymore (see PENDING_BY_ROLE below). */
export const MOCK_GROUPS: ZoneGroup[] = EXPANDED.map((z) => ({
  id: z.id,
  zone: z.zone,
  area: z.area,
  shift: z.shift,
  roles: z.roles.flatMap((r): RoleGroup[] => {
    if (r.quota === 0) return [];
    const base = { id: r.id, role: r.role, shift: z.shift, quota: r.quota, filled: r.filled };
    const split = SPLIT_SHIFTS[z.id]?.[r.role];
    if (!split) return [base];
    // One role in two shifts: the places are shared out between them.
    const half = Math.ceil(r.quota / 2);
    const firstFilled = Math.ceil(r.filled / 2);
    return [
      { ...base, shift: split[0], quota: half, filled: Math.min(firstFilled, half) },
      {
        ...base,
        id: `${r.id}:${split[1]}`,
        shift: split[1],
        quota: r.quota - half,
        filled: Math.min(r.filled - firstFilled, r.quota - half),
      },
    ];
  }),
}));

/** A role's places in each shift across the event, in shift order. */
export function placesByShift(groups: ZoneGroup[], role: string, open = false) {
  const by = new Map<string, number>();
  for (const g of groups)
    for (const r of g.roles)
      if (r.role === role) {
        const sh = slotShift(r, g);
        by.set(sh, (by.get(sh) ?? 0) + (open ? openSlots(r) : r.quota));
      }
  return [...by]
    .sort((a, b) => shiftOrder(a[0]) - shiftOrder(b[0]))
    .map(([shift, places]) => ({ shift, places }));
}
const shiftOrder = (s: string) => {
  const i = (SHIFTS as readonly string[]).indexOf(s);
  return i < 0 ? 99 : i;
};

/**
 * Hands out n people over shifts in proportion to their places, mixed evenly (the best scores go
 * to every shift). With no places at all, everyone takes the first shift type.
 */
export function spreadShifts(n: number, slots: { shift: string; places: number }[]): string[] {
  const live = slots.filter((x) => x.places > 0);
  if (live.length === 0) return Array.from({ length: n }, () => slots[0]?.shift ?? SHIFTS[0]);
  const given = live.map(() => 0);
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    let k = 0;
    for (let j = 1; j < live.length; j++)
      if (given[j]! / live[j]!.places < given[k]! / live[k]!.places) k = j;
    given[k]! += 1;
    out.push(live[k]!.shift);
  }
  return out;
}

/**
 * Event-wide Pending pool, one group per role: every applicant who applied for that role,
 * across every zone, merged together — applicants apply to the event for a role, never to a
 * specific zone. `quota` is the role's total open capacity across all zones; `filled` is how much
 * of it is already spoken for (people already zone-placed before this session, from MOCK_GROUPS).
 */
export const MOCK_PENDING: PendingRoleGroup[] = ROLES.map((r) => {
  const ranked = EXPANDED.flatMap((z) =>
    z.roles.filter((x) => x.role === r).flatMap((x) => x.candidates),
  )
    .sort((a, b) => (b.score ?? 0) - (a.score ?? 0))
    // The weakest two of each role are clear misfits, so every role has someone under 40.
    .map((c, i, all) =>
      i >= all.length - 2 && c.tier === "review"
        ? {
            ...c,
            score: 38 - (i % 5) - (i - all.length + 2) * 7,
            reason: "Low attendance and little experience in this role",
          }
        : c,
    );
  // Everyone applied for one shift of the role, as many per shift as it has places.
  const shifts = spreadShifts(ranked.length, placesByShift(MOCK_GROUPS, r));
  const candidates = ranked.map((c, i) => ({ ...c, shift: shifts[i]! }));
  const quota = EXPANDED.reduce(
    (n, z) => n + z.roles.filter((x) => x.role === r).reduce((m, x) => m + x.quota, 0),
    0,
  );
  const filled = EXPANDED.reduce(
    (n, z) => n + z.roles.filter((x) => x.role === r).reduce((m, x) => m + x.filled, 0),
    0,
  );
  return { role: r, quota, filled, candidates };
}).filter((g) => g.quota > 0 || g.candidates.length > 0);

/** Scores under this show in red. "Reject by score" starts on it. */
export const LOW_SCORE = 40;
export const scoredBelow = (people: Candidate[], score: number) =>
  people.filter((c) => c.score != null && c.score < score);
export const isLowScore = (c: Candidate) => c.score != null && c.score < LOW_SCORE;

/** Earlier manual rejections so the Rejected tab starts with a mix of sources. */
export const MOCK_REJECTED: MovedEntry[] = [
  {
    candidate: {
      id: "r1",
      staffId: "#114089",
      nationality: "Egypt",
      name: "Hassan Mahmoud",
      tier: "review",
      score: 61,
      reason: "",
      scoredMinutesAgo: 95,
    },
    role: "Usher",
    date: new Date("2026-11-15T10:20:00Z"),
    reason: "Declined two shift confirmations",
    source: "admin",
  },
  {
    candidate: {
      id: "r2",
      staffId: "#114095",
      nationality: "Jordan",
      name: "Sara Haddad",
      tier: "review",
      score: 58,
      reason: "",
      scoredMinutesAgo: 140,
    },
    role: "Security",
    date: new Date("2026-11-15T12:05:00Z"),
    reason: "No VIP clearance on file",
    source: "superAdmin",
  },
];

/** Crew removed after joining, so the Removed tab has rows as in Figma. */
export const MOCK_REMOVED: MovedEntry[] = [
  {
    candidate: {
      id: "x1",
      staffId: "#223344",
      nationality: "Saudi Arabia",
      name: "Layla Ahmed Al-Mutairi",
      tier: "review",
      score: 72,
      reason: "",
      scoredMinutesAgo: 300,
    },
    zone: "Zone 2",
    role: "Usher",
    date: new Date("2026-11-22T09:00:00Z"),
    reason: "Unpaid balance from a past event",
    source: "admin",
  },
  {
    candidate: {
      id: "x2",
      staffId: "#223351",
      nationality: "Egypt",
      name: "Omar Fathy",
      tier: "review",
      score: 66,
      reason: "",
      scoredMinutesAgo: 320,
    },
    zone: "Zone 1",
    role: "Security",
    date: new Date("2026-11-23T14:30:00Z"),
    reason: "No-show on day 1",
    source: "admin",
  },
];

/** Joined crew without a zone who still wait for one: not those the admin kept without a zone. */
export const waitingForZone = (joined: JoinedEntry[]) => joined.filter((j) => !j.keptWithoutZone);

export const openSlots = (r: RoleGroup) => Math.max(r.quota - r.filled, 0);
export const zoneOpen = (g: ZoneGroup) => g.roles.reduce((n, r) => n + openSlots(r), 0);
export const zoneQuota = (g: ZoneGroup) => g.roles.reduce((n, r) => n + r.quota, 0);
export const zoneFilled = (g: ZoneGroup) =>
  g.roles.reduce((n, r) => n + Math.min(r.filled, r.quota), 0);
/** A zone is Full once every role has hit its quota. */
export const isZoneFull = (g: ZoneGroup) =>
  g.roles.length > 0 && g.roles.every((r) => r.filled >= r.quota);

/** Total open zone capacity for a role right now, across every zone — whether "Also assign zones now" can do anything. */
export const zoneOpenForRole = (groups: ZoneGroup[], role: Role) =>
  groups.reduce(
    (n, g) => n + g.roles.filter((r) => r.role === role).reduce((m, r) => m + openSlots(r), 0),
    0,
  );

/** Whether new people can still be placed into this zone's role. */
export const canPlaceInto = (r: RoleGroup) => openSlots(r) > 0;

/** This role's remaining open capacity across the whole event (Pending stage, no zone yet). */
export const pendingOpen = (pg: PendingRoleGroup) => Math.max(pg.quota - pg.filled, 0);

/**
 * Refresh each role's `filled`: places taken in the zones, plus joined people still waiting for one.
 * Someone kept without a zone takes no place.
 */
export const countFilled = (
  pending: PendingRoleGroup[],
  groups: ZoneGroup[],
  joined: JoinedEntry[],
): PendingRoleGroup[] =>
  pending.map((pg) => ({
    ...pg,
    filled:
      groups.reduce(
        (n, g) => n + g.roles.filter((r) => r.role === pg.role).reduce((m, r) => m + r.filled, 0),
        0,
      ) + joined.filter((j) => j.role === pg.role && !j.keptWithoutZone).length,
  }));

/** Best score first. */
export const byScore = (a: Candidate, b: Candidate) => (b.score ?? 0) - (a.score ?? 0);

/** Who the AI suggested when it last ran: person id → the zone role id (by zone), the zone id (Joined) or the role. */
export type Plan = ReadonlyMap<string, string>;

/** Exactly as many people as each role still needs, best score first. */
export const suggestForRoles = (pending: PendingRoleGroup[]): Plan =>
  new Map(
    pending.flatMap((pg) =>
      [...pg.candidates]
        .sort(byScore)
        .slice(0, pendingOpen(pg))
        .map((c) => [c.id, pg.role] as const),
    ),
  );

/**
 * The per-role view of a plan. Someone who leaves is never replaced by the next in line: their
 * place stays open until the AI runs again. Everyone not suggested is unassigned.
 */
export function pendingByRole(pending: PendingRoleGroup[], plan: Plan) {
  const roles: PendingRoleGroup[] = [];
  const unassigned: PendingPlan["unassigned"] = [];
  for (const pg of pending) {
    const ranked = [...pg.candidates].sort(byScore);
    const suggested = ranked.filter((c) => plan.has(c.id)).slice(0, pendingOpen(pg));
    const rest = ranked.filter((c) => !suggested.includes(c));
    roles.push({ ...pg, candidates: suggested });
    if (rest.length > 0) unassigned.push({ role: pg.role, candidates: rest });
  }
  return { roles, unassigned };
}

/** One role in one shift across the whole event: what the by-role view lists. */
export interface RoleShiftGroup {
  /** "Usher·Morning": the plan's name for it. */
  key: string;
  role: Role;
  shift: string;
  quota: number;
  /** Places taken in the zones, plus crew who joined for it and wait for a zone. */
  filled: number;
  candidates: Candidate[];
}
export const roleShiftKey = (role: string, shift: string) => `${role}·${shift}`;

/** Every role in every shift the zones use, with its places across the event. */
export function roleShiftPlaces(groups: ZoneGroup[], joined: JoinedEntry[]): RoleShiftGroup[] {
  return ROLES.flatMap((r) => {
    const shifts = placesByShift(groups, r);
    return shifts.map(({ shift, places }, i) => {
      const inZones = groups.reduce(
        (n, g) =>
          n +
          g.roles
            .filter((x) => x.role === r && slotShift(x, g) === shift)
            .reduce((m, x) => m + x.filled, 0),
        0,
      );
      const waiting = joined.filter((j) => {
        if (j.keptWithoutZone || j.role !== r) return false;
        const sh = shiftOfEntry(j);
        // Not known, or a shift the zones don't use: they count in the role's first shift.
        return sh === shift || (i === 0 && !shifts.some((x) => x.shift === sh));
      }).length;
      return {
        key: roleShiftKey(r, shift),
        role: r,
        shift,
        quota: places,
        filled: inZones + waiting,
        candidates: [],
      };
    });
  });
}

/**
 * The by-role view, one group per role and shift: each gets at most the places it still has, best
 * score first, and only people who applied for that shift. Everyone else has no matching role.
 * With a plan, people stay where it put them, and a place someone left stays open.
 */
export function pendingByRoleShift(
  pending: PendingRoleGroup[],
  groups: ZoneGroup[],
  joined: JoinedEntry[],
  plan?: Plan,
) {
  const roles = roleShiftPlaces(groups, joined);
  const unassigned: PendingPlan["unassigned"] = [];
  const open = (x: RoleShiftGroup) => x.quota - x.filled - x.candidates.length;
  for (const pg of pending) {
    const mine = roles.filter((x) => x.role === pg.role);
    const rest: Candidate[] = [];
    for (const c of [...pg.candidates].sort(byScore)) {
      const to = mine
        .filter(
          (x) => open(x) > 0 && fitsShift(c.shift, x.shift) && (!plan || plan.get(c.id) === x.key),
        )
        .sort((a, b) => open(b) - open(a))[0];
      if (to) to.candidates.push(c);
      else rest.push(c);
    }
    if (rest.length > 0) unassigned.push({ role: pg.role, candidates: rest });
  }
  return { roles, unassigned };
}

export const suggestForRoleShifts = (
  pending: PendingRoleGroup[],
  groups: ZoneGroup[],
  joined: JoinedEntry[],
): Plan =>
  new Map(
    pendingByRoleShift(pending, groups, joined).roles.flatMap((x) =>
      x.candidates.map((c) => [c.id, x.key] as const),
    ),
  );

/**
 * Suggest by role (R.S#4): accept candidates into a role — they join with no zone yet.
 * Capped at the role's remaining open capacity; anyone beyond it stays in Pending.
 */
export function acceptByRole(
  pending: PendingRoleGroup[],
  ids: string[],
  now: Date,
): { pending: PendingRoleGroup[]; joined: JoinedEntry[] } {
  const joined: JoinedEntry[] = [];
  const next = pending.map((pg) => {
    let room = pendingOpen(pg);
    const taken = new Set<string>();
    for (const c of pg.candidates) {
      if (room > 0 && ids.includes(c.id)) {
        taken.add(c.id);
        room--;
        joined.push({ candidate: c, role: pg.role, date: now });
      }
    }
    return taken.size
      ? {
          ...pg,
          filled: pg.filled + taken.size,
          candidates: pg.candidates.filter((c) => !taken.has(c.id)),
        }
      : pg;
  });
  return { pending: next, joined };
}

/** Reject a Pending candidate (never joined); the role's open capacity is untouched. */
export function rejectPendingCandidate(
  pending: PendingRoleGroup[],
  id: string,
  reason: string,
  now: Date,
): { pending: PendingRoleGroup[]; moved: MovedEntry[] } {
  const moved: MovedEntry[] = [];
  const next = pending.map((pg) => {
    const c = pg.candidates.find((x) => x.id === id);
    if (!c) return pg;
    moved.push({ candidate: c, role: pg.role, date: now, reason, source: CURRENT_ROLE });
    return { ...pg, candidates: pg.candidates.filter((x) => x.id !== id) };
  });
  return { pending: next, moved };
}

/**
 * Split into zones (R.S#6.5): take Joined applicants who don't have a zone yet and place them,
 * best score first, into the zone with the most open places left for their role (ties go to zones
 * in listed order) — this naturally covers Supervisor too: a zone "needs a supervisor" exactly when
 * its Supervisor role-group isn't full yet. Additive only — never touches anyone already zone-placed,
 * so it's safe to re-run anytime (a new zone added, more people joined since the last run, etc.):
 * each run only consumes the current Joined-no-zone pool and the zones' current open capacity.
 */
export function splitIntoZones(
  groups: ZoneGroup[],
  joined: JoinedEntry[],
  now: Date,
  onlyRole?: Role,
): { groups: ZoneGroup[]; joined: JoinedEntry[]; placed: MovedEntry[] } {
  const nextGroups = groups.map((g) => ({ ...g, roles: g.roles.map((r) => ({ ...r })) }));
  const remaining: JoinedEntry[] = [];
  const placed: MovedEntry[] = [];
  const byRole = new Map<Role, JoinedEntry[]>();
  for (const entry of joined) {
    if (entry.keptWithoutZone || (onlyRole && entry.role !== onlyRole)) {
      remaining.push(entry);
      continue;
    }
    byRole.set(entry.role, [...(byRole.get(entry.role) ?? []), entry]);
  }
  for (const [r, entries] of byRole) {
    const pool = [...entries].sort(
      (a, b) =>
        (b.candidate.score ?? 0) - (a.candidate.score ?? 0) ||
        b.candidate.scoredMinutesAgo - a.candidate.scoredMinutesAgo,
    );
    for (const entry of pool) {
      // Every place for the role in their shift, in every zone: the one with the most room wins.
      const want = shiftOfEntry(entry);
      const target = nextGroups
        .flatMap((g) => g.roles.filter((x) => x.role === r).map((role) => ({ g, role })))
        .filter((x) => openSlots(x.role) > 0 && fitsShift(want, slotShift(x.role, x.g)))
        .sort((a, b) => openSlots(b.role) - openSlots(a.role))[0];
      if (!target) {
        remaining.push(entry);
        continue;
      }
      target.role.filled += 1;
      placed.push({
        candidate: entry.candidate,
        zone: target.g.zone,
        role: r,
        shift: slotShift(target.role, target.g),
        date: now,
        ...carried(entry),
      });
    }
  }
  return { groups: nextGroups, joined: remaining, placed };
}

/** Take a placed person off the roster: they move to Removed, and that zone role's slot reopens. */
export function removePlaced(
  placed: MovedEntry[],
  removed: MovedEntry[],
  groups: ZoneGroup[],
  id: string,
  reason: string,
  now: Date,
): { placed: MovedEntry[]; removed: MovedEntry[]; groups: ZoneGroup[] } {
  const target = placed.find((m) => m.candidate.id === id);
  if (!target) return { placed, removed, groups };
  return {
    placed: placed.filter((m) => m.candidate.id !== id),
    removed: [{ ...target, reason, date: now }, ...removed],
    groups: groups.map((g) =>
      g.zone !== target.zone
        ? g
        : {
            ...g,
            roles: g.roles.map((r) =>
              r.id === slotOf(g, target.role, target.shift)?.id
                ? { ...r, filled: Math.max(r.filled - 1, 0) }
                : r,
            ),
          },
    ),
  };
}

export function initials(name: string): string {
  return name
    .split(/[\s-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("");
}

/** Plain-English label for when the matching engine last scored a request. */
export function formatScoredAgo(minutes: number): string {
  if (minutes < 1) return "Scored just now";
  if (minutes < 60) return `Scored ${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Scored ${hours} hr ago`;
  const days = Math.floor(hours / 24);
  return `Scored ${days} ${days === 1 ? "day" : "days"} ago`;
}

export interface ZonePendingRole {
  /** The zone role's id: a role in two shifts is two of these. */
  id: string;
  role: Role;
  shift: string;
  /** This zone's need for the role, and how many it already has. */
  quota: number;
  filled: number;
  candidates: Candidate[];
}
export interface ZonePending {
  group: ZoneGroup;
  roles: ZonePendingRole[];
}

export interface PendingPlan {
  zones: ZonePending[];
  /** Applicants no zone has a place for, by role, best score first. */
  unassigned: { role: Role; candidates: Candidate[] }[];
}

/**
 * AI "Pick and place them in zones" preview. Every zone role gets at most the number of people it
 * still needs, and every role at most what it still needs event-wide: best score first, each to the zone with the most open places left for the role.
 * Everyone else is unassigned. With a plan, people stay in the zone it picked for them, and a
 * place someone left stays open.
 */
export function pendingByZone(
  groups: ZoneGroup[],
  pending: PendingRoleGroup[],
  plan?: Plan,
): PendingPlan {
  const zones: ZonePending[] = groups.map((g) => ({
    group: g,
    roles: g.roles.map((r) => ({
      id: r.id,
      role: r.role,
      shift: slotShift(r, g),
      quota: r.quota,
      filled: r.filled,
      candidates: [],
    })),
  }));
  const unassigned: PendingPlan["unassigned"] = [];
  for (const pg of pending) {
    const open = (r: ZonePendingRole) => r.quota - r.filled - r.candidates.length;
    const slots = zones.flatMap((z) =>
      z.roles.filter((r) => r.role === pg.role).map((r) => ({ id: z.group.id, r })),
    );
    const rest: Candidate[] = [];
    // By zone, each zone role gets exactly what it still needs: quota minus the crew already in it.
    // Crew waiting in Joined without a zone are placed by Split into zones, not counted here.
    let room = Infinity;
    for (const c of [...pg.candidates].sort(byScore)) {
      const target =
        room > 0 &&
        slots
          .filter(
            (s) =>
              open(s.r) > 0 &&
              fitsShift(c.shift, s.r.shift) &&
              (!plan || plan.get(c.id) === s.r.id),
          )
          .sort((a, b) => open(b.r) - open(a.r))[0];
      if (target) {
        target.r.candidates.push(c);
        room--;
      } else rest.push(c);
    }
    if (rest.length > 0) unassigned.push({ role: pg.role, candidates: rest });
  }
  return { zones, unassigned };
}

export const suggestForZones = (groups: ZoneGroup[], pending: PendingRoleGroup[]): Plan =>
  new Map(
    pendingByZone(groups, pending).zones.flatMap((z) =>
      // Each person to a zone role (one role in two shifts is two places).
      z.roles.flatMap((r) => r.candidates.map((c) => [c.id, r.id] as const)),
    ),
  );

/** The same for people who joined without a zone (the Joined tab's split). */
export const suggestForJoined = (groups: ZoneGroup[], joined: JoinedEntry[]): Plan =>
  new Map(
    splitIntoZones(groups, joined, new Date()).placed.map(
      (p) => [p.candidate.id, groups.find((g) => g.zone === p.zone)!.id] as const,
    ),
  );

/** Splits joined people by the plan: who goes where, and who has no place. */
export function joinedByZone(groups: ZoneGroup[], joined: JoinedEntry[], plan: Plan) {
  const placed: { entry: JoinedEntry; groupId: string }[] = [];
  const left: JoinedEntry[] = [];
  for (const entry of [...joined].sort((a, b) => byScore(a.candidate, b.candidate))) {
    const groupId = plan.get(entry.candidate.id);
    const g = groups.find((x) => x.id === groupId);
    const want = shiftOfEntry(entry);
    const room = (g?.roles ?? [])
      .filter((x) => x.role === entry.role && fitsShift(want, slotShift(x, g!)))
      .reduce((n, x) => n + openSlots(x), 0);
    const taken = placed.filter(
      (p) => p.groupId === groupId && p.entry.role === entry.role && shiftOfEntry(p.entry) === want,
    ).length;
    if (groupId && room > taken) placed.push({ entry, groupId });
    else left.push(entry);
  }
  return { placed, left };
}

/**
 * The one-zone event: every event has at least one zone, and here every role sits
 * under that single zone. Needs and filled counts are the five-zone event's totals per role.
 */
export const ONE_ZONE_GROUPS: ZoneGroup[] = [
  {
    id: "z-one",
    zone: "Zone 1",
    area: "Main Venue",
    shift: "Morning",
    roles: ROLES.flatMap((r): RoleGroup[] => {
      const all = MOCK_GROUPS.flatMap((g) =>
        g.roles.filter((x) => x.role === r).map((x) => ({ shift: slotShift(x, g), x })),
      );
      // One supervisor per zone, so this zone needs just one, in the first shift.
      const shifts = placesByShift(MOCK_GROUPS, r).map((p) => p.shift);
      return (r === "Supervisor" ? shifts.slice(0, 1) : shifts).map((shift, i) => {
        const here = all.filter((a) => a.shift === shift);
        const sum = (k: "quota" | "filled") => here.reduce((n, a) => n + a.x[k], 0);
        return {
          id: i === 0 ? `z-one:${r}` : `z-one:${r}:${shift}`,
          role: r,
          shift,
          quota: r === "Supervisor" ? 1 : sum("quota"),
          filled: Math.min(r === "Supervisor" ? 1 : Infinity, sum("filled")),
        };
      });
    }).filter((r) => r.quota > 0),
  },
];

export interface OverCapacity {
  total: number;
  /** Roles with more joined people than places across all zones, biggest problem first. */
  roles: { role: string; over: number }[];
  /** Who the extra people are: those left without a place, then whoever overfills a zone. */
  ids: Set<string>;
}

/** Joined people the zones can't hold, per role, across the whole event. */
export function overCapacity(
  groups: ZoneGroup[],
  joined: JoinedEntry[],
  placed: MovedEntry[],
): OverCapacity {
  const waiting = joined.filter((j) => !j.keptWithoutZone);
  const left = splitIntoZones(groups, waiting, new Date()).joined;
  const ids = new Set<string>();
  const roles: OverCapacity["roles"] = [];
  for (const r of new Set([...waiting, ...placed].map((x) => x.role))) {
    const slots = groups.flatMap((g) => g.roles.filter((x) => x.role === r));
    const over =
      waiting.filter((j) => j.role === r).length +
      slots.reduce((n, x) => n + x.filled - x.quota, 0);
    if (over <= 0) continue;
    roles.push({ role: r, over });
    const overfills = (m: MovedEntry) =>
      groups.some(
        (g) => g.zone === m.zone && g.roles.some((x) => x.role === r && x.filled > x.quota),
      );
    [...left.filter((j) => j.role === r), ...placed.filter((m) => m.role === r && overfills(m))]
      .slice(0, over)
      .forEach((x) => ids.add(x.candidate.id));
  }
  roles.sort((a, b) => b.over - a.over);
  return { total: roles.reduce((n, r) => n + r.over, 0), roles, ids };
}

/** Mock people who already joined, so many per role. */
export const joinedCrew = (counts: [Role, number, string?][]): JoinedEntry[] =>
  counts
    .flatMap(([r, n, sh]) => Array.from({ length: n }, () => [r, sh] as const))
    .map(([r, sh], i) => ({
      role: r,
      date: new Date(Date.UTC(2026, 10, 10 + (i % 6), 9)),
      accepted: {
        by: "Sara K.",
        via: i % 3 === 2 ? "manual" : "ai",
        at: new Date(Date.UTC(2026, 10, 10 + (i % 6), 6 + (i % 8), (i * 13) % 60)),
      },
      candidate: {
        id: `j${i}`,
        staffId: `#${140000 + i * 13}`,
        nationality: NAT[(i * 2) % NAT.length]!,
        name: NAMES[(JOINED_NAMES + i) % NAMES.length]!,
        tier: i % 4 === 3 ? "review" : "ready",
        // Every eighth person joined with a score under 40, for example through a manual approve.
        score: i % 8 === 7 ? 31 + (i % 7) : i % 4 === 3 ? 58 + (i % 16) : 97 - (i % 16),
        reason: REASONS[i % 4 === 3 ? "review" : "ready"][i % 3]!,
        scoredMinutesAgo: 1440 + i * 35,
        ...(sh ? { shift: sh } : {}),
      },
    }));

/**
 * Reshuffle: the same people trade zones within their role. Every zone keeps its number of people
 * per role. Each round moves them a third of the way along, so whole zones change, not one person.
 */
export function shuffleZones(
  plan: Plan,
  roleOf: (id: string) => string | undefined,
  round: number,
): Plan {
  const byRole = new Map<string | undefined, string[]>();
  for (const id of plan.keys()) byRole.set(roleOf(id), [...(byRole.get(roleOf(id)) ?? []), id]);
  const next = new Map(plan);
  for (const ids of byRole.values()) {
    const by = round * Math.max(1, Math.floor(ids.length / 3));
    ids.forEach((id, i) => next.set(id, plan.get(ids[(i + by) % ids.length]!)!));
  }
  return next;
}

export const samePlan = (a: Plan, b: Plan) =>
  a.size === b.size && [...a].every(([id, to]) => b.get(id) === to);

/**
 * The zone place someone in this role and shift takes: the one with their shift, or else the
 * first of the role with room, or else the first of the role.
 */
export function slotOf(g: ZoneGroup, role: string, shift?: string): RoleGroup | undefined {
  const all = g.roles.filter((r) => r.role === role);
  return (
    all.find((r) => shift !== undefined && slotShift(r, g) === shift) ??
    all.find((r) => openSlots(r) > 0) ??
    all[0]
  );
}
