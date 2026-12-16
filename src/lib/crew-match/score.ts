import { DEFAULT_WEIGHTS, type FactorId } from "@/lib/weights/weights";
import { LOW_SCORE, type Candidate, type Role, type ZoneGroup } from "./data";

/** Scores from this up are Ready. */
export const READY_SCORE = 75;
export type Band = "ready" | "review" | "low";

/** The three score bands, worded the same everywhere. */
export const BANDS: Record<Band, { label: string; range: string; help: string }> = {
  ready: {
    label: "Ready",
    range: `${READY_SCORE} and up`,
    help: "Strong match. Accept with confidence.",
  },
  review: {
    label: "Review",
    range: `${LOW_SCORE} to ${READY_SCORE - 1}`,
    help: "Could fit. Look at the details first.",
  },
  low: { label: "Low", range: `Under ${LOW_SCORE}`, help: "Weak match for this role." },
};

export const bandOf = (score: number): Band =>
  score >= READY_SCORE ? "ready" : score >= LOW_SCORE ? "review" : "low";

function hash(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0;
  // Ids are numbered in a row; mix the bits so neighbours don't get near-identical values.
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  h = Math.imul(h ^ (h >>> 12), 0x297a2d39);
  return (h ^ (h >>> 15)) >>> 0;
}
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
const SHIFT_CHOICES = ["Full Time", "Morning", "Evening"];

export interface ScoreFactors {
  /** Shown values. */
  attendance: number;
  rating: number;
  pastRole: number;
  pastEventType: number;
  /** Points per factor, whole numbers that add up to the score. */
  points: Record<FactorId, number>;
}

const FACTOR_IDS: FactorId[] = ["attendance", "rating", "pastRole", "pastEventType"];

/**
 * Mock values behind one score, stable per person. They follow the real rules (attendance out of
 * 100, rating out of 5, 10 or more past events give full marks), so the points add up to the score.
 */
export function scoreFactors(id: string, score: number): ScoreFactors {
  const h = hash(id);
  // Past events are worth 2.5 points each, up to 10 per factor.
  const events = clamp(
    Math.round(score / 5) - 1 + (h % 3),
    Math.max(0, Math.ceil((score - 50) / 2.5)),
    Math.max(0, Math.min(20, Math.floor((score - 7) / 2.5))),
  );
  const inRole = clamp(
    Math.ceil(events / 2) + ((h >>> 3) % 3) - 1,
    Math.max(0, events - 10),
    Math.min(10, events),
  );
  const inType = events - inRole;
  const rest = score - events * 2.5;
  const att = clamp(
    rest * (0.5 + ((h >>> 5) % 5) / 50),
    Math.max(0, rest - 25),
    Math.min(25, rest),
  );
  const attendance = Math.round(att * 4);
  const rating = clamp(Math.round(((rest - att) / 5) * 10) / 10, 0, 5);
  const raw = [attendance / 4, rating * 5, inRole * 2.5, inType * 2.5];
  const pts = raw.map(Math.floor);
  let spare = score - pts.reduce((a, b) => a + b, 0);
  for (const i of [0, 1, 2, 3].sort((a, b) => raw[b]! - pts[b]! - (raw[a]! - pts[a]!)))
    if (spare > 0 && pts[i]! < 25) {
      pts[i]!++;
      spare--;
    }
  const count = (n: number, salt: number) => (n === 10 ? 10 + ((h >>> salt) % 5) : n);
  return {
    attendance,
    rating,
    pastRole: count(inRole, 7),
    pastEventType: count(inType, 9),
    points: Object.fromEntries(FACTOR_IDS.map((f, i) => [f, pts[i]!])) as ScoreFactors["points"],
  };
}

const times = (n: number) => `${n} past ${n === 1 ? "event" : "events"}`;

/** "Why this score": one line per factor, with this person's value and points. */
export function scoreBreakdown(c: Candidate, role: string) {
  const f = scoreFactors(c.id, c.score ?? 0);
  const line = (id: FactorId, label: string, value: string) => ({
    id,
    label,
    value,
    points: f.points[id],
    max: DEFAULT_WEIGHTS[id],
  });
  return [
    line("attendance", "Attendance", `${f.attendance}%`),
    line("rating", "Rating", f.rating.toFixed(1)),
    line("pastRole", `Past events as ${role}`, String(f.pastRole)),
    line("pastEventType", "Past events of this type", String(f.pastEventType)),
  ];
}

/** Stable mock fields the manual tables show (request date, shift, hours, rating). */
export function applicantMeta(id: string, score?: number) {
  const h = hash(id);
  return {
    requestDate: `${(h % 27) + 1} ${["Jan", "Feb", "Mar"][h % 3]!} 2026`,
    shift: SHIFT_CHOICES[h % SHIFT_CHOICES.length]!,
    hours: 40 + (h % 12) * 10,
    rating: score != null ? scoreFactors(id, score).rating : 3 + (h % 3),
  };
}

/** One line for the name tooltip: "Chose Evening · 12 past events as Usher". */
export function whyPerson(c: Candidate, role: Role): string {
  const n = c.score != null ? scoreFactors(c.id, c.score).pastRole : 0;
  const { shift } = applicantMeta(c.id, c.score);
  return `Chose ${shift} · ${n === 0 ? `first event as ${role}` : `${times(n)} as ${role}`}`;
}

/** "Worked VIP Gate at 2 past events · chose Evening". */
export function whyZone(c: Candidate, zone: ZoneGroup): string {
  const h = hash(`${c.id}:${zone.id}`);
  const n = Math.min(1 + (h % 3), c.score != null ? scoreFactors(c.id, c.score).pastRole : 0);
  const { shift } = applicantMeta(c.id, c.score);
  return n === 0
    ? `${zone.area} has an open place for this role · chose ${shift}`
    : `Worked ${zone.area} at ${times(n)} · chose ${shift}`;
}

export type ContractStatus = "sent" | "accepted" | "declined" | "noReply";

/** Mock answer to a contract, stable per person. */
export function mockContract(id: string, manyDeclines: boolean): ContractStatus {
  const n = hash(`contract:${id}`) % 100;
  const [declined, accepted, noReply] = manyDeclines ? [35, 75, 88] : [8, 72, 86];
  return n < declined!
    ? "declined"
    : n < accepted!
      ? "accepted"
      : n < noReply!
        ? "noReply"
        : "sent";
}
