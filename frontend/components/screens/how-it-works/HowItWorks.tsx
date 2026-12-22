"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { Wordmark } from "@/components/BrandMark";
import { SpeakerChip, speakerTint, TINT_TEXT } from "@/components/SpeakerChip";
import { languageLabel } from "@/lib/languages";
import { peaks, PIPELINE, stepStage, type PipelineStage } from "@/lib/pipeline";
import { clipUrl, keepWhole, LANGUAGE_ORDER, type Sentence } from "@/lib/recording";
import { keyStep } from "@/lib/screens";
import { useClip } from "./useClip";
import "./how-it-works.css";

const BARS = 72;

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
        <i key={i} style={{ height: `${Math.max(4, v * 100)}%`, transitionDelay: `${i * 8}ms` }} />
      ))}
    </div>
  );
}

function Play({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on} className="hiw-play">
      <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
        {on ? <path d="M6 5h4v14H6zM14 5h4v14h-4z" /> : <path d="M7 4.5v15l12-7.5z" />}
      </svg>
      {label}
    </button>
  );
}

function Content({
  stage,
  sentence,
  playing,
  toggle,
}: {
  stage: PipelineStage;
  sentence: Sentence;
  playing: string | null;
  toggle: (url: string) => void;
}) {
  const original = clipUrl(sentence, sentence.language);
  const targets = LANGUAGE_ORDER.filter((l) => l !== sentence.language);
  const tint = speakerTint(sentence.speaker);
  const who = (
    <p className="hiw-who">
      <SpeakerChip name={sentence.speaker} own={false} />
      <span className={TINT_TEXT[tint]}>{sentence.speaker}</span>
      <span className="hiw-code">{languageLabel(sentence.language)}</span>
    </p>
  );
  switch (stage.key) {
    case "voice":
      return (
        <>
          {who}
          <Waveform url={original} />
          <Play on={playing === original} label="Play the original" onClick={() => toggle(original)} />
        </>
      );
    case "text":
      return (
        <>
          {who}
          <p lang={sentence.language} className="hiw-sentence">
            {keepWhole(sentence.texts[sentence.language])
              .split(" ")
              .map((word, i) => (
                <span key={i} style={{ animationDelay: `${120 + i * 90}ms` }}>
                  {word}{" "}
                </span>
              ))}
          </p>
        </>
      );
    case "translation":
      return (
        <ul className="hiw-rows">
          {LANGUAGE_ORDER.map((l, i) => (
            <li key={l} style={{ animationDelay: `${i * 110}ms` }} data-original={l === sentence.language || undefined}>
              <span className="hiw-lang">{languageLabel(l)}</span>
              <p lang={l}>{keepWhole(sentence.texts[l])}</p>
            </li>
          ))}
        </ul>
      );
    case "captions": {
      const [first, second] = targets;
      return (
        <div className="hiw-screens">
          {[
            { name: "Meeting room", langs: [first] },
            { name: "Projector", langs: [first, second] },
            { name: "Phone", langs: [second] },
          ].map((s) => (
            <figure key={s.name} data-kind={s.name}>
              <div>
                {s.langs.map((l) => (
                  <p key={l} lang={l}>
                    {keepWhole(sentence.texts[l])}
                  </p>
                ))}
              </div>
              <figcaption>{s.name}</figcaption>
            </figure>
          ))}
        </div>
      );
    }
    case "dubbing":
      return (
        <ul className="hiw-rows">
          {targets.map((l, i) => {
            const url = clipUrl(sentence, l);
            return (
              <li key={l} style={{ animationDelay: `${i * 110}ms` }}>
                <Play on={playing === url} label={languageLabel(l)} onClick={() => toggle(url)} />
                <p lang={l}>{keepWhole(sentence.texts[l])}</p>
              </li>
            );
          })}
        </ul>
      );
  }
}

function Token({ stage, sentence }: { stage: PipelineStage["key"]; sentence: Sentence }) {
  const bars = (
    <span className="hiw-mini">
      {Array.from({ length: 9 }, (_, i) => (
        <i key={i} style={{ animationDelay: `${-i * 137}ms` }} />
      ))}
    </span>
  );
  const to = LANGUAGE_ORDER.filter((l) => l !== sentence.language);
  if (stage === "voice") return bars;
  if (stage === "text") return <span className="hiw-snip">{keepWhole(sentence.texts[sentence.language])}</span>;
  if (stage === "translation") return <span className="hiw-codes">{LANGUAGE_ORDER.join(" · ")}</span>;
  if (stage === "captions") return <span className="hiw-snip">{keepWhole(sentence.texts[to[0]])}</span>;
  return bars;
}

export function HowItWorks({ sentences }: { sentences: Sentence[] }) {
  const [at, setAt] = useState(0);
  const [chosen, setChosen] = useState(0);
  const { playing, toggle, stop } = useClip();
  const sentence = sentences[chosen];
  const stage = PIPELINE[at];

  const go = (next: number) => {
    stop();
    setAt(next);
  };

  // Coming back to this screen starts the walk from the first stage again.
  useEffect(
    () => () => {
      setAt(0);
      setChosen(0);
    },
    [],
  );

  // Arrows walk the stages first; past either end the key moves on to the next screen.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const step = keyStep(event);
      const next = stepStage(at, step);
      if (!step || next === at) return;
      event.preventDefault();
      stop();
      setAt(next);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [at, stop]);

  return (
    <div className="hiw">
      <header className="hiw-top">
        <Wordmark />
      </header>
      <main className="hiw-main">
        <div className="hiw-head">
          <h1>How it works</h1>
          <div role="group" aria-label="Choose a sentence" className="hiw-pick">
            <span>Recorded sentence</span>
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
        </div>

        {/* The chosen sentence itself travels along the rail, changing shape at each stage. */}
        <div className="hiw-track" style={{ "--at": at } as CSSProperties}>
          <span aria-hidden="true" className="hiw-line" />
          <div aria-hidden="true" key={chosen} className="hiw-token" data-tint={speakerTint(sentence.speaker)}>
            <SpeakerChip name={sentence.speaker} own={false} size="sm" />
            <span key={stage.key}>
              <Token stage={stage.key} sentence={sentence} />
            </span>
          </div>
        </div>
        <ol className="hiw-rail">
          {PIPELINE.map((s, i) => (
            <li key={s.key} data-done={i < at || undefined}>
              <button type="button" aria-current={i === at ? "step" : undefined} onClick={() => go(i)}>
                {s.label}
              </button>
            </li>
          ))}
        </ol>

        <div className="hiw-body">
          <section key={`${stage.key}-${chosen}`} aria-live="polite" className="hiw-card hiw-show">
            <h2>{stage.title}</h2>
            <Content stage={stage} sentence={sentence} playing={playing} toggle={toggle} />
          </section>
          <aside className="hiw-card hiw-model">
            <div>
              <h3>In a live room</h3>
              <p className="hiw-name">{stage.live.name}</p>
              {stage.live.id ? <p className="hiw-id">{stage.live.id}</p> : null}
            </div>
            <div>
              <h3>If that fails</h3>
              <p className="hiw-name">{stage.fallback.name}</p>
            </div>
            <ul>
              {stage.facts.map((f) => (
                <li key={f}>{f}</li>
              ))}
            </ul>
          </aside>
        </div>
        <p className="hiw-note">
          Recorded example: the team wrote and checked the sentences and translations; the voices were made beforehand
          with ElevenLabs.
        </p>
      </main>
    </div>
  );
}
