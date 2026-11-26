/** Matching Settings Management — R.S#3.1–3.3 of the "AI Smart Matching RS". */

export type FactorId = "attendance" | "rating" | "pastRole" | "pastEventType";
export type Weights = Record<FactorId, number>;

export interface FactorDef {
  id: FactorId;
  label: string;
  hint: string;
}

/** The 4 factors the score is built from (R.S#6.2) — fixed rules, no ML/LLM. */
export const FACTORS: FactorDef[] = [
  { id: "attendance", label: "Attendance", hint: "Shift days checked in (plus excused absences) ÷ shift days assigned, over the last 12 months, across all companies" },
  { id: "rating", label: "Rating", hint: "The applicant's overall rating (1–5) × 20" },
  { id: "pastRole", label: "Past events in the same role", hint: "Ended events, across all companies, where the applicant was Joined in this role — 10+ events = full marks" },
  { id: "pastEventType", label: "Past events of the same event type", hint: "Same rule as past-role, for this event's type — 10+ events = full marks" },
];

/** No default split is specified in the RS — an even 25/25/25/25 starting point, editable by the Super Admin. */
export const DEFAULT_WEIGHTS: Weights = { attendance: 25, rating: 25, pastRole: 25, pastEventType: 25 };

/** Fixed engine settings shown read-only on the page (R.S#3.1) — not editable here. */
export const ENGINE_SETTINGS: string[] = [
  "New applicants reserve: 5% of headcount",
  "Past events cap: 10 events = full marks",
  "Close call: within 3 points",
];

/** Locked list shown on the page (R.S#3.1) — never used in scoring, per R.S#6.2. */
export const NEVER_USED_IN_SCORING: string[] = ["Gender", "Age", "Nationality", "Marital status", "Photo"];

export const REASON_MAX_LENGTH = 250;

export const totalOf = (w: Weights) => Object.values(w).reduce((a, b) => a + b, 0);

/** Whole number 0–100 (R.S#3.2: "mandatory, whole number from 0 to 100"). */
export const clampWeight = (n: number) => Math.max(0, Math.min(100, Math.round(Number.isFinite(n) ? n : 0)));

export interface WeightVersion {
  version: number;
  weights: Weights;
  updatedBy: string;
  updatedAt: Date;
  reason: string;
}

/** Single in-memory source of truth for Matching Settings (resets on reload, same convention as Crew Match's own store). */
export const INITIAL_VERSION: WeightVersion = {
  version: 1,
  weights: DEFAULT_WEIGHTS,
  updatedBy: "Super Admin",
  updatedAt: new Date("2026-01-12T09:00:00"),
  reason: "Initial weights",
};

/** Demo per-factor sub-scores (0–100) for a sample applicant, used to sanity-check scoreWith below. */
export const AHMED_FACTORS: Weights = { attendance: 96, rating: 100, pastRole: 90, pastEventType: 100 };

/** The weighted sum of the 4 factor sub-scores, one decimal (R.S#6.2: "with one decimal"). */
export const scoreWith = (w: Weights, f: Weights) =>
  Math.round(FACTORS.reduce((a, { id }) => a + (w[id] * f[id]) / 100, 0) * 10) / 10;
