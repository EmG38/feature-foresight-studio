export type FactorId = "attendance" | "rating" | "pastRole" | "pastEventType";
export type Weights = Record<FactorId, number>;

export const FACTORS: { id: FactorId; label: string; hint: string }[] = [
  { id: "attendance", label: "Attendance", hint: "Shift days checked in (plus excused absences) ÷ shift days assigned, over the last 12 months, across all companies" },
  { id: "rating", label: "Rating", hint: "The applicant's overall rating (1–5) × 20" },
  { id: "pastRole", label: "Past events in the same role", hint: "Ended events, across all companies, where the applicant was Joined in this role. 10+ events = full marks" },
  { id: "pastEventType", label: "Past events of the same event type", hint: "Same rule as past-role, for this event's type. 10+ events = full marks" },
];

export const DEFAULT_WEIGHTS: Weights = { attendance: 25, rating: 25, pastRole: 25, pastEventType: 25 };

/** Ahmed Al-Saud's per-factor sub-scores (0-100); default weights yield his Queue score of 96. */
export const AHMED_FACTORS: Weights = { attendance: 96, rating: 100, pastRole: 90, pastEventType: 100 };

export const totalOf = (w: Weights) => Object.values(w).reduce((a, b) => a + b, 0);

export type RebalanceResult = { weights: Weights; requested: number; applied: number };

/**
 * Set one weight; the difference is taken from (or given back to) the other factors
 * one point at a time, in turn, so each moves by the same amount. A factor at 0 cannot
 * give more, so an increase is capped when the others run out. Total always stays 100.
 */
export function rebalanceEven(w: Weights, id: FactorId, value: number): RebalanceResult {
  const v = Math.max(0, Math.min(100, Math.round(value)));
  const requested = v - w[id];
  const next = { ...w } as Weights;
  const others = FACTORS.map((f) => f.id).filter((k) => k !== id);
  let left = Math.abs(requested);
  let applied = 0;
  let i = 0;
  while (left > 0) {
    if (requested > 0 && others.every((k) => next[k] <= 0)) break;
    const k = others[i % others.length]!;
    i++;
    if (requested > 0) {
      if (next[k] <= 0) continue;
      next[k]--; next[id]++;
    } else {
      next[k]++; next[id]--;
    }
    left--; applied++;
  }
  return { weights: next, requested, applied: Math.sign(requested) * applied };
}

/** Backwards-compatible helper returning only the weights. */
export const rebalance = (w: Weights, id: FactorId, value: number) => rebalanceEven(w, id, value).weights;

export const scoreWith = (w: Weights, f: Weights) =>
  Math.round(FACTORS.reduce((a, { id }) => a + (w[id] * f[id]) / 100, 0));

/** Clamp a typed value to a whole number 0-100 without touching the others. */
export const setManual = (w: Weights, id: FactorId, value: number): Weights => ({
  ...w,
  [id]: Number.isFinite(value) ? Math.max(0, Math.min(100, Math.round(value))) : 0,
});

/**
 * Auto-correct: bring the total back to 100 by spreading the gap evenly, one point at a time,
 * across every factor except `keep` (the one the admin just typed). Factors at 0 give nothing.
 */
export function autoCorrect(w: Weights, keep?: FactorId): Weights {
  const next = { ...w } as Weights;
  let others = FACTORS.map((f) => f.id).filter((k) => k !== keep);
  let gap = 100 - totalOf(next);
  if (gap < 0 && others.every((k) => next[k] <= 0)) others = FACTORS.map((f) => f.id);
  let i = 0;
  let guard = 0;
  while (gap !== 0 && guard++ < 10000) {
    const k = others[i++ % others.length]!;
    if (gap > 0 && next[k] < 100) { next[k]++; gap--; }
    else if (gap < 0 && next[k] > 0) { next[k]--; gap++; }
  }
  return next;
}
