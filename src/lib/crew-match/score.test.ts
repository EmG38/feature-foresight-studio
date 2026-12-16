import { describe, expect, it } from "vitest";
import { MOCK_PENDING, cutLine, pendingOpen } from "./data";
import { READY_SCORE, scoreFactors } from "./score";
import { SCENARIOS, scenarioData, type ScenarioId } from "./scenarios";

const IDS = [
  ...new Set(
    Object.values(SCENARIOS)
      .flat()
      .map((s) => s.id),
  ),
];
const everyone = (id: ScenarioId) => {
  const d = scenarioData(id);
  return [
    ...d.pending.flatMap((p) => p.candidates),
    ...[...d.joined, ...d.placed, ...d.rejected, ...d.removed].map((e) => e.candidate),
  ];
};

describe("sample people", () => {
  it("nobody shares a name, an id or a staff id with someone else, in any scenario", () => {
    for (const id of IDS) {
      const all = everyone(id);
      for (const key of ["name", "id", "staffId"] as const)
        expect(new Set(all.map((c) => c[key])).size, `${id} ${key}`).toBe(all.length);
    }
  });
  it("Ready means a score of 75 or more with nothing to check", () => {
    for (const c of everyone("normal"))
      expect(c.tier === "ready", c.name).toBe(c.score! >= READY_SCORE && !c.headsUp);
  });
});

describe("why this score", () => {
  it("the points always add up to the score, and stay within the weights", () => {
    for (let score = 20; score <= 100; score++)
      for (let i = 0; i < 40; i++) {
        const f = scoreFactors(`g${i}`, score);
        const pts = Object.values(f.points);
        expect(pts.reduce((a, b) => a + b, 0)).toBe(score);
        expect(pts.every((n) => n >= 0 && n <= 25)).toBe(true);
        expect(f.attendance).toBeLessThanOrEqual(100);
        expect(f.rating).toBeLessThanOrEqual(5);
      }
  });
});

describe("cut line", () => {
  it("suggests the best N, N being the open places, and ranks the rest", () => {
    for (const pg of MOCK_PENDING) {
      const { suggested, backups } = cutLine(pg);
      expect(suggested.length).toBe(Math.min(pendingOpen(pg), pg.candidates.length));
      expect(suggested.length + backups.length).toBe(pg.candidates.length);
      const scores = [...suggested, ...backups].map((c) => c.score!);
      expect(scores).toEqual([...scores].sort((a, b) => b - a));
    }
  });
});
