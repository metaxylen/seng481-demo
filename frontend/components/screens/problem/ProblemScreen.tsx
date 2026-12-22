"use client";

import { useEffect, useState } from "react";
import { assignTints, initials } from "@/components/SpeakerChip";
import { Wordmark } from "@/components/BrandMark";
import { FIRST_LINE, LANGUAGE_NAMES, lineOf, received, SPEAKERS, stepLine, TURNS } from "./logic";
import { keyStep } from "@/lib/screens";
import { keepWhole } from "@/lib/recording";
import styles from "./problem.module.css";

const TINTS = assignTints(SPEAKERS.map((s) => ({ name: s.name, own: false })));

export function ProblemScreen() {
  const [translated, setTranslated] = useState(false);
  const [line, setLine] = useState(FIRST_LINE);
  const views = received(line, translated);
  const speaker = TURNS[line].speaker;
  const following = views.filter((v) => v.readable).length;

  // Space switches the state wherever focus is (a presenter has usually just clicked a button);
  // Enter still presses the focused button. Up and down pick the line.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const delta = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
      if (e.key !== " " && !delta) return;
      e.preventDefault();
      if (delta) setLine((l) => stepLine(l, delta));
      else if (!e.repeat) setTranslated((t) => !t);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Coming back to this screen starts without the app again.
  useEffect(
    () => () => {
      setTranslated(false);
      setLine(FIRST_LINE);
    },
    [],
  );

  // The right arrow first shows the app's answer, then moves on; the left arrow does the reverse.
  useEffect(() => {
    function onStep(e: KeyboardEvent) {
      const step = keyStep(e);
      if (!step || (step === 1) === translated) return;
      e.preventDefault();
      setTranslated(step === 1);
    }
    window.addEventListener("keydown", onStep, true);
    return () => window.removeEventListener("keydown", onStep, true);
  }, [translated]);

  return (
    <div className={`cinema ${styles.screen}`}>
      <header className={styles.top}>
        <div className={styles.brand}>
          <Wordmark />
          <span className={styles.page}>The problem</span>
        </div>
        <div className={styles.switchBox}>
          <div className={`glass ${styles.switch}`} role="group" aria-label="State">
            <button type="button" aria-pressed={!translated} onClick={() => setTranslated(false)}>
              Without the app
            </button>
            <button type="button" aria-pressed={translated} onClick={() => setTranslated(true)}>
              With the app
            </button>
          </div>
          <kbd className={styles.key}>Space</kbd>
        </div>
      </header>

      <main className={styles.main}>
        <h1 className={styles.title}>One meeting, five languages</h1>

        {/* The buttons above are the keyboard path; the click here is a shortcut for the mouse. */}
        <ul className={styles.tiles} onClick={() => setTranslated((t) => !t)}>
          {views.map((v) => (
            <li
              key={v.name}
              className={styles.tile}
              data-speaking={v.speaking}
              data-readable={v.readable}
              style={{ "--tint": `var(--${TINTS.get(v.name)})` } as React.CSSProperties}
            >
              <div className={styles.who}>
                <span aria-hidden="true" className={styles.avatar}>
                  {initials(v.name)}
                </span>
                <span className={styles.name}>{v.name}</span>
                <span className={styles.language}>{LANGUAGE_NAMES[v.language]}</span>
              </div>
              <div className={styles.screenArea}>
                <span className={`lang-chip ${styles.status}`}>
                  {v.speaking
                    ? "Speaking"
                    : !v.readable
                      ? "Can’t follow"
                      : `${LANGUAGE_NAMES[views.find((s) => s.speaking)!.language]} → ${LANGUAGE_NAMES[v.language]}`}
                </span>
                <p key={`${line}-${v.textLanguage}`} lang={v.textLanguage} className={`line-in ${styles.caption}`}>
                  {keepWhole(v.text)}
                </p>
              </div>
            </li>
          ))}
        </ul>

        <p className={styles.count} data-all={translated} role="status">
          <strong>{following}</strong> of {views.length} can follow {speaker}
        </p>
      </main>

      <nav className={`glass dock ${styles.lines}`} aria-label="Line from the meeting">
        <button type="button" className={styles.arrow} aria-label="Previous line" onClick={() => setLine(stepLine(line, -1))}>
          ‹
        </button>
        {SPEAKERS.map((s) => (
          <button key={s.name} type="button" aria-pressed={s.name === speaker} onClick={() => setLine(lineOf(s.name))}>
            {s.name}
          </button>
        ))}
        <button type="button" className={styles.arrow} aria-label="Next line" onClick={() => setLine(stepLine(line, 1))}>
          ›
        </button>
        <span className={styles.position}>
          {line + 1}/{TURNS.length}
        </span>
      </nav>
    </div>
  );
}
