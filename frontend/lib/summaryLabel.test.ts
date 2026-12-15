import { describe, expect, it } from "vitest";
import { summaryLabel } from "@/lib/summaryLabel";

describe("summaryLabel", () => {
  it("returns the basic summary label for extractive", () => {
    expect(summaryLabel("extractive")).toBe("Basic summary (no AI key)");
  });

  it("says no AI key when the AI summary is switched off", () => {
    expect(summaryLabel("extractive", "ai_off")).toBe("Basic summary (no AI key)");
  });

  it("says the AI summary failed when a key exists but the call failed", () => {
    expect(summaryLabel("extractive", "ai_failed")).toBe("Basic summary (AI summary failed)");
  });

  it("returns null for gemini", () => {
    expect(summaryLabel("gemini")).toBeNull();
  });
});
