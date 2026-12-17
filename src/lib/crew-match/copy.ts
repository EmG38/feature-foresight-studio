const counted = (one: string, many: string) => (n: number) => `${n} ${n === 1 ? one : many}`;

/** People who applied, in Pending: "3 applicants". */
export const applicants = counted("applicant", "applicants");
/** People who joined: "3 crew members". */
export const crew = counted("crew member", "crew members");

/** "14 Mar 2026", as in every date column. */
export const dayLabel = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
