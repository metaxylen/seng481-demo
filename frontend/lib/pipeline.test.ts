import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { peaks, PIPELINE, stepStage } from "@/lib/pipeline";
import { CLIP_NAME, clipUrl } from "@/lib/recording";
import { SILENCE_MS } from "@/lib/segmenter";

const config = readFileSync("../backend/app/config.py", "utf-8");
const stage = (key: string) => PIPELINE.find((s) => s.key === key)!;

describe("how it works", () => {
  it("names the models the backend is configured with", () => {
    const has = (field: string, value: string) => expect(config).toContain(`${field}: str = "${value}"`);
    has("gemini_stt_model", stage("text").live.id!);
    has("whisper_model", stage("text").fallback.id!);
    has("gemini_translate_model", stage("translation").live.id!);
    has("nllb_model", stage("translation").fallback.id!);
    has("elevenlabs_model_id", stage("dubbing").live.id!);
  });

  it("states the real time limits", () => {
    expect(config).toMatch(/gemini_stt_timeout_s: float = Field\(default=4\.0/);
    expect(config).toMatch(/gemini_translate_timeout_s: float = Field\(default=3\.0/);
    expect(SILENCE_MS).toBe(800);
  });

  it("stops at both ends", () => {
    expect(stepStage(0, -1)).toBe(0);
    expect(stepStage(4, 1)).toBe(4);
    expect(stepStage(1, 1)).toBe(2);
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
