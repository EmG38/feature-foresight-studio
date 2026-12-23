/** Rejected applicants are told after this long, so a mistake can still be undone. */
export const NOTIFY_AFTER_MS = 3 * 60 * 60 * 1000;

/** "2h 40m" left before a rejection is sent, or null once it has been. */
export function notifyingIn(rejectedAt: Date, now: number): string | null {
  const left = NOTIFY_AFTER_MS - (now - rejectedAt.getTime());
  if (left <= 0) return null;
  const mins = Math.ceil(left / 60000);
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

export const ACCEPT_NOTICE = "Applicants are notified as soon as you accept.";
export const REJECT_NOTICE = "Applicants are notified in 3 hours, so you can undo a mistake.";
