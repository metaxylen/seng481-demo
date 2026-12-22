/**
 * The suggested questions under the assistant card. In the recorded demo room they follow the
 * script: each question in demoQuestions.json names the line after which it can be answered, and
 * carries an answer prepared from real assistant answers for when the live call cannot deliver.
 * Elsewhere they come from what the notes hold, with no prepared answers.
 */
import data from "@/lib/demoQuestions.json";
import type { AssistantState } from "@/lib/assistant";

export type Lang = "tr" | "en" | "de" | "fr" | "es";
export type DemoQuestion = { id: string; from: number; q: Record<Lang, string>; a: Record<Lang, string> };

export const DEMO_QUESTIONS = data as DemoQuestion[];
export const SHOWN = 3;
/** On a 1440x900 screen or smaller two are offered, to leave the answer its room. */
export const SHOWN_SMALL = 2;
export const SMALL_SCREEN_QUERY = "(max-width: 1440px), (max-height: 900px)";

/** A tapped question waits this long for the live answer; a typed one is given longer. */
export const TAPPED_WAIT_MS = 6000;
export const TYPED_WAIT_MS = 12_000;

/** What the server says instead of an answer (backend/app/assistant.py). */
const FAILURES = new Set([
  "The assistant could not answer right now. Try again in a moment.",
  "One question at a time: wait for the answer, then ask again.",
  "AI assistant needs a Gemini key.",
  "Nobody has said anything yet, so there is nothing to answer from.",
]);
export const isFailedAnswer = (answer: string) => FAILURES.has(answer);

export const asLang = (code: string): Lang => (["tr", "de", "fr", "es"].includes(code) ? (code as Lang) : "en");

/** The newest recorded line on screen (ids are demo-<round>-<line>), or null before the first. */
export function demoTurn(lines: readonly { id: string }[]): number | null {
  let turn: number | null = null;
  for (const line of lines) {
    const match = /^demo-\d+-(\d+)$/.exec(line.id);
    if (match) turn = Math.max(turn ?? 0, Number(match[1]));
  }
  return turn;
}

/** After the goodbye the outcome comes first. */
const AFTER_MEETING = ["decided", "who", "fail", "dates", "lena", "camille", "friday", "when", "nodelay", "fix"];

/**
 * Up to three questions answerable now: unasked ones, the latest topic first. When they run out,
 * the ones asked longest ago come back. `asked` is oldest first.
 */
export function demoSuggestions(turn: number | null, finished: boolean, asked: readonly string[]): DemoQuestion[] {
  if (turn === null) return [];
  const open = DEMO_QUESTIONS.filter((q) => q.from <= turn);
  const rank = (q: DemoQuestion) => {
    const i = AFTER_MEETING.indexOf(q.id);
    return finished ? (i === -1 ? AFTER_MEETING.length : i) : -q.from;
  };
  const fresh = open.filter((q) => !asked.includes(q.id)).sort((a, b) => rank(a) - rank(b));
  const last = (q: DemoQuestion) => asked.lastIndexOf(q.id);
  const again = open.filter((q) => asked.includes(q.id)).sort((a, b) => last(a) - last(b));
  // The one just asked stays away until something else has been asked.
  return [...fresh, ...again.filter((q) => q.id !== asked.at(-1))].slice(0, SHOWN);
}

const words = (text: string) =>
  new Set(text.toLocaleLowerCase("tr").replace(/ı/g, "i").match(/[\p{L}\p{N}]+/gu) ?? []);

/** The prepared question a typed one clearly means: most of the words are shared. */
export function matchPrepared(text: string, turn: number | null): DemoQuestion | null {
  if (turn === null) return null;
  const typed = words(text);
  for (const question of DEMO_QUESTIONS) {
    if (question.from > turn) continue;
    for (const variant of Object.values(question.q)) {
      const wanted = words(variant);
      const shared = [...wanted].filter((w) => typed.has(w)).length;
      if (shared / (wanted.size + typed.size - shared) >= 0.7) return question;
    }
  }
  return null;
}

const GENERAL: Record<Lang, Record<"catchUp" | "decided" | "who" | "open" | "next" | "name", string>> = {
  tr: { catchUp: "Kısaca özetle", decided: "Ne karar verildi?", who: "Kim ne yapacak?", open: "Hangi konular açık kaldı?", next: "Sırada ne var?", name: "Benden bahsedildi mi?" },
  en: { catchUp: "Catch me up", decided: "What was decided?", who: "What are the action items?", open: "What is still open?", next: "What happens next?", name: "Was my name mentioned?" },
  de: { catchUp: "Fass kurz zusammen", decided: "Was wurde entschieden?", who: "Wer macht was?", open: "Was ist noch offen?", next: "Wie geht es weiter?", name: "Wurde mein Name genannt?" },
  fr: { catchUp: "Résume-moi la réunion", decided: "Qu'est-ce qui a été décidé ?", who: "Qui fait quoi ?", open: "Qu'est-ce qui reste ouvert ?", next: "Quelle est la suite ?", name: "A-t-on cité mon nom ?" },
  es: { catchUp: "Ponme al día", decided: "¿Qué se ha decidido?", who: "¿Quién hace qué?", open: "¿Qué queda pendiente?", next: "¿Qué viene ahora?", name: "¿Se ha mencionado mi nombre?" },
};

/** Questions that fit what exists so far; the same rotation as in the demo room. */
export function roomSuggestions(
  notes: AssistantState["notes"],
  language: string,
  selfName: string | undefined,
  asked: readonly string[],
): string[] {
  const t = GENERAL[asLang(language)];
  const name = selfName && asLang(language) === "en" ? `Was my name (${selfName}) mentioned?` : t.name;
  const pool = [
    ...(notes?.decisions.length ? [t.decided] : []),
    ...(notes?.action_items.length ? [t.who] : []),
    t.catchUp,
    ...(notes ? [t.open, t.next] : [t.who]),
    name,
  ];
  const fresh = pool.filter((q) => !asked.includes(q));
  const again = pool
    .filter((q) => asked.includes(q) && q !== asked.at(-1))
    .sort((a, b) => asked.lastIndexOf(a) - asked.lastIndexOf(b));
  return [...fresh, ...again].slice(0, SHOWN);
}
