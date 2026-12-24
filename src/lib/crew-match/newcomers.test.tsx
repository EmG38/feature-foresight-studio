import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TierChip } from "@/components/admin/TierChip";
import { BATCH, startBatch } from "./batch";
import { scenarioData } from "./scenarios";
import {
  firstBatch,
  isBrandNew,
  isNewcomer,
  newNeed,
  newShare,
  pastEvents,
  rejectBelow,
} from "./newcomers";

afterEach(cleanup);
const ids = (n: number, from = 0) => Array.from({ length: n }, (_, i) => `p${from + i}`);

describe("New applicants (fewer than 5 events)", () => {
  it("gives about 15% no events and about 15% 1–4 events; exactly 5 is experienced", () => {
    const all = ids(4000).map(pastEvents);
    const share = (f: (n: number) => boolean) => all.filter(f).length / all.length;
    expect(share((n) => n === 0)).toBeGreaterThan(0.12);
    expect(share((n) => n === 0)).toBeLessThan(0.18);
    expect(share((n) => n >= 1 && n <= 4)).toBeGreaterThan(0.12);
    expect(share((n) => n >= 1 && n <= 4)).toBeLessThan(0.18);
    expect(all.every((n) => n >= 0)).toBe(true);
    expect(Math.min(...all.filter((n) => n >= 5))).toBe(5);
  });

  it("puts new applicants in 15% of a role's places in its first batch", () => {
    expect(newNeed(120, BATCH)).toBe(18);
    expect(newNeed(1000, BATCH)).toBe(BATCH);
    // 120 ranked people, the new ones all at the end: 18 of them move into the first 50.
    const ranked = ids(120);
    const isNew = (id: string) => Number(id.slice(1)) >= 100;
    const first = firstBatch(ranked, BATCH, newNeed(120, BATCH), isNew);
    expect(first).toHaveLength(BATCH);
    expect(first.filter(isNew)).toHaveLength(18);
    // The best experienced people stay, in rank order.
    expect(first.slice(0, 32)).toEqual(ids(32));
    // Not enough new applicants: all of them, no more.
    expect(firstBatch(ids(60), BATCH, 18, (id) => id === "p55").filter((x) => x === "p55")).toEqual(
      ["p55"],
    );
  });

  it("keeps the normal order when the first batch already has enough", () => {
    const ranked = ids(80);
    expect(
      firstBatch(ranked, BATCH, 5, (id) => id === "p1" || Number(id.slice(1)) % 4 === 0),
    ).toEqual(ids(50));
    expect([...startBatch(ranked).of.keys()]).toEqual(ids(50));
  });

  it("the demo's first batches have 15% new applicants in every role", () => {
    const d = scenarioData("normal");
    for (const pg of d.pending) {
      if (pg.role === "Supervisor") continue;
      const list = pg.candidates.map((c) => c.id);
      const open = pg.quota - pg.filled;
      const batch = [...startBatch(list, open).of.keys()];
      const want = Math.min(newNeed(open, BATCH), list.filter(isNewcomer).length);
      expect(batch.filter(isNewcomer).length).toBeGreaterThanOrEqual(want);
      expect(batch.length).toBe(Math.min(BATCH, list.length));
    }
  });

  it("shows New in place of the score for 0 events, and a blue score with the new-person mark for 1–4", () => {
    const brand = ids(200).find(isBrandNew)!;
    const few = ids(200).find((id) => pastEvents(id) >= 1 && pastEvents(id) <= 4)!;
    const old = ids(200).find((id) => pastEvents(id) >= 5)!;
    render(<TierChip c={{ id: brand, name: "A", score: 88 } as never} />);
    expect(screen.getByText("New")).toBeTruthy();
    expect(screen.queryByText("88")).toBeNull();
    cleanup();
    render(<TierChip c={{ id: few, name: "B", score: 77 } as never} />);
    expect(screen.getByText("77")).toBeTruthy();
    expect(screen.getAllByLabelText(/Worked fewer than 5 events/).length).toBeGreaterThan(0);
    cleanup();
    render(<TierChip c={{ id: old, name: "C", score: 66 } as never} />);
    expect(screen.getByText("66")).toBeTruthy();
    expect(screen.queryAllByLabelText(/Worked fewer than 5 events/)).toHaveLength(0);
  });

  it("reject by score skips people without a score and counts new ones", () => {
    const people = ids(300).map((id, i) => ({ id, score: i % 100 }));
    const r = rejectBelow(people, 40);
    expect(r.skipped).toBe(people.filter((p) => isBrandNew(p.id)).length);
    expect(r.ids.some(isBrandNew)).toBe(false);
    expect(r.ids.every((id) => people.find((p) => p.id === id)!.score < 40)).toBe(true);
    expect(r.newIn).toBe(r.ids.filter(isNewcomer).length);
  });

  it("counts the event's share with the people being accepted", () => {
    const s = newShare(1655, ["p1", "p2"], ["p3"]);
    expect(s.need).toBe(249);
    expect(s.total).toBe(3);
    expect(s.have).toBe(["p1", "p2", "p3"].filter(isNewcomer).length);
  });
});
