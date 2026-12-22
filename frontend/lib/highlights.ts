import type { SubtitleLine } from "@/lib/roomState";

/*
  Live meeting highlights (T-34): decisions, action items, questions and dates picked out of the
  captions while people talk. Plain keyword and pattern rules, run in the browser on the text the
  viewer reads, plus the original words when they are English or Turkish. No model, no network:
  the same line always gives the same answer, and a miss is a miss. The UI says "auto-detected".
*/

export type HighlightKind = "action" | "decision" | "question" | "date";

export type Highlight = {
  /** Stable key: one highlight per caption line. */
  id: string;
  /** The caption line it came from (`SubtitleLine.id`). */
  lineId: string;
  kind: HighlightKind;
  /** The sentence that triggered it, in the language the viewer reads. */
  quote: string;
  speakerName: string;
  own: boolean;
  ts: number;
  /** Who the action is for: the speaker for "I'll ...", a named person for "Elif, can you ...". */
  owner: string | null;
  /** A day or deadline as it was said: "before Friday", "Cuma'dan önce", "next week". */
  when: string | null;
};

/** When one line has several signals, the most useful one wins. */
const PRIORITY: HighlightKind[] = ["action", "decision", "question", "date"];

/** Shorter sentences ("Right?", "Agreed.") carry nothing worth pinning. */
const MIN_WORDS = 3;

// Letters on either side mean "inside a word". JavaScript's \b only knows ASCII, which breaks
// on Turkish letters such as ç and ş, so the rules use these instead.
const START = "(?<![\\p{L}\\p{N}'])";
const END = "(?![\\p{L}\\p{N}])";

// ---------------------------------------------------------------------------------------------
// English rules
// ---------------------------------------------------------------------------------------------

/** "I'll add the chart", "I'm going to send it". Not "I'll be honest", "let me know". */
const EN_PROMISE = new RegExp(
  `${START}(?:i'll|i will|i'm going to|i am going to|i'm gonna|let me)\\s+(?!(?:be|know|see|think)${END})\\p{L}`,
  "iu",
);

/** "Can you send ...", "Elif, could you share ...", "Please book ...". */
const EN_REQUEST = new RegExp(
  `(?:^|,\\s*|${START}(?:and|so|also)\\s+)(?:please\\s+)?(?:can|could|would|will)\\s+you\\s+(?:please\\s+)?(\\p{L}+)|^please\\s+(\\p{L}+)`,
  "iu",
);
/** Requests that only keep the call going: "Can you hear me?", "Could you repeat that?". */
const EN_REQUEST_SMALL_TALK = new Set(["hear", "see", "believe", "imagine", "repeat", "be"]);

const EN_DECISION = new RegExp(
  `${START}(?:let's|let us|we'll|we will|we should|we're going to|we are going to|we're going with|` +
    `(?:we(?:'ve| have)? )?(?:decided|agreed)|the decision is|go with)${END}(.*)$`,
  "giu",
);
/** "Let's start the meeting" runs the meeting; it decides nothing. */
const EN_MEETING_CHORE =
  /^\s*(?:(?:all|just|quickly|first)\s+)?(?:start|begin|get started|kick off|move on|continue|wrap up|see|talk|recap|hear|look|take a look|go on|go ahead|be|check|make sure|find out|figure out|go over|go through|review|discuss|run through|sync|catch up)\b/i;

/** "Deal." on its own: the sentence that follows is what was agreed. */
const EN_AGREEMENT = /^(?:ok(?:ay)?,?\s+|so,?\s+)?(?:deal|agreed|decided|done deal|that settles it|it's settled)[.!]*$/i;
const TR_AGREEMENT = /^(?:(?:tamam|peki|o zaman),?\s+)?(?:anlaştık|karar verildi|tamamdır anlaştık)[.!]*$/i;

/** "Elif, switch by Wednesday.": words after the name that make it a statement about something else. */
const EN_NOT_A_TASK =
  /^(?:the|a|an|it|it's|i|i'm|i'll|we|we're|we'll|there|there's|that|that's|this|he|she|they|my|our|yes|no)\b/i;
const TR_NOT_A_TASK = /^(?:ben|biz|bu|şu|o|evet|hayır)(?![\p{L}])/iu;

const WEEKDAYS = "monday|tuesday|wednesday|thursday|friday|saturday|sunday";
const MONTHS = "january|february|march|april|may|june|july|august|september|october|november|december";
const ORDINAL = "\\d{1,2}(?:st|nd|rd|th)?";
const EN_DATE = new RegExp(
  `${START}(?:(?:by|before|until|till|on|for|this|next|due|from)\\s+)?` +
    `(?:(?:${WEEKDAYS})|(?:${MONTHS})\\s+${ORDINAL}|${ORDINAL}\\s+(?:of\\s+)?(?:${MONTHS})|the\\s+\\d{1,2}(?:st|nd|rd|th))${END}` +
    `|${START}(?:(?:by|before|until|till)\\s+)?` +
    `(?:today|tomorrow|tonight|this week|next week|next month|end of (?:the )?(?:day|week|month)|eod)${END}`,
  "iu",
);

// ---------------------------------------------------------------------------------------------
// Turkish rules (word endings, read word by word)
// ---------------------------------------------------------------------------------------------

/** "göndereceğim", "yapacağım": I will. */
const TR_PROMISE = /(?:acağ|eceğ)(?:ım|im)$/;
/** "yapacağız": we will. */
const TR_WE_WILL = /(?:acağ|eceğ)(?:ız|iz)$/;
/** "ayırmalıyız": we should. */
const TR_WE_SHOULD = /(?:malıyız|meliyiz)$/;
/** "ayıralım", "yayınlayalım": let's. */
const TR_LETS = /(?:alım|elim)$/;
/** "başlatalım", "geçelim", "bakalım" run the meeting; they decide nothing. */
const TR_MEETING_CHORE = /^(?:başla|geç|devam|bak|gel|konuş|toparla|bitir|görüş)/;
/** "gönderir misin", "anlatır mısınız": the question form of a request. */
const TR_REQUEST_PARTICLE = /^m[ıiuü]s[ıiuü]n(?:[ıiuü]z)?$/;
const TR_AORIST = /(?:[ıiuü]r|[ae]r)$/;
/** "Hazır mısın?" asks if you are ready; it asks nothing of you. */
const TR_NOT_A_REQUEST = new Set(["hazır", "var", "emin"]);

const TR_DATE = new RegExp(
  `${START}(?:(?:pazartesi|salı|çarşamba|perşembe|cumartesi|cuma|pazar)(?:'\\p{L}+)?` +
    `(?:\\s+(?:günü|sabahı?|akşamı(?:na)?|öğlen))?(?:\\s+(?:önce|kadar))?` +
    `|(?:bugün|yarın)(?:'\\p{L}+)?|haftaya|(?:gelecek|önümüzdeki) hafta|(?:hafta|ay) sonu(?:na)?` +
    `|\\d{1,2}\\s+(?:ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık))${END}`,
  "iu",
);

// ---------------------------------------------------------------------------------------------

type Signal = { kind: HighlightKind; sentence: string; promise: boolean; owner?: string };
type Lang = "en" | "tr";

function rulesFor(code: string | undefined): Lang | null {
  return code === "en" || code === "tr" ? code : null;
}

/** Curly apostrophes from phone keyboards and translators read like straight ones. */
function normalise(text: string): string {
  return text.replace(/[’‘]/g, "'").trim();
}

export function splitSentences(text: string): string[] {
  return text
    .split(/(?<=[.!?…])\s+/)
    .map((s) => s.trim())
    .filter((s) => s !== "");
}

function wordCount(sentence: string): number {
  return sentence.split(/\s+/).filter(Boolean).length;
}

function findDate(text: string, lang: Lang): string | null {
  const m = (lang === "en" ? EN_DATE : TR_DATE).exec(text);
  return m ? m[0] : null;
}

function englishKind(sentence: string): Omit<Signal, "sentence"> | null {
  if (EN_PROMISE.test(sentence)) return { kind: "action", promise: true };
  const req = EN_REQUEST.exec(sentence);
  if (req) {
    const verb = (req[1] ?? req[2]).toLowerCase();
    // Small talk is not a question worth pinning either.
    return EN_REQUEST_SMALL_TALK.has(verb) ? null : { kind: "action", promise: false };
  }
  for (const m of sentence.matchAll(EN_DECISION)) {
    if (!EN_MEETING_CHORE.test(m[1])) return { kind: "decision", promise: false };
  }
  if (sentence.endsWith("?")) return { kind: "question", promise: false };
  return null;
}

function turkishKind(sentence: string): Omit<Signal, "sentence"> | null {
  const words = sentence.toLocaleLowerCase("tr").match(/[\p{L}']+/gu) ?? [];
  const bare = words.map((w) => w.replace(/'.*$/, ""));
  if (bare.some((w) => w.length > 6 && TR_PROMISE.test(w))) return { kind: "action", promise: true };
  const asks = bare.some(
    (w, i) =>
      TR_REQUEST_PARTICLE.test(w) && i > 0 && TR_AORIST.test(bare[i - 1]) && !TR_NOT_A_REQUEST.has(bare[i - 1]),
  );
  if (asks || bare[0] === "lütfen") return { kind: "action", promise: false };
  const decides = bare.some(
    (w) =>
      w.startsWith("karar") ||
      w === "anlaştık" ||
      TR_WE_WILL.test(w) ||
      TR_WE_SHOULD.test(w) ||
      (w.length >= 6 && TR_LETS.test(w) && !TR_MEETING_CHORE.test(w)),
  );
  if (decides) return { kind: "decision", promise: false };
  if (sentence.endsWith("?")) return { kind: "question", promise: false };
  return null;
}

/** A name, a comma and a deadline: a task handed to that person, with or without "can you". */
function assignee(sentence: string, lang: Lang, names: string[]): string | null {
  if (sentence.endsWith("?") || !findDate(sentence, lang)) return null;
  const notATask = lang === "en" ? EN_NOT_A_TASK : TR_NOT_A_TASK;
  for (const name of names) {
    if (name.trim() === "") continue;
    const m = new RegExp(`^${escapeRegExp(name)}\\s*,\\s*(.+)$`, "iu").exec(sentence);
    if (m && !notATask.test(m[1])) return name;
  }
  return null;
}

/** The strongest signal in a text, sentence by sentence. */
function strongestSignal(text: string, lang: Lang, names: string[], speaker: string): Signal | null {
  let best: Signal | null = null;
  let agreed = false;
  for (const sentence of splitSentences(text)) {
    if ((lang === "en" ? EN_AGREEMENT : TR_AGREEMENT).test(sentence)) {
      agreed = true;
      continue;
    }
    if (wordCount(sentence) < MIN_WORDS) continue;
    const found = lang === "en" ? englishKind(sentence) : turkishKind(sentence);
    const owner = found?.kind === "action" ? null : assignee(sentence, lang, names);
    const signal: Signal | null = owner && owner !== speaker
      ? { kind: "action", sentence, promise: false, owner }
      : agreed && found?.kind !== "action" && found?.kind !== "question"
        ? { kind: "decision", sentence, promise: false }
        : found
          ? { ...found, sentence }
          : findDate(sentence, lang)
            ? { kind: "date", sentence, promise: false }
            : null;
    agreed = false;
    if (signal && (!best || PRIORITY.indexOf(signal.kind) < PRIORITY.indexOf(best.kind))) {
      best = signal;
    }
  }
  return best;
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** The first person (other than the speaker) named in the text: "Elif, could you ...". */
function namedPerson(texts: string[], names: string[], speaker: string): string | null {
  for (const name of names) {
    if (name === speaker || name.trim() === "") continue;
    const re = new RegExp(`${START}${escapeRegExp(name)}${END}`, "iu");
    if (texts.some((t) => re.test(t))) return name;
  }
  return null;
}

/**
 * The highlight in one caption line, or null. Reads `line.text` (what the viewer reads) and, when
 * the line is a translation, the original as well, each with the rules of its own language.
 * `names` are the people in the room, used to find whom a request is for.
 */
export function detectHighlight(line: SubtitleLine, names: string[] = []): Highlight | null {
  const text = normalise(line.text);
  const viewerLang = rulesFor(line.language);
  const original = line.sourceText ? normalise(line.sourceText) : "";
  const originalLang = original && original !== text ? rulesFor(line.sourceLanguage) : null;

  const speaker = line.speakerName;
  const fromViewer = viewerLang ? strongestSignal(text, viewerLang, names, speaker) : null;
  const fromOriginal = originalLang ? strongestSignal(original, originalLang, names, speaker) : null;
  const rank = (s: Signal | null) => (s ? PRIORITY.indexOf(s.kind) : Infinity);
  const winner = rank(fromOriginal) < rank(fromViewer) ? fromOriginal : fromViewer;
  if (!winner) return null;

  const when =
    (viewerLang ? findDate(text, viewerLang) : null) ??
    (originalLang ? findDate(original, originalLang) : null);

  let owner: string | null = null;
  if (winner.kind === "action") {
    owner = winner.promise
      ? line.speakerName
      : (winner.owner ?? namedPerson([text, original], names, line.speakerName));
  }

  return {
    id: `hl:${line.id}`,
    lineId: line.id,
    kind: winner.kind,
    // Quote what the viewer reads: the sentence that fired, or the whole line when only the
    // original fired (sentences of a translation do not line up one to one).
    quote: winner === fromViewer ? winner.sentence : text,
    speakerName: line.speakerName,
    own: line.own,
    ts: line.ts,
    owner,
    when,
  };
}

/** The DOM id of a caption line, so a highlight can scroll to it. */
export function captionAnchorId(lineId: string): string {
  return `caption-${lineId.replace(/[^A-Za-z0-9_-]/g, "_")}`;
}

/** Highlights of a whole meeting, in caption order. Speakers count as names too. */
export function collectHighlights(lines: SubtitleLine[], names: string[] = []): Highlight[] {
  const everyone = [...new Set([...names, ...lines.map((l) => l.speakerName)])];
  const found: Highlight[] = [];
  for (const line of lines) {
    const h = detectHighlight(line, everyone);
    if (h) found.push(h);
  }
  return found;
}
