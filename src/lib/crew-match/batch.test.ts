import { describe, expect, it } from "vitest";
import {
  BATCH,
  addBatch,
  batchView,
  batchesOf,
  nextOff,
  nextSize,
  startBatch,
  swapBatch,
  topUp,
} from "./batch";

const ids = (n: number, from = 0) => Array.from({ length: n }, (_, i) => `p${from + i}`);
const view = (all: string[], st: ReturnType<typeof startBatch>) => batchView(all, (x) => x, st);

describe("batches of 50", () => {
  it("120 places: 50, then 50, then 20, in the same table", () => {
    let all = ids(120);
    let st = startBatch(all);
    expect(view(all, st)).toMatchObject({ n: 1, of: 3, after: 70 });
    expect(view(all, st).rows).toHaveLength(BATCH);
    // The admin accepts 30 and rejects 20 of batch 1: they leave the list.
    all = all.slice(50);
    expect(view(all, st)).toMatchObject({ rows: [], of: 3, after: 70 });
    st = addBatch(all, st);
    expect(view(all, st)).toMatchObject({ n: 2, of: 3, after: 20 });
    all = all.slice(50);
    st = addBatch(all, st);
    expect(view(all, st)).toMatchObject({ n: 3, of: 3, after: 0, more: false });
    expect(view(all, st).rows).toHaveLength(20);
  });

  it("the next batch can come before this one is decided; waiting people stay first", () => {
    const all = ids(120);
    let st = startBatch(all);
    st = addBatch(all.slice(10), st);
    const v = view(all.slice(10), st);
    expect(v.rows).toHaveLength(90);
    expect(v.rows[0]).toBe("p10");
    expect(st.of.get("p10")).toBe(1);
    expect(st.of.get("p60")).toBe(2);
  });

  it("reshuffle swaps the waiting people for ones not shown yet", () => {
    const all = ids(70);
    const st = swapBatch(all, startBatch(all));
    const v = view(all, st);
    expect(v.rows).toHaveLength(50);
    expect(v.rows.filter((x) => Number(x.slice(1)) >= 50)).toHaveLength(20);
  });
});

describe("Suggest next works from the real open places", () => {
  it("120 needed: 50, decide all (accept 40, reject 10), then 50, then the last 20, then full", () => {
    const needed = 120;
    let accepted = 0;
    let waiting = 50; // batch 1
    let pool = 300; // matching applicants not suggested yet
    const step = () => ({ open: needed - accepted, waiting, available: pool });
    // Dimmed while anyone in the batch is still waiting.
    expect(nextOff(step())).toBe("Decide on this batch first");
    accepted += 40;
    waiting -= 40;
    expect(nextOff(step())).toBe("Decide on this batch first");
    waiting -= 10; // the last 10 rejected: their places are free again
    expect(nextOff(step())).toBeUndefined();
    expect(nextSize(step())).toBe(50);
    expect(batchesOf(1, needed - accepted, waiting)).toBe(3);
    waiting += 50;
    pool -= 50;
    expect(nextOff(step())).toBe("Decide on this batch first");
    accepted += 50;
    waiting -= 50;
    expect(nextSize(step())).toBe(30);
    waiting += 30;
    pool -= 30;
    accepted += 30;
    waiting -= 30;
    expect(nextSize(step())).toBe(0);
    expect(nextOff(step())).toBe("Role is full");
  });
  it("Traffic 120 open, all accepted each time: 50, 50, then 20", () => {
    let open = 120;
    const sizes: number[] = [];
    while (!nextOff({ open, waiting: 0, available: 500 })) {
      const n = nextSize({ open, waiting: 0, available: 500 });
      sizes.push(n);
      open -= n;
    }
    expect(sizes).toEqual([50, 50, 20]);
  });
  it("no applicants left", () => {
    expect(nextOff({ open: 20, waiting: 0, available: 0 })).toBe("No more applicants");
  });
  it("topUp adds only people the plan doesn't have yet", () => {
    const plan = new Map([["a", "x"]]);
    const next = topUp(plan, ["a", "b", "c", "d"], "y", 2);
    expect([...next]).toEqual([
      ["a", "x"],
      ["b", "y"],
      ["c", "y"],
    ]);
  });
});
