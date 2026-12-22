import { describe, expect, it } from "vitest";
import { DEMO_SCRIPT } from "@/lib/demo";
import { captionAnchorId, collectHighlights, detectHighlight } from "@/lib/highlights";
import { initialRoomState, roomReducer, type SubtitleLine } from "@/lib/roomState";

const NAMES = ["Serenay", "Doruk", "Elif"];

/** A caption the viewer reads in `language`; `source` is what the speaker said, when translated. */
function line(
  text: string,
  opts: { speaker?: string; own?: boolean; language?: string; source?: [string, string] } = {},
): SubtitleLine {
  return {
    id: "u1",
    speakerName: opts.speaker ?? "Serenay",
    text,
    ts: 100,
    own: opts.own ?? false,
    language: opts.language ?? "en",
    sourceLanguage: opts.source?.[0],
    sourceText: opts.source?.[1],
  };
}

describe("detectHighlight: English", () => {
  it("turns a request into an action with its deadline", () => {
    const h = detectHighlight(line("Nice! Can you send the slides to everyone before Friday?"), NAMES);
    expect(h).toMatchObject({
      kind: "action",
      quote: "Can you send the slides to everyone before Friday?",
      owner: null,
      when: "before Friday",
      lineId: "u1",
      speakerName: "Serenay",
    });
  });

  it("gives a request to the person it names", () => {
    const h = detectHighlight(line("Elif, could you share the report by Monday?"), NAMES);
    expect(h).toMatchObject({ kind: "action", owner: "Elif", when: "by Monday" });
  });

  it("gives a promise to the speaker", () => {
    const h = detectHighlight(
      line("Will do. I'll add the churn chart as well.", { speaker: "Doruk", own: true }),
      NAMES,
    );
    expect(h).toMatchObject({
      kind: "action",
      quote: "I'll add the churn chart as well.",
      owner: "Doruk",
      when: null,
    });
  });

  it("reads let's and we should as a decision", () => {
    expect(detectHighlight(line("Let's book the room for Thursday."), NAMES)).toMatchObject({
      kind: "decision",
      when: "for Thursday",
    });
    expect(
      detectHighlight(line("I think we should book the room for Thursday."), NAMES),
    ).toMatchObject({ kind: "decision", when: "for Thursday" });
    expect(
      detectHighlight(line("We decided to ship the beta next week."), NAMES),
    ).toMatchObject({ kind: "decision", when: "next week" });
  });

  it("keeps an open question", () => {
    const h = detectHighlight(line("Did the Dutch customers say anything about the new prices?"), NAMES);
    expect(h).toMatchObject({ kind: "question", owner: null, when: null });
  });

  it("keeps a sentence that only names a date", () => {
    expect(detectHighlight(line("The demo is on March 15th."), NAMES)).toMatchObject({
      kind: "date",
      when: "on March 15th",
    });
  });

  it("ignores small talk, meeting chores and plain statements", () => {
    for (const text of [
      "Hello, let's start the meeting.",
      "Can you hear me?",
      "Right?",
      "Revenue is up twelve percent, mostly from the new Dutch customers.",
      "I'll be honest, that went well.",
      "Let me know what you think.",
      "Sure.",
    ]) {
      expect(detectHighlight(line(text), NAMES), text).toBeNull();
    }
  });
});

describe("detectHighlight: Turkish", () => {
  const tr = (text: string, speaker = "Serenay") => line(text, { language: "tr", speaker });

  it("turns -ir misin into an action with the weekday", () => {
    expect(detectHighlight(tr("Slaytları Cuma'dan önce gönderir misin?"), NAMES)).toMatchObject({
      kind: "action",
      owner: null,
      when: "Cuma'dan önce",
    });
  });

  it("gives -acağım to the speaker", () => {
    expect(detectHighlight(tr("Raporu yarın göndereceğim.", "Elif"), NAMES)).toMatchObject({
      kind: "action",
      owner: "Elif",
      when: "yarın",
    });
  });

  it("reads karar, -malıyız and -alım as a decision", () => {
    expect(detectHighlight(tr("Bütçeyi artırma kararı aldık."), NAMES)?.kind).toBe("decision");
    expect(detectHighlight(tr("Bence odayı Perşembe için ayırmalıyız."), NAMES)).toMatchObject({
      kind: "decision",
      when: "Perşembe",
    });
    expect(detectHighlight(tr("O zaman ikinci tasarımla devam edip onu yayınlayalım."), NAMES)?.kind).toBe(
      "decision",
    );
  });

  it("ignores greetings and meeting chores", () => {
    for (const text of ["Merhaba, toplantıyı başlatalım.", "Hazır mısın?", "Teşekkürler, görüşürüz."]) {
      expect(detectHighlight(tr(text), NAMES), text).toBeNull();
    }
  });
});

describe("detectHighlight: agreements and tasks handed out by name", () => {
  const tr = (text: string) => line(text, { language: "tr" });

  it("does not take a plan to check something for a decision", () => {
    expect(detectHighlight(line("Hi all. We ship on Friday, so let's check we're ready."), NAMES)?.kind).toBe("date");
    expect(detectHighlight(line("Let's go over the numbers for May."), NAMES)?.kind).not.toBe("decision");
    expect(detectHighlight(tr("Cuma günü yayına çıkıyoruz, hazır mıyız bir bakalım."), NAMES)?.kind).not.toBe("decision");
  });

  it("reads what follows a short agreement as the decision", () => {
    expect(detectHighlight(line("Deal. If the test passes, the beta goes out on Friday."), NAMES)).toMatchObject({
      kind: "decision",
      quote: "If the test passes, the beta goes out on Friday.",
      when: "on Friday",
    });
    expect(detectHighlight(line("Agreed. The old page stays for now."), NAMES)?.kind).toBe("decision");
    expect(detectHighlight(tr("Anlaştık. Test geçerse cuma günü yayındayız."), NAMES)?.kind).toBe("decision");
    expect(detectHighlight(line("Agreed."), NAMES)).toBeNull();
  });

  it("gives a named person with a deadline the task", () => {
    expect(detectHighlight(line("Doruk, numbers by Monday noon."), NAMES)).toMatchObject({
      kind: "action",
      owner: "Doruk",
      when: "by Monday",
    });
    expect(
      detectHighlight(tr("Elif, servis çarşamba akşamına kadar değişsin. Doruk, sonuçları perşembe öğlen isterim."), NAMES),
    ).toMatchObject({ kind: "action", owner: "Elif", when: "çarşamba akşamına kadar" });
  });

  it("does not turn a name and a date into a task when it is only news or a question", () => {
    expect(detectHighlight(line("Elif, the demo is on Friday."), NAMES)?.kind).toBe("date");
    expect(detectHighlight(line("Elif, are you free on Friday?"), NAMES)?.kind).toBe("question");
    expect(detectHighlight(line("Elif, that looks great."), NAMES)).toBeNull();
  });
});

describe("detectHighlight: which text is read", () => {
  it("also reads the English original under a translation", () => {
    const h = detectHighlight(
      line("Bütçe tablosunu hazırlarım.", {
        language: "tr",
        speaker: "Doruk",
        source: ["en", "I'll prepare the budget sheet."],
      }),
      NAMES,
    );
    // The quote stays in the language the viewer reads.
    expect(h).toMatchObject({ kind: "action", owner: "Doruk", quote: "Bütçe tablosunu hazırlarım." });
  });

  it("also reads the Turkish original under an English translation", () => {
    const h = detectHighlight(
      line("The room for Thursday.", {
        source: ["tr", "Perşembe için odayı ayıralım."],
      }),
      NAMES,
    );
    expect(h).toMatchObject({ kind: "decision", when: "for Thursday" });
  });

  it("does not guess in languages it has no rules for", () => {
    const h = detectHighlight(
      line("Ich schicke die Folien morgen.", { language: "de" }),
      NAMES,
    );
    expect(h).toBeNull();
  });
});

describe("collectHighlights", () => {
  it("keeps caption order and one highlight per line", () => {
    const lines: SubtitleLine[] = [
      { ...line("Let's book the room for Thursday."), id: "a", ts: 1 },
      { ...line("Revenue is up."), id: "b", ts: 2 },
      { ...line("Can you send the slides? And what about Friday?"), id: "c", ts: 3 },
    ];
    const hs = collectHighlights(lines);
    expect(hs.map((h) => [h.lineId, h.kind])).toEqual([
      ["a", "decision"],
      ["c", "action"],
    ]);
    expect(new Set(hs.map((h) => h.id)).size).toBe(hs.length);
  });

  it("finds three to five highlights of at least three kinds in the demo meeting", () => {
    let state = initialRoomState;
    for (const step of DEMO_SCRIPT) state = roomReducer(state, { type: "server", msg: step.build(1) });
    const hs = collectHighlights(state.lines, state.participants.map((p) => p.name));
    expect(hs.length).toBeGreaterThanOrEqual(3);
    expect(hs.length).toBeLessThanOrEqual(5);
    expect(new Set(hs.map((h) => h.kind)).size).toBeGreaterThanOrEqual(3);
  });
});

describe("captionAnchorId", () => {
  it("makes a safe DOM id from a line id", () => {
    expect(captionAnchorId("d7:own")).toBe("caption-d7_own");
    expect(captionAnchorId("3f2a-9c")).toBe("caption-3f2a-9c");
  });
});
