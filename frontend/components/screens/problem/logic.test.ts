import { describe, expect, it } from "vitest";
import recording from "../../../../backend/app/demo/recording.json";
import { lineOf, received, SPEAKERS, stepLine, TURNS } from "./logic";

describe("the problem screen", () => {
  it("shows exactly the recorded meeting", () => {
    expect(TURNS).toEqual(recording.turns.map(({ speaker, texts }) => ({ speaker, texts })));
    expect(SPEAKERS).toEqual(recording.speakers.map(({ name, language }) => ({ name, language })));
  });

  it("without the app only the speaker can read the line", () => {
    TURNS.forEach((turn, i) => {
      const views = received(i, false);
      expect(views.filter((v) => v.readable).map((v) => v.name)).toEqual([turn.speaker]);
      expect(new Set(views.map((v) => v.text)).size).toBe(1);
    });
  });

  it("with the app all five read their own language", () => {
    TURNS.forEach((turn, i) => {
      for (const v of received(i, true)) {
        expect(v.readable).toBe(true);
        expect(v.text).toBe(turn.texts[v.language]);
      }
    });
  });

  it("steps through lines and jumps to a speaker", () => {
    expect(stepLine(0, -1)).toBe(TURNS.length - 1);
    expect(stepLine(TURNS.length - 1, 1)).toBe(0);
    for (const s of SPEAKERS) expect(TURNS[lineOf(s.name)].speaker).toBe(s.name);
  });
});
