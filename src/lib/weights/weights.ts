export type FactorId = "attendance" | "rating" | "pastRole" | "pastEventType";
export type Weights = Record<FactorId, number>;

export const FACTORS: { id: FactorId; label: string; hint: string }[] = [
  { id: "attendance", label: "Attendance", hint: "Shift days checked in (plus excused absences) ÷ shift days assigned, over the last 12 months, across all companies" },
  { id: "rating", label: "Rating", hint: "The applicant's overall rating (1–5) × 20" },
  { id: "pastRole", label: "Past events in the same role", hint: "Ended events, across all companies, where the applicant was Joined in this role. 10+ events = full marks" },
  { id: "pastEventType", label: "Past events of the same event type", hint: "Same rule as past-role, for this event's type. 10+ events = full marks" },
];

export const DEFAULT_WEIGHTS: Weights = { attendance: 25, rating: 25, pastRole: 25, pastEventType: 25 };

/** Ahmed Al-Saud's per-factor sub-scores (0-100). */
export const AHMED_FACTORS: Weights = { attendance: 96, rating: 100, pastRole: 90, pastEventType: 100 };

export const totalOf = (w: Weights) => Object.values(w).reduce((a, b) => a + b, 0);

export const scoreWith = (w: Weights, f: Weights) =>
  Math.round(FACTORS.reduce((a, { id }) => a + (w[id] * f[id]) / 100, 0));

/**
 * Reserve pinned weights, then allocate the remaining budget in the current ratios.
 * Largest remainders receive spare integer points, with stable factor-order tie breaks.
 * Zero weights stay zero unless every remaining factor is zero, when we split evenly.
 */
export function allocate(w: Weights, id: FactorId, value: number, locked: readonly FactorId[] = []): Weights {
  if (locked.includes(id) || !Number.isFinite(value)) return w;
  const others = FACTORS.map((f) => f.id).filter((k) => k !== id && !locked.includes(k));
  if (others.length === 0) return w;
  const reserved = FACTORS.reduce((sum, f) => sum + (locked.includes(f.id) ? w[f.id] : 0), 0);
  const next = { ...w, [id]: Math.max(0, Math.min(100 - reserved, Math.round(value))) };
  const budget = 100 - reserved - next[id];
  const previousTotal = others.reduce((sum, k) => sum + w[k], 0);
  const shares = others.map((k, order) => {
    const numerator = budget * (previousTotal === 0 ? 1 : w[k]);
    const denominator = previousTotal === 0 ? others.length : previousTotal;
    const floor = Math.floor(numerator / denominator);
    return { id: k, order, floor, remainder: numerator % denominator };
  });
  let spare = budget - shares.reduce((sum, share) => sum + share.floor, 0);
  shares.sort((a, b) => b.remainder - a.remainder || a.order - b.order);
  for (const share of shares) {
    next[share.id] = share.floor + (spare > 0 ? 1 : 0);
    if (spare > 0) spare--;
  }
  return next;
}

/** Find the integer allocation whose visible segment edge is nearest the pointer. */
export function allocateAtEdge(w: Weights, id: FactorId, percent: number, locked: readonly FactorId[] = []): Weights {
  if (!Number.isFinite(percent)) return w;
  const index = FACTORS.findIndex((f) => f.id === id);
  const edgeOf = (weights: Weights) => FACTORS.slice(0, index + 1).reduce((sum, f) => sum + weights[f.id], 0);
  let best = w;
  let distance = Math.abs(edgeOf(w) - percent);
  for (let value = 0; value <= 100; value++) {
    const candidate = allocate(w, id, value, locked);
    const candidateDistance = Math.abs(edgeOf(candidate) - percent);
    if (candidateDistance < distance || (candidateDistance === distance && Math.abs(candidate[id] - w[id]) < Math.abs(best[id] - w[id]))) {
      best = candidate;
      distance = candidateDistance;
    }
  }
  return best;
}
