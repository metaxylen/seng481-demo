import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MODELS, peaks } from "@/lib/pipeline";
import { CLIP_NAME, clipUrl } from "@/lib/recording";
import { SILENCE_MS } from "@/lib/segmenter";

const config = readFileSync("../backend/app/config.py", "utf-8");

describe("how it works", () => {
  it("names the models the backend is configured with", () => {
    const has = (field: string, value: string) => expect(config).toContain(`${field}: str = "${value}"`);
    has("gemini_stt_model", MODELS.speech.live);
    has("whisper_model", MODELS.speech.backup);
    has("gemini_translate_model", MODELS.translation.live);
    has("nllb_model", MODELS.translation.backup);
    has("elevenlabs_model_id", MODELS.voice.live);
  });

  it("states the real pause that ends a sentence", () => {
    expect(SILENCE_MS).toBe(800);
  });

  it("scales waveform peaks to the loudest one", () => {
    expect(peaks([0, 0.25, -0.5, 0.1], 2)).toEqual([0.5, 1]);
    expect(peaks([0, 0], 2)).toEqual([0, 0]);
  });

  it("asks for clips that exist by name", () => {
    expect(clipUrl({ index: 3, language: "tr" }, "tr")).toBe("/clips/03_orig.mp3");
    expect(clipUrl({ index: 3, language: "tr" }, "de")).toBe("/clips/03_de.mp3");
    expect(CLIP_NAME.test("../secret.mp3")).toBe(false);
  });
});
