import type { SpeakerTint } from "@/components/SpeakerChip";

/** Alphabetical by first name. Every member gets the same tile; only the ring colour differs. */
export const MEMBERS: readonly { name: string; tint: SpeakerTint }[] = [
  { name: "Alparslan Kılınç", tint: "sky" },
  { name: "Doruk Bayram Kılıç", tint: "rose" },
  { name: "Semiha Çıtırkı", tint: "sand" },
  { name: "Serenay Kumandaveren", tint: "mint" },
  { name: "Yiğit Burak Çetin", tint: "lilac" },
  { name: "Zerda Güngör", tint: "amber" },
];

/** From "Future work" in section 7 of the final report. */
export const NEXT_STEPS: readonly { title: string; detail: string }[] = [
  { title: "Live captions, translated", detail: "See the words in your language while someone is still speaking." },
  { title: "Speaker-aware glossary", detail: "Keep names and domain terms right for the person saying them." },
  { title: "Human-voice evaluation", detail: "Measure accuracy on a recorded set of real voices." },
];
