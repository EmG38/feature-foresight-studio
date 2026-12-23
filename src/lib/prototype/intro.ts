/** Which AI intro this is: picking applicants (Pending) or splitting crew into zones (Joined). */
export type IntroKind = "pending" | "joined";

const key = (k: IntroKind) => `proline-ai-intro-seen:${k}`;

export const introSeen = (k: IntroKind) => {
  try {
    return localStorage.getItem(key(k)) === "1";
  } catch {
    return true;
  }
};

export const markIntroSeen = (k: IntroKind) => {
  try {
    localStorage.setItem(key(k), "1");
  } catch {
    // Private mode: show it again next time, nothing breaks.
  }
};

export const INTRO_STEPS: Record<IntroKind, [string, string, string]> = {
  pending: [
    "AI picks the best match for each role.",
    "Review up to 50 at a time.",
    "Accept, then get the next batch.",
  ],
  joined: ["AI places crew in zones.", "Review each zone.", "Assign, then you're done."],
};
