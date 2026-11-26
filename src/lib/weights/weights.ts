export type FactorId = "attendance" | "rating" | "pastRole" | "pastEventType";
export type Weights = Record<FactorId, number>;

export const FACTORS: { id: FactorId; label: string; hint: string }[] = [
  { id: "attendance", label: "Attendance", hint: "Shift days checked in (plus excused absences) ÷ shift days assigned, over the last 12 months, across all companies" },
  { id: "rating", label: "Rating", hint: "The applicant's overall rating (1–5) × 20" },
  { id: "pastRole", label: "Past events in the same role", hint: "Ended events, across all companies, where the applicant was Joined in this role — 10+ events = full marks" },
  { id: "pastEventType", label: "Past events of the same event type", hint: "Same rule as past-role, for this event's type — 10+ events = full marks" },
];

export const DEFAULT_WEIGHTS: Weights = { attendance: 25, rating: 25, pastRole: 25, pastEventType: 25 };

/** Ahmed Al-Saud's per-factor sub-scores (0-100); default weights yield his Queue score of 96. */
export const AHMED_FACTORS: Weights = { attendance: 96, rating: 100, pastRole: 90, pastEventType: 100 };

export const totalOf = (w: Weights) => Object.values(w).reduce((a, b) => a + b, 0);

/** Set one weight, scaling the others proportionally so the integer total stays exactly 100. */
export function rebalance(w: Weights, id: FactorId, value: number): Weights {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  const others = FACTORS.map((f) => f.id).filter((k) => k !== id);
  const remaining = 100 - v;
  const otherSum = others.reduce((a, k) => a + w[k], 0);
  const raw = others.map((k) => (otherSum === 0 ? remaining / others.length : (w[k] / otherSum) * remaining));
  const floors = raw.map(Math.floor);
  let left = remaining - floors.reduce((a, b) => a + b, 0);
  const order = raw.map((r, i) => [r - (floors[i] ?? 0), i] as const).sort((a, b) => b[0] - a[0]);
  for (const [, i] of order) { if (left <= 0) break; floors[i] = (floors[i] ?? 0) + 1; left--; }
  const next = { ...w, [id]: v } as Weights;
  others.forEach((k, i) => (next[k] = floors[i] ?? 0));
  return next;
}

export const scoreWith = (w: Weights, f: Weights) =>
  Math.round(FACTORS.reduce((a, { id }) => a + (w[id] * f[id]) / 100, 0));
