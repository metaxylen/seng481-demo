import { describe, expect, it } from "vitest";
import recording from "../../backend/app/demo/recording.json";
import { DEMO_QUESTIONS, demoSuggestions, demoTurn, matchPrepared, roomSuggestions } from "./suggestions";

const ids = (list: { id: string }[]) => list.map((q) => q.id);

describe("demo suggestions", () => {
  it("has a question and a prepared answer in every language, inside the script", () => {
    for (const q of DEMO_QUESTIONS) {
      expect(q.from).toBeLessThan(recording.turns.length);
      for (const lang of ["tr", "en", "de", "fr", "es"] as const) {
        expect(q.q[lang], q.id).toBeTruthy();
        expect(q.a[lang], `${q.id} ${lang}`).toBeTruthy();
      }
    }
  });

  it("reads the line number from the caption ids", () => {
    expect(demoTurn([])).toBeNull();
    expect(demoTurn([{ id: "demo-1-0" }, { id: "u9" }, { id: "demo-1-7" }])).toBe(7);
  });

  it("offers only what can be answered, latest first, and two or three at every line", () => {
    for (let turn = 0; turn < recording.turns.length; turn++) {
      const shown = demoSuggestions(turn, false, []);
      expect(shown.length).toBeGreaterThanOrEqual(2);
      expect(shown.every((q) => q.from <= turn)).toBe(true);
    }
    expect(ids(demoSuggestions(3, false, []))[0]).toBe("problem");
    expect(ids(demoSuggestions(18, true, []))).toEqual(["decided", "who", "fail"]);
  });

  it("replaces an asked question and brings old ones back when all are used", () => {
    expect(ids(demoSuggestions(18, true, ["decided"]))).toEqual(["who", "fail", "dates"]);
    const all = ids(DEMO_QUESTIONS);
    const again = ids(demoSuggestions(18, true, all));
    expect(again).toEqual(all.slice(0, 3));
    expect(again).not.toContain(all.at(-1));
  });

  it("matches a typed question only when it clearly is one", () => {
    expect(matchPrepared("sorun ne", 18)?.id).toBe("problem");
    expect(matchPrepared("Hava nasıl?", 18)).toBeNull();
    expect(matchPrepared("Ne karar verildi?", 5)).toBeNull();
  });
});

describe("room suggestions", () => {
  it("follows what the notes hold and refills", () => {
    expect(roomSuggestions(null, "tr", "Alp", [])).toEqual(["Kısaca özetle", "Kim ne yapacak?", "Benden bahsedildi mi?"]);
    const notes = { type: "live_summary" as const, language: "en", text: "x", decisions: ["d"], action_items: [], ts: 1 };
    const first = roomSuggestions(notes, "en", "Alp", []);
    expect(first[0]).toBe("What was decided?");
    expect(roomSuggestions(notes, "en", "Alp", ["What was decided?"])).not.toContain("What was decided?");
  });
});
