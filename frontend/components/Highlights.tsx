"use client";

import { useId, useState } from "react";
import { SpeakerChip, speakerTint, TINT_TEXT } from "@/components/SpeakerChip";
import type { Highlight, HighlightKind } from "@/lib/highlights";
import { formatTime } from "@/lib/subtitles";

/*
  Live meeting highlights (T-34). Decisions, action items, questions and dates the rules in
  lib/highlights.ts picked out of the captions. Each card is a button that scrolls to its caption.
  Kinds are told apart by an icon and a word, never by colour: the speaker tints already mean
  "who", and amber means "live", so a new card arrives with an amber edge that fades.
*/

export const KIND_LABEL: Record<HighlightKind, string> = {
  decision: "Decision",
  action: "Action",
  question: "Question",
  date: "Date",
};

export function KindIcon({ kind, className = "size-4" }: { kind: HighlightKind; className?: string }) {
  const common = {
    "aria-hidden": true,
    viewBox: "0 0 20 20",
    className: `${className} shrink-0`,
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
  };
  switch (kind) {
    case "decision":
      // A stamp: settled.
      return (
        <svg {...common}>
          <path d="M7 3.5h6M10 3.5v6M5.5 9.5h9l1 4h-11z" />
          <path d="M3.5 16.5h13" />
        </svg>
      );
    case "action":
      // A hand-off arrow: someone has something to do.
      return (
        <svg {...common}>
          <path d="M3.5 10h11M10.5 5.5 15 10l-4.5 4.5" />
          <path d="M3.5 5.5v9" />
        </svg>
      );
    case "question":
      return (
        <svg {...common}>
          <path d="M7.2 7.4a2.9 2.9 0 1 1 4.2 2.6c-.9.5-1.4 1.1-1.4 2.1v.4" />
          <path d="M10 15.6v.1" strokeWidth={2.4} />
        </svg>
      );
    case "date":
      return <CalendarIcon className={className} />;
  }
}

function CalendarIcon({ className = "size-4" }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className={`${className} shrink-0`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect x="3.5" y="4.5" width="13" height="12" rx="2" />
      <path d="M3.5 8.5h13M7 2.5v3M13 2.5v3" />
    </svg>
  );
}

/** "Tomorrow" for the chip; the rest of the phrase stays as it was said. */
function capitalise(text: string): string {
  return text.charAt(0).toLocaleUpperCase() + text.slice(1);
}

/** Who said it, and for an action who it is for. */
function Byline({ h, selfName }: { h: Highlight; selfName?: string }) {
  const tint = speakerTint(h.speakerName, h.own);
  let role: string | null = null;
  if (h.kind === "action") {
    if (h.owner === h.speakerName) role = "takes it on";
    else if (h.owner) role = `asks ${h.owner === selfName ? "you" : h.owner}`;
    else role = "asks";
  }
  return (
    <span className="flex min-w-0 items-center gap-2">
      <SpeakerChip name={h.speakerName} own={h.own} size="sm" className="!size-6 !text-[0.65rem]" />
      <span className="min-w-0 truncate">
        <span className={`font-bold ${TINT_TEXT[tint]}`}>
          {h.speakerName}
          {h.own ? " (you)" : ""}
        </span>
        {role ? <span className="text-muted"> {role}</span> : null}
      </span>
    </span>
  );
}

function WhenChip({ when }: { when: string }) {
  return (
    <span className="flex shrink-0 items-center gap-1.5 rounded-md border border-line bg-surface px-2 py-0.5 text-sm font-bold text-fg">
      <CalendarIcon className="size-3.5 text-amber" />
      {capitalise(when)}
    </span>
  );
}

/**
 * The cards, newest first. `onSelect` gets the caption line id; without it the cards are plain
 * text (the recap has no captions to jump to).
 */
export function HighlightList({
  highlights,
  onSelect,
  selfName,
  newestId,
}: {
  highlights: Highlight[];
  onSelect?: (lineId: string) => void;
  selfName?: string;
  /** The card that just arrived; it gets the fading amber edge. */
  newestId?: string | null;
}) {
  return (
    <ul className="flex flex-col gap-2.5">
      {[...highlights].reverse().map((h) => {
        const body = (
          <>
            <span
              aria-hidden="true"
              className={`absolute inset-y-0 left-0 w-[3px] bg-amber ${h.id === newestId ? "hl-fresh" : "opacity-0"}`}
            />
            <span className="flex items-center gap-2 font-display text-xs font-semibold uppercase tracking-[0.16em] text-muted">
              <span className="flex size-6 items-center justify-center rounded-md border border-line bg-raised text-soft">
                <KindIcon kind={h.kind} className="size-3.5" />
              </span>
              {KIND_LABEL[h.kind]}
              <time className="ml-auto font-sans text-xs font-normal normal-case tracking-normal tabular-nums">
                {formatTime(h.ts)}
              </time>
            </span>
            <span className="line-clamp-3 text-base leading-snug text-fg [overflow-wrap:anywhere]">
              {h.quote}
            </span>
            <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 text-sm">
              <Byline h={h} selfName={selfName} />
              {h.when ? <WhenChip when={h.when} /> : null}
            </span>
          </>
        );
        const box =
          "relative flex w-full flex-col gap-2 overflow-hidden rounded-xl border border-line bg-page/70 py-3 pl-4 pr-3 text-left";
        return (
          <li key={h.id} className="hl-in">
            {onSelect ? (
              <button
                type="button"
                onClick={() => onSelect(h.lineId)}
                className={`${box} transition-colors hover:border-muted hover:bg-raised/60`}
              >
                {body}
                <span className="sr-only">Show this line in the captions</span>
              </button>
            ) : (
              <div className={box}>{body}</div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

const railTitle =
  "flex items-baseline justify-between font-display text-sm font-semibold uppercase tracking-[0.16em] text-muted";

/** Wide screens: a section of the right rail. */
export function HighlightsRail({
  highlights,
  onSelect,
  selfName,
}: {
  highlights: Highlight[];
  onSelect: (lineId: string) => void;
  selfName?: string;
}) {
  const newest = highlights.at(-1)?.id ?? null;
  return (
    <section aria-labelledby="highlights-rail-title" className="flex flex-col gap-3">
      <h2 id="highlights-rail-title" className={railTitle}>
        <span>
          Highlights{" "}
          <span className="font-sans text-xs font-normal normal-case tracking-normal">(auto-detected)</span>
        </span>
        <span className="tabular-nums">{highlights.length}</span>
      </h2>
      {highlights.length > 0 ? (
        <HighlightList highlights={highlights} onSelect={onSelect} selfName={selfName} newestId={newest} />
      ) : (
        <p className="rounded-xl border border-dashed border-line px-4 py-4 text-sm leading-relaxed text-muted">
          Decisions, action items, questions and dates appear here as people say them.
        </p>
      )}
    </section>
  );
}

/**
 * Phones and tablets: one quiet row above the talk controls ("Highlights · 3" and the newest
 * one), which opens into the list. Hidden until there is something to show.
 */
export function HighlightsStrip({
  highlights,
  onSelect,
  selfName,
}: {
  highlights: Highlight[];
  onSelect: (lineId: string) => void;
  selfName?: string;
}) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const newest = highlights.at(-1);
  if (!newest) return null;

  return (
    // The list opens upwards, into the caption area; the row stays next to the talk button.
    <div className="flex flex-col-reverse gap-2">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="relative flex min-h-11 w-full items-center gap-3 overflow-hidden rounded-lg border border-line bg-page/60 pl-3 pr-2 text-left transition-colors hover:border-muted"
      >
        {/* Re-keyed per highlight, so each new one flashes the edge once. */}
        <span key={newest.id} aria-hidden="true" className="hl-fresh absolute inset-y-0 left-0 w-[3px] bg-amber" />
        <span className="shrink-0 font-display text-xs font-semibold uppercase tracking-[0.16em] text-soft">
          Highlights <span className="text-muted">·</span>{" "}
          <span className="tabular-nums text-fg">{highlights.length}</span>
          <span className="sr-only"> (auto-detected)</span>
        </span>
        <span key={`q-${newest.id}`} className="hl-in flex min-w-0 flex-1 items-center gap-1.5 text-sm text-muted">
          <KindIcon kind={newest.kind} className="size-3.5 text-soft" />
          <span className="truncate">{newest.quote}</span>
        </span>
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className={`size-5 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5.5 12.5 10 8l4.5 4.5" />
        </svg>
      </button>
      {open ? (
        <div id={panelId} className="flex max-h-[38dvh] flex-col gap-2.5 overflow-y-auto overscroll-contain">
          <p className="font-display text-xs font-semibold uppercase tracking-[0.16em] text-muted">
            Highlights (auto-detected) &middot; tap one to find it
          </p>
          <HighlightList
            highlights={highlights}
            selfName={selfName}
            onSelect={(lineId) => {
              setOpen(false);
              onSelect(lineId);
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
