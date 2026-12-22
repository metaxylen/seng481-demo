import { describe, expect, it } from "vitest";
import { initials } from "@/components/SpeakerChip";
import { MEMBERS, NEXT_STEPS } from "./content";

describe("team screen content", () => {
  const names = MEMBERS.map((m) => m.name);

  it("lists the six members, spelled exactly, alphabetical by first name", () => {
    expect(names).toEqual([
      "Alparslan Kılınç",
      "Doruk Bayram Kılıç",
      "Semiha Çıtırkı",
      "Serenay Kumandaveren",
      "Yiğit Burak Çetin",
      "Zerda Güngör",
    ]);
  });

  it("gives everyone two initials and a colour of their own", () => {
    expect(names.map(initials)).toEqual(["AK", "DK", "SÇ", "SK", "YÇ", "ZG"]);
    expect(new Set(MEMBERS.map((m) => m.tint)).size).toBe(MEMBERS.length);
  });

  it("has three next steps", () => {
    expect(NEXT_STEPS).toHaveLength(3);
  });
});
