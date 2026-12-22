import { describe, expect, it } from "vitest";
import { assignBlock, assignedIn, type CrewMember } from "./crew";

const person = (id: string, gender: "Male" | "Female", zoneId?: string, shiftId = "s1"): CrewMember => ({
  id, staffId: `#${id}`, name: id, role: "Usher", shiftId, gender, rating: 4, zoneId,
});
const cards = [{ role: "Usher", shiftId: "s1", male: 2, female: 1 }];

describe("zone assignment", () => {
  it("counts assigned applicants per role + shift + gender", () => {
    const crew = [person("a", "Male", "z1"), person("b", "Female", "z1"), person("c", "Male", "z2"), person("d", "Male", "z1", "s2")];
    expect(assignedIn(crew, "z1")("Usher", "s1")).toEqual({ male: 1, female: 1 });
    expect(assignedIn(crew, "z1")("Usher", "s2")).toEqual({ male: 1, female: 0 });
  });
  it("applicants beyond what is left for their role + shift + gender can't be picked", () => {
    const crew = [person("a", "Male", "z1"), person("b", "Male"), person("c", "Male"), person("f", "Female"), person("g", "Female")];
    const none = new Set<string>();
    expect(assignBlock(crew[1]!, cards, crew, "z1", none)).toBeUndefined();
    // One male place left: once b is ticked, c is off, and b can still be unticked.
    const picked = new Set(["b"]);
    expect(assignBlock(crew[2]!, cards, crew, "z1", picked)).toBe("No male places left");
    expect(assignBlock(crew[1]!, cards, crew, "z1", picked)).toBeUndefined();
    expect(assignBlock(crew[3]!, cards, crew, "z1", picked)).toBeUndefined();
    expect(assignBlock(crew[4]!, cards, crew, "z1", new Set(["f"]))).toBe("No female places left");
  });
  it("someone whose role + shift the zone doesn't need can't be picked", () => {
    const other = person("x", "Male", undefined, "s2");
    expect(assignBlock(other, cards, [other], "z1", new Set())).toBe("Not needed in this zone");
  });
});
