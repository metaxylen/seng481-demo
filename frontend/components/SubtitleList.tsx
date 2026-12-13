"use client";

import { useEffect, useRef } from "react";
import { SpeakerChip } from "@/components/SpeakerChip";
import { formatTime } from "@/lib/subtitles";
import type { SubtitleLine } from "@/lib/roomState";

export function SubtitleList({ lines }: { lines: SubtitleLine[] }) {
  const scroller = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);

  function onScroll() {
    const el = scroller.current;
    if (!el) return;
    stickToBottom.current = el.scrollHeight - el.scrollTop - el.clientHeight < 140;
  }

  useEffect(() => {
    const el = scroller.current;
    // Only follow new lines while the reader is at the bottom; never yank them back.
    if (el && stickToBottom.current) el.scrollTop = el.scrollHeight;
  }, [lines.length]);

  return (
    <div
      ref={scroller}
      onScroll={onScroll}
      role="log"
      aria-live="polite"
      aria-label="Live subtitles"
      className="min-h-0 flex-1 scroll-smooth overflow-y-auto overscroll-contain"
    >
      <div className="mx-auto flex min-h-full w-full max-w-3xl flex-col justify-end gap-8 px-5 py-8 sm:px-8 sm:py-10">
        {lines.length === 0 ? (
          <p className="max-w-md text-xl text-muted">
            Nobody has spoken yet. Hold the button below and say something.
          </p>
        ) : null}
        {lines.map((line, i) => {
          // The newest line is the live one: full-strength text and the amber marker.
          // Earlier lines step down to the soft tier so the eye stays at the bottom.
          const newest = i === lines.length - 1;
          return (
            <article
              key={line.id}
              // Your own lines sit to the right on a raised surface, like your side of a chat.
              className={`line-in flex gap-3 sm:gap-4 ${line.own ? "ml-8 sm:ml-24" : ""}`}
            >
              <span
                aria-hidden="true"
                className={`w-[3px] shrink-0 self-stretch rounded-full transition-colors duration-500 ${newest ? "bg-amber" : "bg-transparent"}`}
              />
              <div className={`min-w-0 flex-1 ${line.own ? "rounded-xl bg-raised px-4 py-3" : ""}`}>
                <header className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base">
                  <SpeakerChip name={line.speakerName} own={line.own} />
                  <span className="font-bold text-soft">
                    {line.speakerName}
                    {line.own ? " (you)" : ""}
                  </span>
                  <time className="tabular-nums text-muted">{formatTime(line.ts)}</time>
                </header>
                <p
                  className={
                    "mt-2 text-2xl font-bold leading-snug transition-colors duration-500 [overflow-wrap:anywhere] " +
                    "sm:text-[2.125rem] sm:leading-tight " +
                    (newest ? "text-fg" : "text-soft")
                  }
                >
                  {line.text}
                </p>
                {line.sourceText ? (
                  <p className="mt-2 text-base text-muted [overflow-wrap:anywhere]">
                    <span className="mr-2 rounded border border-line px-1.5 py-0.5 text-sm font-bold">
                      {(line.sourceLanguage ?? "").toUpperCase()}
                    </span>
                    {line.sourceText}
                  </p>
                ) : null}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
