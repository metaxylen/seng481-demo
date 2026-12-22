import { describe, expect, it } from "vitest";
import { marks, onCurve, progress, wordsShown } from "./scene";

describe("the recorded example's timeline", () => {
  it("happens in order and takes about twelve seconds", () => {
    const m = marks(4170);
    const order = [m.leave, m.atWrites, m.leaveWrites, m.atTranslates, m.split, m.arrive, m.voice, m.dub, m.end];
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(m.end).toBeGreaterThan(10000);
    expect(m.end).toBeLessThan(14500);
  });

  it("keeps the chip on the line and the words within the sentence", () => {
    expect(onCurve({ x: 0, y: 0 }, { x: 10, y: 20 }, 1)).toEqual({ x: 10, y: 20 });
    expect(progress(50, 0, 100)).toBe(0.5);
    expect(wordsShown(-1, 0, 100, 8)).toBe(0);
    expect(wordsShown(1000, 0, 100, 8)).toBe(8);
  });
});
