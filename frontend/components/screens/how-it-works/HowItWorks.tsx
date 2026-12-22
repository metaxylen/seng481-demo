"use client";

import { useEffect, useState, type ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { SpeakerChip, speakerTint, TINT_TEXT } from "@/components/SpeakerChip";
import { languageLabel } from "@/lib/languages";
import { peaks } from "@/lib/pipeline";
import { clipUrl, keepWhole, LANGUAGE_ORDER, type Sentence } from "@/lib/recording";
import { useClip } from "./useClip";
import "./how-it-works.css";

const BARS = 64;

/** The clip's own waveform; a flat line until it is decoded. */
function Waveform({ url }: { url: string }) {
  const [wave, setWave] = useState<{ url: string; bars: number[] } | null>(null);
  useEffect(() => {
    let gone = false;
    fetch(url)
      .then((r) => r.arrayBuffer())
      .then((data) => new OfflineAudioContext(1, 1, 44100).decodeAudioData(data))
      .then((audio) => {
        if (!gone) setWave({ url, bars: peaks(audio.getChannelData(0), BARS) });
      })
      .catch(() => {});
    return () => {
      gone = true;
    };
  }, [url]);
  const bars = wave?.url === url ? wave.bars : Array<number>(BARS).fill(0);
  return (
    <div aria-hidden="true" className="hiw-wave">
      {bars.map((v, i) => (
        <i key={i} style={{ height: `${Math.max(6, v * 100)}%` }} />
      ))}
    </div>
  );
}

function Play({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} aria-label={label} title={label} className="hiw-play">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
        {on ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" /> : <path d="M7 4.5v15l12-7.5z" />}
      </svg>
    </button>
  );
}

function Part({ title, note, children }: { title: string; note: ReactNode; children: ReactNode }) {
  return (
    <li>
      <h2>{title}</h2>
      {children}
      <p className="hiw-note">{note}</p>
    </li>
  );
}

export function HowItWorks({ sentences }: { sentences: Sentence[] }) {
  const [chosen, setChosen] = useState(0);
  const { playing, toggle, stop } = useClip();
  const sentence = sentences[chosen];
  const original = clipUrl(sentence, sentence.language);
  const reader = sentence.language === "tr" ? "en" : "tr";
  const tint = TINT_TEXT[speakerTint(sentence.speaker)];

  return (
    <div className="hiw">
      <SiteHeader />
      <main className="hiw-main">
        <h1>How it works</h1>
        <p className="hiw-lead">Follow one recorded sentence from a voice to everyone&rsquo;s screen.</p>
        <div role="group" aria-label="Choose a sentence" className="hiw-pick">
          {sentences.map((s, i) => (
            <button
              key={s.index}
              type="button"
              aria-pressed={i === chosen}
              onClick={() => {
                stop();
                setChosen(i);
              }}
            >
              {s.speaker} · {languageLabel(s.language)}
            </button>
          ))}
        </div>

        <ol className="hiw-flow">
          <Part
            title="Voice"
            note="The browser ends a sentence after 0.8 s of silence, backup: tap to record and tap to send."
          >
            <div className="hiw-voice">
              <Play on={playing === original} label="Play the original" onClick={() => toggle(original)} />
              <Waveform url={original} />
            </div>
          </Part>

          <Part title="Text" note="Gemini writes it down, backup: Whisper on the laptop.">
            <div className="hiw-line">
              <SpeakerChip name={sentence.speaker} own={false} />
              <div>
                <p className={`hiw-who ${tint}`}>{sentence.speaker}</p>
                <p className="hiw-sentence" lang={sentence.language}>
                  {keepWhole(sentence.texts[sentence.language])}
                </p>
              </div>
            </div>
          </Part>

          <Part
            title="Translation"
            note={
              <>
                Gemini translates once per language, backup: NLLB-200 on the laptop.
                <br />
                ElevenLabs reads it aloud, one voice per speaker, backup: the captions stay on screen.
              </>
            }
          >
            <ul className="hiw-list">
              {LANGUAGE_ORDER.map((l) => {
                const url = clipUrl(sentence, l);
                return (
                  <li key={l} data-original={l === sentence.language || undefined}>
                    <Play on={playing === url} label={`Play in ${languageLabel(l)}`} onClick={() => toggle(url)} />
                    <span>{languageLabel(l)}</span>
                    <p lang={l}>{keepWhole(sentence.texts[l])}</p>
                  </li>
                );
              })}
            </ul>
          </Part>

          <Part
            title="Captions"
            note="The room, the projector and phones get it over one WebSocket per person, backup: the browser reconnects by itself."
          >
            <figure className="hiw-caption">
              <p className="hiw-meta">
                <span className={tint}>{sentence.speaker}</span>
                <span className="lang-chip">
                  {sentence.language.toUpperCase()} → {reader.toUpperCase()}
                </span>
              </p>
              <p className="hiw-big" lang={reader}>
                {keepWhole(sentence.texts[reader])}
              </p>
              <p className="hiw-orig" lang={sentence.language}>
                {keepWhole(sentence.texts[sentence.language])}
              </p>
            </figure>
          </Part>
        </ol>

        <p className="hiw-foot">
          Recorded example: the team wrote and checked the sentences and translations; the voices were made beforehand
          with ElevenLabs.
        </p>
      </main>
    </div>
  );
}
