import { describe, expect, it } from "vitest";
import { speakingShares, spokenLanguages, twoSentences } from "@/components/screens/summary/model";

const who = (name: string, seconds: number, language = "en") => ({ name, language, seconds, turns: 1 });

describe("meeting summary screen", () => {
  it("keeps two sentences", () => {
    expect(twoSentences("Bir. İki! Üç.")).toBe("Bir. İki!");
    expect(twoSentences(" Only one ")).toBe("Only one");
  });

  it("gives shares from clip lengths that add up to 100, largest first", () => {
    const shares = speakingShares([who("a", 1), who("b", 1), who("c", 1.001)])!;
    expect(shares.map((s) => s.name)[0]).toBe("c");
    expect(shares.reduce((sum, s) => sum + s.percent, 0)).toBe(100);
  });

  it("shows no share when a length is unknown", () => {
    expect(speakingShares([who("a", 2), who("b", 0)])).toBeNull();
    expect(speakingShares([])).toBeNull();
  });

  it("lists each spoken language once", () => {
    expect(spokenLanguages([who("a", 1, "tr"), who("b", 1, "en"), who("c", 1, "tr")])).toEqual(["tr", "en"]);
  });
});
