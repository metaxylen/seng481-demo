// A round chip with a speaker's initials. Yours is amber; other people get a steady tint
// from their name, so the same person keeps the same chip all meeting. Decorative: the name
// is always written next to it.
const TINTS = ["text-sky", "text-rose", "text-sand"] as const;

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : name.trim().slice(0, 2);
  return letters.toUpperCase();
}

export function SpeakerChip({ name, own = false }: { name: string; own?: boolean }) {
  let hash = 0;
  for (const ch of name) hash = (hash * 31 + ch.charCodeAt(0)) >>> 0;
  const tone = own ? "bg-amber text-page" : `bg-raised ${TINTS[hash % TINTS.length]}`;
  return (
    <span
      aria-hidden="true"
      className={`flex size-8 shrink-0 items-center justify-center rounded-full font-display text-sm font-semibold ${tone}`}
    >
      {initials(name) || "?"}
    </span>
  );
}
