"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { assignTints, initials } from "@/components/SpeakerChip";
import { TINT_VAR } from "@/components/cinema/tint";
import { languageLabel } from "@/lib/languages";
import { peaks } from "@/lib/pipeline";
import { clipUrl, keepWhole, type Sentence } from "@/lib/recording";
import {
  between,
  curve,
  LISTENER_X,
  listenerY,
  marks,
  NODES,
  onCurve,
  progress,
  SPEAKER_OUT,
  wordsShown,
} from "./scene";
import "./how-it-works.css";

/** The recorded meeting's people; the listeners keep this order. */
const PEOPLE = [
  { name: "Elif", language: "tr" },
  { name: "Mark", language: "en" },
  { name: "Lena", language: "de" },
  { name: "Lucía", language: "es" },
  { name: "Camille", language: "fr" },
];
const TINTS = assignTints(["Mark", "Elif", "Lena", "Lucía", "Camille"].map((name) => ({ name, own: false })));
const tintOf = (name: string) => ({ "--tint": TINT_VAR[TINTS.get(name)!] }) as CSSProperties;

const LEVELS_PER_SECOND = 20;
const BARS = 7;

/** The clip's own loudness over time, so the speaker's bars move with the voice. */
function useClipShape(url: string) {
  const [shape, setShape] = useState<{ url: string; levels: number[]; ms: number } | null>(null);
  useEffect(() => {
    let gone = false;
    fetch(url)
      .then((r) => r.arrayBuffer())
      .then((data) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(data))
      .then((audio) => {
        const levels = peaks(audio.getChannelData(0), Math.round(audio.duration * LEVELS_PER_SECOND));
        if (!gone) setShape({ url, levels, ms: audio.duration * 1000 });
      })
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [url]);
  return shape?.url === url ? shape : { url, levels: [], ms: 4200 };
}

const motionQuery = "(prefers-reduced-motion: reduce)";
function useReducedMotion() {
  return useSyncExternalStore(
    (notify) => {
      const q = window.matchMedia(motionQuery);
      q.addEventListener("change", notify);
      return () => q.removeEventListener("change", notify);
    },
    () => window.matchMedia(motionQuery).matches,
    () => false,
  );
}

/** Words light up one after another; the rest stay faint, so nothing ever jumps. */
function Words({ text, shown, lang }: { text: string; shown: number; lang: string }) {
  return (
    <p lang={lang} className="hs-words">
      {keepWhole(text)
        .split(" ")
        .map((word, i) => (
          <span key={i} data-on={i < shown || undefined}>
            {word}{" "}
          </span>
        ))}
    </p>
  );
}

function Node({ at, name, does, state }: { at: { x: number; y: number }; name: string; does: string; state: string }) {
  return (
    <div className="hs-node" data-state={state} style={{ left: `${at.x}%`, top: `${at.y}%` }}>
      <strong>{name}</strong>
      <span>{does}</span>
    </div>
  );
}

export function HowItWorks({ sentences }: { sentences: Sentence[] }) {
  const [chosen, setChosen] = useState(0);
  const [picking, setPicking] = useState(false);
  const [down, setDown] = useState(false);
  /** null: not played yet. */
  const [time, setTime] = useState<number | null>(null);
  const [running, setRunning] = useState(false);
  /** A single clip a tile was clicked for. */
  const [heard, setHeard] = useState<string | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);
  const frame = useRef(0);
  const reduced = useReducedMotion();

  const sentence = sentences[chosen];
  const original = clipUrl(sentence, sentence.language);
  const shape = useClipShape(original);
  const m = marks(shape.ms);
  const listeners = PEOPLE.filter((p) => p.name !== sentence.speaker).slice(0, 4);
  const dubFor = listeners[0];
  const t = reduced ? m.end : (time ?? -1);

  const silence = useCallback(() => {
    cancelAnimationFrame(frame.current);
    audio.current?.pause();
    audio.current = null;
    setHeard(null);
    setRunning(false);
  }, []);
  // Leaving the page stops everything and puts the scene back to calm.
  useEffect(
    () => () => {
      silence();
      setTime(null);
    },
    [silence],
  );

  const sound = (url: string, done?: () => void) => {
    audio.current?.pause();
    const next = new Audio(url);
    next.onended = () => done?.();
    audio.current = next;
    next.play().catch(() => done?.());
  };

  const play = () => {
    silence();
    sound(original);
    if (reduced) return;
    setRunning(true);
    let start: number | null = null;
    let dubbed = false;
    const tick = (now: number) => {
      start ??= now;
      const elapsed = now - start;
      if (!dubbed && elapsed >= m.dub) {
        dubbed = true;
        sound(clipUrl(sentence, dubFor.language));
      }
      setTime(Math.min(elapsed, m.end));
      if (elapsed < m.end) frame.current = requestAnimationFrame(tick);
      else setRunning(false);
    };
    frame.current = requestAnimationFrame(tick);
  };

  const listen = (language: string) => {
    silence();
    setTime(m.end);
    setHeard(language);
    sound(clipUrl(sentence, language), () => setHeard(null));
  };

  const pick = (i: number) => {
    silence();
    setTime(null);
    setChosen(i);
    setPicking(false);
  };

  const speaking = (running && t < shape.ms) || heard === sentence.language;
  const level = Math.floor((t / 1000) * LEVELS_PER_SECOND);
  const writes = down ? NODES.whisper : NODES.writes;
  const translates = down ? NODES.nllb : NODES.translates;
  const tileAt = (row: number) => ({ x: LISTENER_X, y: listenerY(row) });
  const words = keepWhole(sentence.texts[sentence.language]).split(" ").length;

  /** A node is lit from the moment the sentence reaches it. */
  const lit = (from: number, backup: boolean) => (backup !== down ? "off" : t >= from ? "lit" : "calm");

  // The travelling chip: one before the split, four after it.
  const chips: { x: number; y: number; code: string }[] = [];
  if (running) {
    const code = sentence.language.toUpperCase();
    if (t >= m.leave && t < m.atWrites) chips.push({ ...onCurve(SPEAKER_OUT, writes, progress(t, m.leave, m.atWrites)), code });
    else if (t >= m.leaveWrites && t < m.atTranslates)
      chips.push({ ...between(writes, translates, progress(t, m.leaveWrites, m.atTranslates)), code });
    else if (t >= m.split && t < m.arrive)
      listeners.forEach((p, row) =>
        chips.push({ ...onCurve(translates, tileAt(row), progress(t, m.split, m.arrive)), code: p.language.toUpperCase() }),
      );
  }

  const line = (key: string, d: string, on: boolean, faint = false) => (
    <path key={key} d={d} data-on={on || undefined} data-faint={faint || undefined} vectorEffect="non-scaling-stroke" />
  );

  return (
    <div className="hs">
      <SiteHeader />
      <main className="hs-main">
        <h1 className="sr-only">How it works</h1>
        <div className="hs-scene">
          <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none" className="hs-lines">
            {line("in", curve(SPEAKER_OUT, writes), t >= m.leave)}
            {line("on", curve(writes, translates), t >= m.leaveWrites)}
            {listeners.map((p, row) => line(p.name, curve(translates, tileAt(row)), t >= m.split))}
            {line("b1", curve(SPEAKER_OUT, down ? NODES.writes : NODES.whisper), false, true)}
            {line("b2", `M ${NODES.writes.x} ${NODES.writes.y} L ${NODES.whisper.x} ${NODES.whisper.y}`, false, true)}
            {line("b3", `M ${NODES.translates.x} ${NODES.translates.y} L ${NODES.nllb.x} ${NODES.nllb.y}`, false, true)}
            {line("v1", curve(translates, NODES.voice), t >= m.voice)}
            {line("v2", curve(NODES.voice, tileAt(0)), t >= m.voice)}
          </svg>

          <div className="hs-speaker" style={tintOf(sentence.speaker)}>
            <div className="hs-tile" data-speaking={speaking || undefined}>
              <button
                type="button"
                className="hs-who"
                aria-expanded={picking}
                aria-label={`Speaker: ${sentence.speaker}. Choose another`}
                onClick={() => setPicking(!picking)}
              >
                <span aria-hidden="true" className="hs-avatar">
                  {initials(sentence.speaker)}
                </span>
                <span className="hs-name">
                  {sentence.speaker}
                  <span className="lang-chip">{sentence.language.toUpperCase()}</span>
                </span>
              </button>
              <span aria-hidden="true" className="hs-bars">
                {Array.from({ length: BARS }, (_, i) => (
                  <i
                    key={i}
                    style={{ height: `${speaking ? 18 + 82 * (shape.levels[level - i] ?? (heard ? 0.6 : 0)) : 18}%` }}
                  />
                ))}
              </span>
              {picking ? (
                <div className="hs-pick">
                  {sentences.map((s, i) => (
                    <button key={s.index} type="button" aria-pressed={i === chosen} onClick={() => pick(i)}>
                      {s.speaker} · {languageLabel(s.language)}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>
            <Words
              lang={sentence.language}
              text={sentence.texts[sentence.language]}
              shown={wordsShown(t, 0, m.words, words)}
            />
          </div>

          <Node at={NODES.writes} name="Gemini" does="writes it down" state={lit(m.atWrites, false)} />
          <Node at={NODES.whisper} name="Whisper" does="backup, on the laptop" state={down ? lit(m.atWrites, true) : "off"} />
          <Node at={NODES.translates} name="Gemini" does="translates" state={lit(m.atTranslates, false)} />
          <Node at={NODES.nllb} name="NLLB-200" does="backup, on the laptop" state={down ? lit(m.atTranslates, true) : "off"} />
          <Node at={NODES.voice} name="ElevenLabs" does="reads it aloud" state={t >= m.voice ? "lit" : "calm"} />

          {listeners.map((p, row) => {
            const reading = heard === p.language || (running && row === 0 && t >= m.dub);
            const count = keepWhole(sentence.texts[p.language]).split(" ").length;
            return (
              <button
                key={p.name}
                type="button"
                className="hs-tile hs-listener"
                data-lit={t >= m.arrive || undefined}
                data-speaking={reading || undefined}
                style={{ ...tintOf(p.name), top: `${listenerY(row)}%` }}
                onClick={() => listen(p.language)}
                title={`Play in ${languageLabel(p.language)}`}
              >
                <span className="hs-person">
                  <span aria-hidden="true" className="hs-avatar">
                    {initials(p.name)}
                  </span>
                  <span className="hs-name">
                    {p.name}
                    <span className="lang-chip">{p.language.toUpperCase()}</span>
                  </span>
                </span>
                <Words lang={p.language} text={sentence.texts[p.language]} shown={wordsShown(t, m.arrive, m.voice, count)} />
              </button>
            );
          })}

          {chips.map((c, i) => (
            <span key={i} aria-hidden="true" className="hs-chip" style={{ left: `${c.x}%`, top: `${c.y}%` }}>
              <i />
              <i />
              <b>{c.code}</b>
            </span>
          ))}
        </div>

        <div className="hs-foot">
          <span className="hs-label">Recorded example</span>
          <button type="button" className="hs-play" onClick={play}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
              <path d="M7 4.5v15l12-7.5z" />
            </svg>
            {time === null ? "Play" : "Play again"}
          </button>
          <button type="button" role="switch" aria-checked={down} className="hs-switch" onClick={() => setDown(!down)}>
            <i aria-hidden="true" />
            Gemini down
          </button>
        </div>
      </main>
    </div>
  );
}
