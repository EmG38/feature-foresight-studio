import { describe, expect, it } from "vitest";
import { scenarioData } from "./scenarios";
import { isMine, planAdd, planDelete, tagOff, type Tags } from "./tags";

const mine = { name: "VIP areas", by: "Nora A." };
const theirs = { name: "Public gate", by: "Sara K." };
const tags: Tags = { m1: mine, m2: mine, m3: mine, o1: theirs, o2: theirs };
const text = (p: { note?: string[] }) => p.note?.join("");

describe("adding a tag to several people", () => {
  it("covers no tags, some tags and all tagged", () => {
    expect(planAdd(["a", "b"], tags, "VIP areas")).toEqual({
      ids: ["a", "b"],
      toast: "Tag saved for all applicants",
      sub: '"VIP areas" has been applied to 2 applicants.',
    });
    const some = planAdd(["a", "b", "c", "m1", "o1"], tags, "VIP areas");
    expect(some.ids).toEqual(["a", "b", "c"]);
    expect(text(some)).toBe(
      "2 of 5 applicants already have tags and will be skipped. The tag will only be applied to the remaining 3 applicants.",
    );
    expect(some.toast).toBe("Tag applied to 3 of 5 applicants");
    const all = planAdd(["m1", "o1"], tags, "");
    expect(all.ids).toEqual([]);
    expect(text(all)).toBe("All 2 selected applicants already have tags assigned.");
  });
});

describe("deleting tags from several people", () => {
  it("only deletes your own, and says who is skipped", () => {
    expect(planDelete(["m1", "m2"], tags)).toEqual({
      ids: ["m1", "m2"],
      toast: "Tags deleted for all applicants",
    });
    expect(text(planDelete(["m1", "m2", "m3", "a", "b"], tags))).toBe(
      "2 of 5 applicants have no tags and will be skipped. Tags will only be removed from the remaining 3 applicants.",
    );
    const mix = planDelete(["m1", "m2", "o1", "o2", "a"], tags);
    expect(mix.ids).toEqual(["m1", "m2"]);
    expect(text(mix)).toBe(
      "2 applicants have tags added by another admin and 1 applicant has no tag; these will be skipped. Tags will only be removed from the remaining 2 applicants.",
    );
    expect(mix.sub).toBe("2 were skipped — tags belong to another admin. 1 had no tag.");
  });
  it("has nothing to delete without tags of your own", () => {
    for (const ids of [
      ["o1", "o2"],
      ["a", "b"],
      ["o1", "a"],
    ])
      expect(planDelete(ids, tags).ids).toEqual([]);
  });
});

it("keeps another admin's tag off limits", () => {
  expect(tagOff("edit", theirs)).toContain("Sara K.");
  expect(tagOff("edit", undefined)).toBeUndefined();
  expect(tagOff("delete", undefined)).toBe("No tag to delete");
  expect(tagOff("delete", mine)).toBeUndefined();
});

it("starts with your tags, another admin's and people without one, in Pending and Joined", () => {
  const { pending, joined, tags: start } = scenarioData("normal");
  for (const ids of [
    pending.flatMap((pg) => pg.candidates.map((c) => c.id)),
    joined.map((j) => j.candidate.id),
  ]) {
    expect(ids.filter((id) => start[id] && isMine(start[id])).length).toBeGreaterThan(2);
    expect(ids.filter((id) => start[id] && !isMine(start[id])).length).toBeGreaterThan(1);
    expect(ids.filter((id) => !start[id]).length).toBeGreaterThan(2);
  }
});
