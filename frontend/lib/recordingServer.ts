// Server side only: reads the backend's saved demo meeting, so there is one copy of it.

import { readFileSync } from "node:fs";
import path from "node:path";
import type { RecordedTurn, Sentence } from "@/lib/recording";

const demoDir = () => path.join(process.cwd(), "..", "backend", "app", "demo");

export function recordedSentences(indexes: number[]): Sentence[] {
  const turns: RecordedTurn[] = JSON.parse(readFileSync(path.join(demoDir(), "recording.json"), "utf-8")).turns;
  return indexes.map((index) => {
    const { speaker, language, texts } = turns[index];
    return { index, speaker, language, texts };
  });
}

export const clipPath = (name: string) => path.join(demoDir(), "audio", name);
