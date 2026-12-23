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

/** One screen per step: a short title and one line. */
export interface IntroStep {
  title: string;
  line: string;
}

export const INTRO_STEPS: Record<IntroKind, [IntroStep, IntroStep, IntroStep]> = {
  pending: [
    { title: "AI picks", line: "AI picks the best match for each role and shift." },
    { title: "You review", line: "Check up to 50 at a time." },
    { title: "Accept and continue", line: "Accept, then get the next batch." },
  ],
  joined: [
    { title: "AI places crew", line: "AI places crew in the right zones." },
    { title: "You review", line: "Check each zone's suggestions." },
    { title: "Assign", line: "Assign, and you're done." },
  ],
};
