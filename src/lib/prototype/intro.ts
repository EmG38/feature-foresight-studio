/** Which AI intro this is: picking applicants (Pending) or splitting crew into zones (Joined). */
export type IntroKind = "pending" | "joined";

// Split into zones: the walkthrough opens every time, unless "Don't show again" was ticked.
// Suggest with AI: it opens by itself only the first time; once shown, it's marked as hidden.
// Only that is saved in the browser.
const key = (k: IntroKind) => `proline-ai-intro-hide:${k}`;

export const introHidden = (k: IntroKind) => {
  try {
    return localStorage.getItem(key(k)) === "1";
  } catch {
    return false;
  }
};

export const setIntroHidden = (k: IntroKind, hide: boolean) => {
  try {
    if (hide) localStorage.setItem(key(k), "1");
    else localStorage.removeItem(key(k));
  } catch {
    // Private mode: it just keeps showing.
  }
};

/** Reset demo data: the walkthrough shows again. */
export const forgetIntros = () => {
  for (const k of ["pending", "joined"] as const) setIntroHidden(k, false);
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
