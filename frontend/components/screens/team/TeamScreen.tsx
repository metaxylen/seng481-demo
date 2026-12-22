"use client";

import { useRouter } from "next/navigation";
import type { CSSProperties } from "react";
import { BrandMark } from "@/components/BrandMark";
import { initials } from "@/components/SpeakerChip";
import { TINT_VAR } from "@/components/cinema/tint";
import { DEMO_ROOM_ID, saveJoinInfo } from "@/lib/session";
import { MEMBERS, NEXT_STEPS } from "./content";
import styles from "./TeamScreen.module.css";

/** The closing screen of the presentation: the team as meeting tiles, then what comes next. */
export function TeamScreen() {
  const router = useRouter();

  function openDemo() {
    const browser = navigator.language.slice(0, 2).toLowerCase();
    const language = ["tr", "de"].includes(browser) ? browser : "en";
    const name = `Guest ${Math.floor(100 + Math.random() * 900)}`;
    // Watching first, as on the home screen: mic off and no permission prompt.
    saveJoinInfo({ roomId: DEMO_ROOM_ID, name, language, tts: true, mic: false });
    router.push("/room/" + DEMO_ROOM_ID);
  }

  return (
    <main className={styles.screen}>
      <header className={styles.header}>
        <h1 className={styles.title}>
          <BrandMark className={styles.mark} />
          Meeting Translate
        </h1>
        <p className={styles.course}>
          SENG 481 Introduction to Generative AI <strong>Team 25</strong>
        </p>
      </header>

      <ul role="list" aria-label="Team members" className={styles.grid}>
        {MEMBERS.map(({ name, tint }) => (
          <li key={name} className={styles.tile} style={{ "--tint": TINT_VAR[tint] } as CSSProperties}>
            <span aria-hidden="true" className={styles.avatar}>
              {initials(name)}
            </span>
            <span className={styles.name}>{name}</span>
          </li>
        ))}
      </ul>

      <section aria-labelledby="team-next" className={styles.next}>
        <h2 id="team-next" className={styles.nextTitle}>
          What comes next
        </h2>
        <ul role="list" className={styles.steps}>
          {NEXT_STEPS.map((step) => (
            <li key={step.title} className={styles.step}>
              <h3>{step.title}</h3>
              <p>{step.detail}</p>
            </li>
          ))}
        </ul>
      </section>

      <button type="button" onClick={openDemo} className={styles.back}>
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d="M6 4.5v15l13-7.5z" />
        </svg>
        Back to the demo meeting
      </button>
    </main>
  );
}
