export type FactorId = "attendance" | "experience" | "proximity" | "certification" | "supervisor";
export type Weights = Record<FactorId, number>;

export const FACTORS: { id: FactorId; label: string; hint: string }[] = [
  { id: "attendance", label: "Attendance history", hint: "Show-up rate over the last 12 months" },
  { id: "experience", label: "Role experience", hint: "Prior shifts in the same role" },
  { id: "proximity", label: "Proximity to zone", hint: "Distance from home to the zone being matched — computed per zone, not a fixed applicant attribute" },
  { id: "certification", label: "Certification validity", hint: "Required certificates current" },
  { id: "supervisor", label: "Supervisor rating", hint: "Average rating from past supervisors" },
];

export const DEFAULT_WEIGHTS: Weights = { attendance: 35, experience: 25, proximity: 20, certification: 15, supervisor: 5 };

/** Ahmed Al-Saud's per-factor sub-scores (0-100); default weights yield his Queue score of 96. */
export const AHMED_FACTORS: Weights = { attendance: 96, experience: 100, proximity: 90, certification: 100, supervisor: 88 };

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
