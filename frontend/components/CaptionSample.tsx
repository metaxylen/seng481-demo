import { SpeakerChip, speakerTint, TINT_BG, TINT_TEXT } from "@/components/SpeakerChip";

// Static illustration of what the product does, drawn like the room's caption roll: Serenay
// speaks Turkish, Doruk (the viewer) reads English, the original words stay underneath.
// The lines come from the demo meeting. It is decorative, so it is hidden from screen readers.
function Line({
  name,
  own = false,
  time,
  text,
  source,
  newest = false,
  delay,
}: {
  name: string;
  own?: boolean;
  time: string;
  text: string;
  source?: string;
  newest?: boolean;
  delay: number;
}) {
  const tint = speakerTint(name, own);
  return (
    <div
      className="line-in grid grid-cols-[3px_1fr] gap-x-4"
      style={{ animationDelay: `${delay}ms` }}
    >
      <span className={`row-span-3 rounded-full ${TINT_BG[tint]} ${newest ? "" : "opacity-35"}`} />
      <div className="flex items-center gap-2.5 text-sm">
        <SpeakerChip name={name} own={own} size="sm" />
        <span className={`font-bold ${TINT_TEXT[tint]}`}>
          {name}
          {own ? " (you)" : ""}
        </span>
        {newest ? (
          <span className="flex h-3.5 items-end gap-[3px]">
            <span className="level-bar h-full w-[3px] rounded-full bg-sand" />
            <span className="level-bar h-full w-[3px] rounded-full bg-sand" />
            <span className="level-bar h-full w-[3px] rounded-full bg-sand" />
            <span className="level-bar h-full w-[3px] rounded-full bg-sand" />
          </span>
        ) : null}
        <span className="ml-auto tabular-nums text-muted">{time}</span>
      </div>
      <p
        className={
          "mt-1.5 font-bold " +
          (newest
            ? "text-[1.375rem] leading-snug text-fg sm:text-[1.75rem] sm:leading-tight"
            : "text-lg leading-snug text-soft")
        }
      >
        {text}
        {newest ? (
          <span className="caret ml-1 inline-block h-[0.9em] w-[3px] translate-y-[0.12em] rounded-full bg-amber" />
        ) : null}
      </p>
      {source ? (
        <p className="mt-1.5 flex items-baseline gap-2 text-sm text-muted">
          <span className="rounded border border-line px-1 font-display font-semibold tracking-wide">
            TR
          </span>
          {source}
        </p>
      ) : null}
    </div>
  );
}

export function CaptionSample() {
  return (
    <figure
      aria-hidden="true"
      className="overflow-hidden rounded-2xl border border-line bg-surface"
    >
      <div className="flex items-center gap-3 border-b border-line px-4 py-2.5 font-display text-sm font-semibold uppercase tracking-[0.14em] sm:px-5">
        <span className="flex items-center gap-2 text-amber">
          <span className="live-dot size-2 rounded-full bg-amber" />
          Live
        </span>
        <span className="text-muted">Room demo</span>
        <span className="ml-auto flex items-center gap-1.5 text-soft">
          TR <span className="text-muted">→</span> EN
        </span>
      </div>
      <div className="flex flex-col gap-4 px-4 py-4 sm:px-5">
        <Line
          name="Serenay"
          time="14:02:11"
          text="Hello, let's start the meeting."
          source="Merhaba, toplantıyı başlatalım."
          delay={150}
        />
        <Line name="Doruk" own time="14:02:14" text="Sure, I can take the first topic." delay={450} />
        <Line
          name="Serenay"
          newest
          time="14:02:19"
          text="Great. Can you walk us through last week's numbers?"
          source="Harika. Geçen haftanın rakamlarını bize anlatır mısın?"
          delay={750}
        />
      </div>
      <figcaption className="border-t border-line px-4 py-2.5 text-sm text-muted sm:px-5">
        What Doruk reads while Serenay speaks Turkish
      </figcaption>
    </figure>
  );
}
