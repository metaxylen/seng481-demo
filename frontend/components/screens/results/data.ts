// Every measured number on the /results screen. Paths are relative to the repository root.
// data.test.ts re-reads the source files and fails when a number here drifts from them.

export type MeasureId = "speed" | "speech" | "translation" | "tests";

// Source: docs/EVALUATION.md, "Latency after T-32", row "median of all 20 runs".
export const SPEED = { beforeMs: 2061, medianMs: 740, sttMs: 502, translateMs: 223, runs: 20 };

// Source: docs/EVALUATION.md, same table: "after" total per clip (median of 2 runs).
export const SPEED_CLIPS = [
  { lang: "Turkish", text: "Gelecek hafta müşteriyle görüşmemiz var.", ms: 743 },
  { lang: "Turkish", text: "Toplantıyı şimdi başlatalım.", ms: 751 },
  { lang: "Turkish", text: "Yarınki sunum için slaytları hazırladım mı?", ms: 842 },
  { lang: "Turkish", text: "Bütçe raporunu cuma gününe kadar göndereceğim.", ms: 763 },
  { lang: "Turkish", text: "Bu konuda herkesin fikrini almak istiyorum.", ms: 766 },
  { lang: "English", text: "We have a call with the customer next week.", ms: 729 },
  { lang: "English", text: "Let us start the meeting now.", ms: 654 },
  { lang: "English", text: "Did you finish the slides for tomorrow's presentation?", ms: 769 },
  { lang: "English", text: "I will send the budget report by Friday.", ms: 687 },
  { lang: "English", text: "I would like to hear everyone's opinion on this.", ms: 706 },
] as const;

// Source: backend/eval/results/wer.csv (10 synthetic clips per language), as percentages.
export const WER = [
  { lang: "Turkish", small: 15.6, base: 23.3 },
  { lang: "English", small: 11.4, base: 10.5 },
] as const;
export const WER_CLIPS = 10;

// Source: docs/EVALUATION.md, "Latency after T-32", transcript table, clips tr3 and tr2 (after).
export const MISHEARD = [
  {
    said: "Bütçe raporunu cuma gününe kadar göndereceğim.",
    heard: "Büyükçe raporunu cuma gününe kadar göndereceğim.",
    shown: "I'll send your big report by Friday.",
    note: "“Budget” was heard as a different word.",
  },
  {
    said: "Yarınki sunum için slaytları hazırladım mı?",
    heard: "Yarınki sunum için silah yıkları hazırladın mı?",
    shown: "Have you prepared the weapons stacks for tomorrow's presentation?",
    note: "“Slides” became “weapons stacks”.",
  },
] as const;

// Source: backend/eval/results/bleu.csv (30 sentence pairs, one reference each).
export const BLEU = [
  { pair: "Turkish → English", score: 46.22 },
  { pair: "English → Turkish", score: 32.0 },
] as const;
export const BLEU_SENTENCES = 30;

// Source: docs/EVALUATION.md, "Latency after T-32", transcript table, clips en4 and en3 (after).
// These come from the speed run, not from the 30 scored sentences.
export const TRANSLATIONS = [
  {
    verdict: "Meaning kept",
    input: "I would like to hear everyone's opinion on this.",
    output: "Bu konuda herkesin görüşünü duymak istiyorum.",
  },
  {
    verdict: "Meaning slipped: “by Friday” became “on Friday”",
    input: "I will send the budget report by Friday.",
    output: "Cuma günü bütçe raporu göndereceğim.",
  },
] as const;

// Source: docs/report/REPORT.md section 6.4, run at commit dab356b; both re-run at that commit
// on 2026-12-22 with the same counts.
export const TESTS = { backend: 453, skipped: 5, frontend: 521, frontendFiles: 55 };

// Source: docs/report/REPORT.md sections 6 and 7, docs/EVALUATION.md "What was not measured".
export const LIMITS = [
  ["Machine voices only", "No human recording was scored. All Turkish clips use one voice."],
  ["Very small tests", "One sentence can move an error rate by several points."],
  ["Backup engines", "Error rate and BLEU score the local models on earlier settings, not Gemini."],
  ["Real life is slower", "Speed leaves out the browser and network. The cloud path takes longer."],
  ["Waits for a pause", "A translated caption appears only after the speaker stops."],
  ["Still gets words wrong", "Numbers, names and special terms are the usual mistakes."],
] as const;
