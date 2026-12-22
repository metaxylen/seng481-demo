"use client";

import { useState } from "react";
import { assignTints, initials } from "@/components/SpeakerChip";
import { FIRST_LINE, LANGUAGE_NAMES, lineOf, received, SPEAKERS, stepLine, TURNS } from "./logic";
import { keepWhole } from "@/lib/recording";
import styles from "./problem.module.css";

const TINTS = assignTints(SPEAKERS.map((s) => ({ name: s.name, own: false })));

export function ProblemScreen() {
  const [translated, setTranslated] = useState(false);
  const [line, setLine] = useState(FIRST_LINE);
  const views = received(line, translated);
  const speaker = TURNS[line].speaker;
  const following = views.filter((v) => v.readable).length;

  return (
    <section id="problem" aria-label="The problem" className={`cinema ${styles.screen}`}>
      <header className={styles.top}>
        <h2 className={styles.title}>One meeting, five languages</h2>
        <div className={styles.switchBox}>
          <div className={`glass ${styles.switch}`} role="group" aria-label="State">
            <button type="button" aria-pressed={!translated} onClick={() => setTranslated(false)}>
              Without the app
            </button>
            <button type="button" aria-pressed={translated} onClick={() => setTranslated(true)}>
              With the app
            </button>
          </div>
        </div>
      </header>

      <div className={styles.main}>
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
      </div>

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
    </section>
  );
}
