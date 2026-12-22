import type { Metadata } from "next";
import { HowItWorks } from "@/components/screens/how-it-works/HowItWorks";
import { recordedSentences } from "@/lib/recordingServer";

export const metadata: Metadata = { title: "How it works · Meeting Translate" };

/** Lines 5, 4 and 1 of the recording. German first: the sentence "The problem" opens on. */
export default function HowItWorksPage() {
  return <HowItWorks sentences={recordedSentences([4, 3, 0])} />;
}
