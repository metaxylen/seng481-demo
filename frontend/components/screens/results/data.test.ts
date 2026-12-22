import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BLEU, BLEU_SENTENCES, MISHEARD, SPEED, SPEED_CLIPS, TESTS, TRANSLATIONS, WER, WER_CLIPS } from "./data";

const read = (file: string) => readFileSync(path.resolve(__dirname, "../../../..", file), "utf8");
const rows = (file: string) => read(file).trim().split(/\r?\n/).slice(1).map((line) => line.split(","));

describe("results data matches its sources", () => {
  it("word error rate", () => {
    const csv = rows("backend/eval/results/wer.csv");
    for (const w of WER) {
      for (const model of ["small", "base"] as const) {
        const code = w.lang === "Turkish" ? "tr" : "en";
        const row = csv.find((r) => r[0] === model && r[1] === code)!;
        expect(Number(row[2])).toBe(WER_CLIPS);
        expect(Number((Number(row[3]) * 100).toFixed(1))).toBe(w[model]);
      }
    }
  });

  it("BLEU", () => {
    const csv = rows("backend/eval/results/bleu.csv");
    expect(csv.map((r) => Number(r[2]))).toEqual(BLEU.map((b) => b.score));
    expect(csv.every((r) => Number(r[1]) === BLEU_SENTENCES)).toBe(true);
  });

  it("speed and examples", () => {
    const doc = read("docs/EVALUATION.md");
    expect(doc).toContain(`| ${SPEED.sttMs} / ${SPEED.translateMs} / ${SPEED.medianMs} |`);
    expect(doc).toContain(`/ ${SPEED.beforeMs} |`);
    for (const clip of SPEED_CLIPS) {
      const line = doc.split("\n").find((l) => l.includes(`| ${clip.text} |`))!;
      expect(line).toMatch(new RegExp(`/ ${clip.ms} \\|$`));
    }
    for (const m of MISHEARD) expect(doc).toContain(`${m.heard} → ${m.shown}`);
    for (const t of TRANSLATIONS) expect(doc).toContain(`${t.input} → ${t.output}`);
  });

  it("test counts", () => {
    const report = read("docs/report/REPORT.md");
    for (const n of [`${TESTS.backend} passed, ${TESTS.skipped} skipped`, `${TESTS.frontend} tests in ${TESTS.frontendFiles} files`]) {
      expect(report).toContain(n);
    }
  });
});
