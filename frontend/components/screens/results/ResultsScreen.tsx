"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { BrandMark } from "@/components/BrandMark";
import {
  BLEU,
  BLEU_SENTENCES,
  LIMITS,
  MISHEARD,
  SPEED,
  SPEED_CLIPS,
  TESTS,
  TRANSLATIONS,
  WER,
  WER_CLIPS,
  type MeasureId,
} from "./data";
import css from "./results.module.css";

const seconds = (ms: number) => (ms / 1000).toFixed(2);

const MEASURES: { id: MeasureId; name: string; value: ReactNode; plain: string; basis: string }[] = [
  {
    id: "speed",
    name: "Speed",
    value: (
      <>
        {seconds(SPEED.medianMs)}
        <small> s</small>
      </>
    ),
    plain: "The typical wait for our server to turn a spoken sentence into a translation.",
    basis: `10 synthetic clips run twice (${SPEED.runs} runs), local models, busy laptop`,
  },
  {
    id: "speech",
    name: "Word error rate",
    value: (
      <>
        {WER[0].small}
        <small>% TR</small> {WER[1].small}
        <small>% EN</small>
      </>
    ),
    plain: "Roughly how many words in 100 are written down wrong. Lower is better.",
    basis: `Whisper small, ${WER_CLIPS} synthetic voice clips per language`,
  },
  {
    id: "translation",
    name: "Translation score (BLEU)",
    value: (
      <>
        {BLEU.map((x, i) => (
          <span key={x.pair} className={css.pair}>
            {x.score.toFixed(1)}
            <small>{i === 0 ? "TR→EN" : "EN→TR"}</small>
          </span>
        ))}
      </>
    ),
    plain: "How closely the translation matches a person's, from 0 to 100. Higher is better.",
    basis: `${BLEU_SENTENCES} sentence pairs, local backup model`,
  },
  {
    id: "tests",
    name: "Automated tests passed",
    value: (
      <>
        {TESTS.backend}
        <small> + </small>
        {TESTS.frontend}
      </>
    ),
    plain: "Checks that run by themselves and catch code that stops working.",
    basis: "Server + web app, with stand-in AI models",
  },
];

function Bar({ label, value, max, text, dim }: { label: string; value: number; max: number; text: string; dim?: boolean }) {
  return (
    <div className={css.bar}>
      <span className={css.barLabel}>{label}</span>
      <span className={css.track}>
        <span className={dim ? css.fillDim : css.fill} style={{ width: `${(value / max) * 100}%` }} />
      </span>
      <span className={css.barValue}>{text}</span>
    </div>
  );
}

function SpeedDetail() {
  const parts = [
    { name: "Total wait", before: SPEED.beforeMs, after: SPEED.medianMs },
    { name: "Speech to text", before: SPEED.beforeSttMs, after: SPEED.sttMs },
    { name: "Translation", before: SPEED.beforeTranslateMs, after: SPEED.translateMs },
  ];
  return (
    <>
      <h2 id="detail-title">Speed, before and after our work</h2>
      <div className={css.split}>
        <div>
          {parts.map((p) => (
            <div key={p.name} className={css.group}>
              <h3>{p.name}</h3>
              <Bar label="before" value={p.before} max={SPEED.beforeMs} text={`${p.before} ms`} dim />
              <Bar label="after" value={p.after} max={SPEED.beforeMs} text={`${p.after} ms`} />
            </div>
          ))}
        </div>
        <div>
          <h3>Wait per sentence, after</h3>
          <ul className={css.clips}>
            {SPEED_CLIPS.map((c) => (
              <li key={c.text}>
                <span lang={c.lang === "Turkish" ? "tr" : "en"}>{c.text}</span>
                <strong>{c.ms} ms</strong>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}

function SpeechDetail() {
  return (
    <>
      <h2 id="detail-title">Where it mishears</h2>
      <div className={css.split}>
        <div>
          {WER.map((w) => (
            <div key={w.lang} className={css.group}>
              <h3>{w.lang}</h3>
              <Bar label="small" value={w.small} max={25} text={`${w.small}%`} />
              <Bar label="base" value={w.base} max={25} text={`${w.base}%`} dim />
            </div>
          ))}
          <p className={css.note}>
            Two sizes of Whisper. Turkish scored worse, maybe partly due to its single voice. The English gap is noise.
          </p>
        </div>
        <div>
          <h3>Real mistakes from our speed test</h3>
          {MISHEARD.map((m) => (
            <div key={m.said} className={css.example}>
              <p className={css.verdict}>{m.note}</p>
              <dl>
                <dt>Said</dt>
                <dd lang="tr">{m.said}</dd>
                <dt>Heard</dt>
                <dd lang="tr">{m.heard}</dd>
                <dt>Shown</dt>
                <dd>{m.shown}</dd>
              </dl>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function TranslationDetail() {
  return (
    <>
      <h2 id="detail-title">By direction</h2>
      <div className={`${css.split} ${css.roomy}`}>
        <div>
          {BLEU.map((b) => (
            <div key={b.pair} className={css.group}>
              <h3>{b.pair}</h3>
              <Bar label="" value={b.score} max={100} text={b.score.toFixed(1)} />
            </div>
          ))}
          <p className={css.note}>
            Full bar = 100. Writing Turkish scored lower than writing English. Scored on typed text, so
            hearing mistakes are not included.
          </p>
        </div>
        <div>
          <h3>Two outputs from our speed test</h3>
          {TRANSLATIONS.map((t) => (
            <div key={t.input} className={css.example}>
              <p className={css.verdict}>{t.verdict}</p>
              <dl>
                <dt>English</dt>
                <dd>{t.input}</dd>
                <dt>Turkish</dt>
                <dd lang="tr">{t.output}</dd>
              </dl>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

function TestsDetail() {
  return (
    <>
      <h2 id="detail-title">What the tests cover</h2>
      <div className={css.two}>
        <div className={css.example}>
          <p className={css.big}>{TESTS.backend}</p>
          <h3>Server tests passed</h3>
          <p>
            {TESTS.skipped} more were skipped because they need the real models downloaded.
          </p>
        </div>
        <div className={css.example}>
          <p className={css.big}>{TESTS.frontend}</p>
          <h3>Web app tests passed</h3>
          <p>In {TESTS.frontendFiles} test files.</p>
        </div>
      </div>
      <p className={css.note}>
        Counted on the version in our final report. The stand-in models make tests repeatable, so
        they do not judge how good the speech recognition or translation is.
      </p>
    </>
  );
}

function LimitsDetail() {
  return (
    <>
      <h2 id="detail-title">What these results do not show</h2>
      <ul className={css.limits}>
        {LIMITS.map(([title, text]) => (
          <li key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </>
  );
}

const DETAILS: Record<MeasureId | "limits", () => ReactNode> = {
  limits: LimitsDetail,
  speed: SpeedDetail,
  speech: SpeechDetail,
  translation: TranslationDetail,
  tests: TestsDetail,
};

export function ResultsScreen() {
  const [open, setOpen] = useState<MeasureId | "limits">("speed");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen("speed");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const Detail = DETAILS[open];

  return (
    <div className={css.page}>
      <header className={css.top}>
        <Link href="/" className={css.brand} aria-label="Meeting Translate, home">
          <BrandMark />
          <span>Meeting Translate</span>
        </Link>
      </header>
      <main className={css.main}>
        <div className={css.head}>
          <h1>What we measured</h1>
          <p>Small tests on one laptop. Select a result to look inside.</p>
        </div>

        <div className={css.cards}>
          {MEASURES.map((m) => (
            <button
              key={m.id}
              type="button"
              className={css.card}
              aria-pressed={open === m.id}
              aria-controls="results-panel"
              onClick={() => setOpen(m.id)}
            >
              <span className={css.name}>{m.name}</span>
              <span className={css.value}>{m.value}</span>
              <span className={css.plain}>{m.plain}</span>
              <span className={css.basis}>{m.basis}</span>
            </button>
          ))}
        </div>

        <section id="results-panel" className={css.panel} aria-labelledby="detail-title">
          <button type="button" className={css.close} onClick={() => setOpen(open === "limits" ? "speed" : "limits")}>
            {open === "limits" ? "Back to speed" : "What this does not show"}
          </button>
          <div className={css.body}>
            <Detail />
          </div>
        </section>
      </main>
    </div>
  );
}
