// The stages of "How it works". A test checks the model ids against backend/app/config.py.

export type PipelineStage = {
  key: "voice" | "text" | "translation" | "captions" | "dubbing";
  label: string;
  title: string;
  live: { name: string; id?: string };
  fallback: { name: string; id?: string };
  facts: string[];
};

export const PIPELINE: PipelineStage[] = [
  {
    key: "voice",
    label: "Voice",
    title: "The browser cuts speech into sentences",
    live: { name: "Voice detection in the browser" },
    fallback: { name: "Tap to record, tap to send" },
    facts: ["A sentence ends after 0.8 s of silence.", "While you talk, Whisper small shows partial words."],
  },
  {
    key: "text",
    label: "Text",
    title: "Speech becomes text",
    live: { name: "Gemini Transcribe", id: "gemini-transcribe-1" },
    fallback: { name: "Whisper small, on the laptop", id: "small" },
    facts: ["Gemini gets 4 s, then Whisper takes over."],
  },
  {
    key: "translation",
    label: "Translation",
    title: "One request, every language",
    live: { name: "Gemini Flash-Lite", id: "gemini-3.1-flash-lite" },
    fallback: { name: "NLLB-200, on the laptop", id: "facebook/nllb-200-distilled-600M" },
    facts: ["Gemini gets 3 s, then NLLB takes over.", "Translated once per language, not once per listener."],
  },
  {
    key: "captions",
    label: "Captions",
    title: "Everyone reads at the same moment",
    live: { name: "FastAPI, one WebSocket per person" },
    fallback: { name: "The browser reconnects by itself" },
    facts: ["The same line reaches room, projector and phones.", "Camera and live voice go browser to browser."],
  },
  {
    key: "dubbing",
    label: "Voice again",
    title: "The translation is read aloud",
    live: { name: "ElevenLabs Flash v2.5", id: "eleven_flash_v2_5" },
    fallback: { name: "The captions stay on screen" },
    facts: ["One voice per speaker. No voice cloning.", "Only for listeners who turn read-aloud on."],
  },
];

export function stepStage(index: number, delta: number, count = PIPELINE.length): number {
  return Math.min(count - 1, Math.max(0, index + delta));
}

/** Loudness peaks of a clip, 0 to 1, for drawing its real waveform. */
export function peaks(samples: ArrayLike<number>, bars: number): number[] {
  const size = Math.max(1, Math.floor(samples.length / bars));
  const out: number[] = [];
  for (let b = 0; b < bars; b++) {
    let max = 0;
    for (let i = b * size; i < Math.min(samples.length, (b + 1) * size); i++) max = Math.max(max, Math.abs(samples[i]));
    out.push(max);
  }
  const top = Math.max(...out, 0);
  return top > 0 ? out.map((v) => v / top) : out;
}
