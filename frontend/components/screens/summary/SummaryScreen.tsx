"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { SiteHeader } from "@/components/SiteHeader";
import { KindIcon } from "@/components/Highlights";
import { assignTints, SpeakerChip, TINT_BG } from "@/components/SpeakerChip";
import { SPEAKERS } from "@/components/screens/problem/logic";
import { BACKEND_HTTP_URL } from "@/lib/config";
import { languageLabel } from "@/lib/languages";
import { DEMO_ROOM_ID, loadJoinInfo } from "@/lib/session";
import { summaryLabel } from "@/lib/summaryLabel";
import { speakingShares, spokenLanguages, twoSentences, type MeetingSummary } from "./model";
import styles from "./summary.module.css";

type Load =
  | { state: "loading" }
  | { state: "failed"; missing: boolean }
  | { state: "ready"; data: MeetingSummary; language: string };

export function SummaryScreen({ roomId, lang }: { roomId: string; lang?: string }) {
  const [load, setLoad] = useState<Load>({ state: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const abort = new AbortController();
    const info = loadJoinInfo();
    const language = lang ?? (info?.roomId === roomId ? info.language : "tr");
    const url = `${BACKEND_HTTP_URL}/rooms/${encodeURIComponent(roomId)}/summary?lang=${encodeURIComponent(language)}`;
    fetch(url, { signal: abort.signal, cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) return setLoad({ state: "failed", missing: res.status === 404 });
        setLoad({ state: "ready", data: (await res.json()) as MeetingSummary, language });
      })
      .catch(() => {
        if (!abort.signal.aborted) setLoad({ state: "failed", missing: false });
      });
    return () => abort.abort();
  }, [roomId, lang, attempt]);

  const router = useRouter();
  // Back keeps the finished room as it was left; opened directly, the room is opened afresh.
  const back = () =>
    window.history.length > 1 ? router.back() : router.push(`/room/${encodeURIComponent(roomId)}`);

  const data = load.state === "ready" ? load.data : null;
  const badge =
    data?.source === "recorded"
      ? "Recorded notes"
      : data?.source === "basic"
        ? summaryLabel("extractive", data.fallback_reason)
        : null;

  return (
    <div className={`cinema ${styles.screen}`}>
      <SiteHeader />
      <header className={styles.top}>
        <button type="button" className="flex min-h-11 shrink-0 items-center gap-2 rounded-full border border-white/15 px-3 text-sm font-bold text-soft transition-colors hover:bg-white/12" onClick={back}>
          <span aria-hidden="true">‹</span> Back to the meeting
        </button>
        <span className={styles.room}>{roomId}</span>
        <h1 className={styles.title}>Meeting summary</h1>
        {roomId === DEMO_ROOM_ID ? <span className={styles.note}>Recorded demo meeting</span> : null}
        {badge ? <span className={`glass ${styles.badge}`}>{badge}</span> : null}
      </header>

      {load.state === "loading" ? (
        <Message>
          <p role="status" className="flex items-center gap-3">
            <span aria-hidden="true" className="live-dot size-3 rounded-full bg-amber" />
            Preparing the summary…
          </p>
        </Message>
      ) : load.state === "failed" ? (
        <Message>
          <p role="alert">
            {load.missing ? "There is no meeting in this room." : "The summary could not be loaded."}
          </p>
          {load.missing ? null : (
            <button
              type="button"
              className="min-h-11 rounded-full bg-amber px-6 font-bold text-page"
              onClick={() => {
                setLoad({ state: "loading" });
                setAttempt((n) => n + 1);
              }}
            >
              Try again
            </button>
          )}
        </Message>
      ) : load.data.source === "empty" ? (
        <Message>
          <p>No one has spoken in this meeting yet.</p>
        </Message>
      ) : (
        <Body data={load.data} language={load.language} />
      )}
    </div>
  );
}

function Message({ children }: { children: ReactNode }) {
  return <main className={styles.message}>{children}</main>;
}

function Body({ data, language }: { data: MeetingSummary; language: string }) {
  const shares = speakingShares(data.speakers);
  const spoken = spokenLanguages(data.speakers);
  // The same five colours as on "The problem", so a person keeps one colour through the talk.
  const names = [...new Set([...SPEAKERS.map((s) => s.name), ...data.speakers.map((s) => s.name)])];
  const tints = assignTints(names.map((name) => ({ name, own: false })));
  return (
    <main className={styles.body}>
      <p className={styles.summary} lang={language}>
        {twoSentences(data.summary)}
      </p>

      <div className={styles.heroes}>
        <section aria-labelledby="decisions" className={`glass ${styles.panel}`}>
          <h2 id="decisions" className={styles.heading}>
            <KindIcon kind="decision" className="size-[1.2em]" />
            Decisions <span>{data.decisions.length}</span>
          </h2>
          {data.decisions.length > 0 ? (
            <ol className={styles.list} lang={language}>
              {data.decisions.map((decision, i) => (
                <li key={`${i}-${decision}`} className={styles.decision}>
                  <span aria-hidden="true" className={styles.number}>
                    {i + 1}
                  </span>
                  <span>{decision}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className={styles.none}>No decisions noted.</p>
          )}
        </section>

        <section aria-labelledby="tasks" className={`glass ${styles.panel}`}>
          <h2 id="tasks" className={styles.heading}>
            <KindIcon kind="action" className="size-[1.2em]" />
            Tasks <span>{data.action_items.length}</span>
          </h2>
          {data.action_items.length > 0 ? (
            <ul className={styles.list}>
              {data.action_items.map((item, i) => (
                <li key={`${i}-${item.task}`} className={styles.task}>
                  <SpeakerChip name={item.owner ?? "?"} tint={tints.get(item.owner ?? "")} size="lg" className={styles.chip} />
                  <div className={styles.taskText}>
                    <span lang={language}>{item.task}</span>
                    <span className={styles.meta}>
                      <strong>{item.owner ?? "No owner yet"}</strong>
                      {item.due ? (
                        <span className={styles.due} lang={language}>
                          {item.due}
                        </span>
                      ) : null}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className={styles.none}>No tasks noted.</p>
          )}
        </section>
      </div>

      <section aria-labelledby="spoke" className={styles.talk}>
        <div className={styles.talkHead}>
          <h2 id="spoke" className={styles.heading}>
            Who spoke
          </h2>
          <p className={styles.languages}>
            {spoken.length === 1 ? "1 language" : `${spoken.length} languages`}:{" "}
            <strong>{spoken.map(languageLabel).join(" · ")}</strong>
          </p>
        </div>
        <ul className={styles.people}>
          {(shares ?? data.speakers).map((s) => (
            <li key={s.name}>
              <SpeakerChip name={s.name} tint={tints.get(s.name)} size="lg" className={styles.chip} />
              <span className={styles.person}>
                <strong>{s.name}</strong>
                <span>{languageLabel(s.language)}</span>
              </span>
              <span className={styles.percent}>
                {"percent" in s ? `${s.percent}%` : `${s.turns} ${s.turns === 1 ? "turn" : "turns"}`}
              </span>
              {"percent" in s ? (
                <span aria-hidden="true" className={styles.bar}>
                  <span className={TINT_BG[tints.get(s.name)!]} style={{ width: `${s.percent}%` }} />
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
