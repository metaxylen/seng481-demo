import { describe, expect, it } from "vitest";
import { keyStep, navShape, neighbour, SCREENS, walks } from "@/lib/screens";

describe("presentation screens", () => {
  it("keeps the order of the talk", () => {
    expect(SCREENS.map((s) => s.label)).toEqual([
      "Home", "The problem", "Demo meeting", "Projector view", "Phone view", "How it works", "Summary", "Results", "Team",
    ]);
  });

  it("walks one step and stops at both ends", () => {
    expect(neighbour("/", 1)?.href).toBe("/problem");
    expect(neighbour("/", -1)).toBeNull();
    expect(neighbour("/team", 1)).toBeNull();
    expect(neighbour("/room/abc", 1)).toBeNull();
  });

  it("leaves the meeting room its arrow keys", () => {
    expect(walks("/room/canli-demo")).toBe(false);
    expect(walks("/room/canli-demo/stage")).toBe(true);
    expect(navShape("/room/canli-demo")).toBe("rail");
    expect(navShape("/results")).toBe("bar");
    expect(navShape("/ready/demo")).toBeNull();
  });

  it("ignores keys while typing or with a modifier", () => {
    const target = { tagName: "INPUT" } as unknown as EventTarget;
    expect(keyStep({ key: "ArrowRight", target })).toBe(0);
    expect(keyStep({ key: "ArrowRight", metaKey: true })).toBe(0);
    expect(keyStep({ key: "ArrowRight" })).toBe(1);
    expect(keyStep({ key: "PageUp" })).toBe(-1);
  });
});
