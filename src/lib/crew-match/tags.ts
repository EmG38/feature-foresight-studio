import { applicants } from "./copy";
import { CURRENT_USER } from "./data";

/** The tags an admin can give someone, as in Figma. */
export const TAGS = ["VIP areas", "Public gate", "Entrance gate", "Seating Arrangement"];

/** One tag per person. It stays with them from Pending to Joined. */
export interface PersonTag {
  name: string;
  /** The admin who added it. Only they can change or delete it. */
  by: string;
}
export type Tags = Record<string, PersonTag>;

export const isMine = (t: PersonTag) => t.by === CURRENT_USER;
const OTHER_ADMIN = "Sara K.";

/** Starting tags: in each list some are yours, some are another admin's, and the rest have none. */
export function seedTags(lists: string[][]): Tags {
  const out: Tags = {};
  for (const ids of lists)
    ids.forEach((id, i) => {
      const at = i % 6;
      if (at === 0 || at === 3) out[id] = { name: TAGS[(i + 1) % TAGS.length]!, by: CURRENT_USER };
      if (at === 1) out[id] = { name: TAGS[(i + 1) % TAGS.length]!, by: OTHER_ADMIN };
    });
  return out;
}

/** Why one person's tag can't be added, changed or deleted. */
export function tagOff(kind: "edit" | "delete", tag: PersonTag | undefined) {
  if (tag && !isMine(tag))
    return `Added by ${tag.by.replace(/\.$/, "")}. You can only change tags you added.`;
  return kind === "delete" && !tag ? "No tag to delete" : undefined;
}

export interface TagPlan {
  /** The people it changes. None: the pop-up only explains why. */
  ids: string[];
  /** The box in the pop-up. Every second piece is bold. */
  note?: string[];
  toast: string;
  sub?: string;
}

const have = (n: number) => (n === 1 ? "has" : "have");
const were = (n: number) => (n === 1 ? "was" : "were");
const tagsOf = (n: number) => (n === 1 ? "a tag" : "tags");

/** Several people: the tag only goes to those without one. */
export function planAdd(ids: string[], tags: Tags, name: string): TagPlan {
  const free = ids.filter((id) => !tags[id]);
  const all = ids.length;
  const skipped = all - free.length;
  if (free.length === 0)
    return {
      ids: [],
      note: ["All ", `${all} selected applicants`, " already have tags assigned."],
      toast: "",
    };
  if (skipped === 0)
    return {
      ids: free,
      toast: "Tag saved for all applicants",
      sub: `"${name}" has been applied to ${applicants(all)}.`,
    };
  return {
    ids: free,
    note: [
      "",
      `${skipped} of ${all} applicants`,
      ` already ${have(skipped)} ${tagsOf(skipped)} and will be skipped. The tag will only be applied to the remaining `,
      `${applicants(free.length)}.`,
    ],
    toast: `Tag applied to ${free.length} of ${all} applicants`,
    sub: `${applicants(skipped)} ${were(skipped)} skipped — they already have a tag assigned.`,
  };
}

/** Several people: only your own tags are deleted. */
export function planDelete(ids: string[], tags: Tags): TagPlan {
  const all = ids.length;
  const none = ids.filter((id) => !tags[id]).length;
  const mine = ids.filter((id) => tags[id] && isMine(tags[id]));
  const others = all - none - mine.length;
  const left = `Tags will only be removed from the remaining ${applicants(mine.length)}.`;
  const theirs = `${applicants(others)} ${have(others)} tags added by another admin`;
  const bare = `${applicants(none)} ${have(none)} no tag`;

  if (mine.length === 0)
    return {
      ids: [],
      toast: "",
      note: [
        others === all
          ? `All ${all} selected applicants have tags assigned by other admins. You can only delete tags you added.`
          : none === all
            ? `None of the ${all} selected applicants have tags assigned. There is nothing to delete.`
            : `${theirs} and ${bare}. There is nothing to delete.`,
      ],
    };
  if (mine.length === all) return { ids: mine, toast: "Tags deleted for all applicants" };
  const toast = `Tags removed from ${mine.length} of ${all} applicants`;
  if (others === 0)
    return {
      ids: mine,
      toast,
      note: [`${none} of ${all} applicants ${have(none)} no tags and will be skipped. ${left}`],
      sub: `${applicants(none)} ${were(none)} skipped — they had no tags assigned.`,
    };
  return {
    ids: mine,
    toast,
    note: [
      none > 0
        ? `${theirs} and ${bare}; these will be skipped. ${left}`
        : `${theirs} and will be skipped. ${left}`,
    ],
    sub:
      `${others} ${were(others)} skipped — tags belong to another admin.` +
      (none > 0 ? ` ${none} had no tag.` : ""),
  };
}
