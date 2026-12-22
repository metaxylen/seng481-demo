// The saved demo meeting (backend/app/demo) as data for the presentation screens.

export type RecordedTurn = { speaker: string; language: string; texts: Record<string, string> };

/** One sentence of the recording. `index` names its clips. */
export type Sentence = RecordedTurn & { index: number };

export const LANGUAGE_ORDER = ["tr", "en", "de", "es", "fr"];

/** The clip of one turn: the original voice in the spoken language, else the dubbing. */
export function clipUrl(sentence: Pick<Sentence, "index" | "language">, language: string): string {
  const kind = language === sentence.language ? "orig" : language;
  return `/clips/${String(sentence.index).padStart(2, "0")}_${kind}.mp3`;
}

/** "e-posta" must not break at its hyphen at the end of a line. */
export const keepWhole = (text: string) => text.replace(/\b([Ee])-(?=[Pp]osta|[Mm]ail)/g, "$1\u2011");

export const CLIP_NAME = /^\d{2}_(orig|tr|en|de|es|fr)\.mp3$/;
