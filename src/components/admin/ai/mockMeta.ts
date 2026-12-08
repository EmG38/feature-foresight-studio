/** Stable mock fields the manual tables show (request date, shift, hours, rating), derived from the id. */
function hash(s: string) {
  let h = 0;
  for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) | 0;
  return Math.abs(h);
}
const SHIFTS = ["Full Time", "Morning", "Evening"];

export function applicantMeta(id: string, score?: number) {
  const h = hash(id);
  const day = (h % 27) + 1;
  const month = ["Jan", "Feb", "Mar"][h % 3]!;
  return {
    requestDate: `${day} ${month} 2026`,
    shift: SHIFTS[h % SHIFTS.length]!,
    hours: 40 + (h % 12) * 10,
    rating: score != null ? Math.max(1, Math.min(5, Math.round(score / 20))) : 3 + (h % 3),
  };
}
