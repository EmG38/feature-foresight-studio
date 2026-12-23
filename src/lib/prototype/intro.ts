/** Which AI intro this is: picking applicants (Pending) or splitting crew into zones (Joined). */
export type IntroKind = "pending" | "joined";

// Kept in memory only, never saved in the browser: after every page load the walkthrough opens
// again the first time each AI starts. Closing or finishing it keeps it shut until the next load;
// "How it works" opens it at any time.
const seen = new Set<IntroKind>();

export const introSeen = (k: IntroKind) => seen.has(k);

/** Reset demo data: the walkthrough opens again the next time the AI starts. */
export const forgetIntros = () => seen.clear();

export const markIntroSeen = (k: IntroKind) => {
  seen.add(k);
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
