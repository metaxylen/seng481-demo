// The timeline of the recorded example on "How it works": everything on screen follows from
// the milliseconds since Play was pressed. Positions are percentages of the scene box.

export type Point = { x: number; y: number };

export const SPEAKER_OUT: Point = { x: 24, y: 34 };
export const NODES = {
  writes: { x: 36.5, y: 50 },
  translates: { x: 52, y: 50 },
  whisper: { x: 36.5, y: 77 },
  nllb: { x: 52, y: 77 },
  voice: { x: 52, y: 17 },
};
export const LISTENER_X = 65;
export const listenerY = (row: number) => 11.75 + row * 25.5;

export const DUB_CLIP_MS = 3800;

/** When each thing happens, for an original clip of `clipMs`. */
export function marks(clipMs: number) {
  const leave = Math.max(2800, clipMs - 500);
  const atWrites = leave + 700;
  const leaveWrites = atWrites + 500;
  const atTranslates = leaveWrites + 600;
  const split = atTranslates + 600;
  const arrive = split + 800;
  const voice = arrive + 1100;
  const dub = voice + 400;
  return { words: clipMs - 300, leave, atWrites, leaveWrites, atTranslates, split, arrive, voice, dub, end: dub + DUB_CLIP_MS };
}

/** 0 to 1 between two moments, eased. */
export function progress(t: number, from: number, to: number): number {
  const p = Math.min(1, Math.max(0, (t - from) / (to - from)));
  return p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
}

export function between(a: Point, b: Point, p: number): Point {
  return { x: a.x + (b.x - a.x) * p, y: a.y + (b.y - a.y) * p };
}

/** A level S-curve between two points, for the thin lines. */
export function curve(a: Point, b: Point): string {
  const mid = (a.x + b.x) / 2;
  return `M ${a.x} ${a.y} C ${mid} ${a.y} ${mid} ${b.y} ${b.x} ${b.y}`;
}

/** The point at `p` on that curve, so the travelling chip stays on the line. */
export function onCurve(a: Point, b: Point, p: number): Point {
  const mid = (a.x + b.x) / 2;
  const q = 1 - p;
  return {
    x: q ** 3 * a.x + 3 * q * q * p * mid + 3 * q * p * p * mid + p ** 3 * b.x,
    y: q ** 3 * a.y + 3 * q * q * p * a.y + 3 * q * p * p * b.y + p ** 3 * b.y,
  };
}

/** How many of `count` words are lit at `t`, spread over the time between two moments. */
export function wordsShown(t: number, from: number, to: number, count: number): number {
  return Math.min(count, Math.max(0, Math.ceil(((t - from) / (to - from)) * count)));
}
