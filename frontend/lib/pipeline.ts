// The models "How it works" names. A test checks the ids against backend/app/config.py.

export const MODELS = {
  speech: { live: "gemini-transcribe-1", backup: "small" },
  translation: { live: "gemini-3.1-flash-lite", backup: "facebook/nllb-200-distilled-600M" },
  voice: { live: "eleven_flash_v2_5" },
};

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
