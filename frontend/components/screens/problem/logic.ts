// "The problem": one recorded line, as each participant gets it with and without the app.
import data from "./lines.json";

export type Language = "en" | "tr" | "de" | "es" | "fr";

export const LANGUAGE_NAMES: Record<Language, string> = {
  en: "English",
  tr: "Türkçe",
  de: "Deutsch",
  es: "Español",
  fr: "Français",
};

export const SPEAKERS = data.speakers as { name: string; language: Language }[];
export const TURNS = data.turns as { speaker: string; texts: Record<Language, string> }[];

/** The line shown first: the problem the meeting is about. */
export const FIRST_LINE = 3;

export type Received = {
  name: string;
  language: Language;
  speaking: boolean;
  text: string;
  textLanguage: Language;
  /** Whether this person understands what is on their screen. */
  readable: boolean;
};

export function received(line: number, translated: boolean): Received[] {
  const turn = TURNS[line];
  const spoken = SPEAKERS.find((s) => s.name === turn.speaker)!.language;
  return SPEAKERS.map(({ name, language }) => {
    const textLanguage = translated ? language : spoken;
    return {
      name,
      language,
      speaking: name === turn.speaker,
      text: turn.texts[textLanguage],
      textLanguage,
      readable: textLanguage === language,
    };
  });
}

export function stepLine(line: number, delta: number): number {
  return (line + delta + TURNS.length) % TURNS.length;
}

/** The first line a person says, preferring the first shown line when it is theirs. */
export function lineOf(name: string): number {
  if (TURNS[FIRST_LINE].speaker === name) return FIRST_LINE;
  return TURNS.findIndex((t) => t.speaker === name);
}
