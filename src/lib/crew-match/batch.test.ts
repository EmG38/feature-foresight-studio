import { describe, expect, it } from "vitest";
import { BATCH, addBatch, batchView, startBatch, swapBatch } from "./batch";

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
