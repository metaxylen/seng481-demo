import { SpeakerChip } from "@/components/SpeakerChip";

// Static illustration of what the product does, drawn exactly like a caption in the room:
// Serenay speaks Turkish, Doruk reads English, the original words stay underneath.
// It is decorative, so it is hidden from screen readers.
export function CaptionSample() {
  return (
    <figure aria-hidden="true" className="flex flex-col gap-3">
      <figcaption className="text-base text-muted">What Doruk reads while Serenay speaks Turkish</figcaption>
      <div className="line-in flex gap-4 border-l-[3px] border-amber pl-4" style={{ animationDelay: "200ms" }}>
        <div className="flex min-w-0 flex-col gap-2">
          <div className="flex items-center gap-3">
            <SpeakerChip name="Serenay" />
            <span className="text-base font-bold text-fg">Serenay</span>
            <span className="text-base tabular-nums text-muted">14:02:11</span>
          </div>
          <p className="text-2xl font-bold leading-snug text-fg sm:text-3xl">
            Hello, let&apos;s start the meeting.
          </p>
          <p className="text-base text-muted">
            <span className="mr-2 rounded border border-line px-1.5 py-0.5 text-sm">TR</span>
            Merhaba, toplantıyı başlatalım.
          </p>
        </div>
      </div>
    </figure>
  );
}
