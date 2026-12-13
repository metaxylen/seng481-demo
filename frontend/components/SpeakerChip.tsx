// A round chip with a speaker's initials. Yours is amber; other people get a steady tint
// from their name, so the same person keeps the same colour all meeting (chip, name and the
// thin rule beside their captions). Decorative: the name is always written next to it.
const TINTS = ["sky", "rose", "sand"] as const;

export type SpeakerTint = (typeof TINTS)[number] | "amber";

/** The colour that belongs to a speaker: amber for you, a tint picked from the name for others. */
export function speakerTint(name: string, own = false): SpeakerTint {
  if (own) return "amber";
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  return TINTS[hash % TINTS.length];
}

// Written out in full so Tailwind sees every class name.
export const TINT_TEXT: Record<SpeakerTint, string> = {
  amber: "text-amber",
  sky: "text-sky",
  rose: "text-rose",
  sand: "text-sand",
};

export const TINT_BG: Record<SpeakerTint, string> = {
  amber: "bg-amber",
  sky: "bg-sky",
  rose: "bg-rose",
  sand: "bg-sand",
};

const CHIP: Record<SpeakerTint, string> = {
  amber: "bg-amber text-page",
  sky: "bg-[#22313a] text-sky",
  rose: "bg-[#3a2a2f] text-rose",
  sand: "bg-[#35312a] text-sand",
};

const SIZE = {
  sm: "size-7 text-xs",
  md: "size-8 text-sm",
  lg: "size-10 text-base",
} as const;

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : name.trim().slice(0, 2);
  return letters.toUpperCase();
}

export function SpeakerChip({
  name,
  own = false,
  size = "md",
  className = "",
}: {
  name: string;
  own?: boolean;
  size?: keyof typeof SIZE;
  className?: string;
}) {
  return (
    <span
      aria-hidden="true"
      className={`flex shrink-0 items-center justify-center rounded-full font-display font-semibold tracking-wide ${SIZE[size]} ${CHIP[speakerTint(name, own)]} ${className}`}
    >
      {initials(name) || "?"}
    </span>
  );
}
