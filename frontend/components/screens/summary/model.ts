import type { ActionItem, SummaryMessage } from "@/lib/protocol";

export type SummarySpeaker = { name: string; language: string; seconds: number; turns: number };

export type MeetingSummary = {
  source: "live" | "recorded" | "basic" | "empty";
  summary: string;
  decisions: string[];
  action_items: ActionItem[];
  fallback_reason: SummaryMessage["fallback_reason"];
  speakers: SummarySpeaker[];
};

/** The first two sentences: enough to read aloud from the back row. */
export function twoSentences(text: string): string {
  return text.trim().split(/(?<=[.!?])\s+/).slice(0, 2).join(" ");
}

/**
 * Whole percentages of speaking time that add up to 100 (largest remainder), most talkative first.
 * Null when any clip length is unknown: a share is measured or it is not shown.
 */
export function speakingShares(
  speakers: readonly SummarySpeaker[],
): (SummarySpeaker & { percent: number })[] | null {
  if (speakers.length === 0 || speakers.some((s) => !(s.seconds > 0))) return null;
  const total = speakers.reduce((sum, s) => sum + s.seconds, 0);
  const exact = speakers.map((s) => (s.seconds / total) * 100);
  const percent = exact.map(Math.floor);
  const missing = 100 - percent.reduce((a, b) => a + b, 0);
  exact
    .map((value, i) => ({ i, rest: value - percent[i] }))
    .sort((a, b) => b.rest - a.rest)
    .slice(0, missing)
    .forEach(({ i }) => (percent[i] += 1));
  return speakers
    .map((s, i) => ({ ...s, percent: percent[i] }))
    .sort((a, b) => b.seconds - a.seconds);
}

/** The languages that were spoken, in the order they were first heard. */
export function spokenLanguages(speakers: readonly SummarySpeaker[]): string[] {
  return [...new Set(speakers.map((s) => s.language))];
}
