import type { Metadata } from "next";
import { HowItWorks } from "@/components/screens/how-it-works/HowItWorks";
import { recordedSentences } from "@/lib/recordingServer";

export const metadata: Metadata = { title: "How it works · Meeting Translate" };

/** Lines 4, 5 and 1 of the recorded meeting: Turkish, German and English. */
export default function HowItWorksPage() {
  return <HowItWorks sentences={recordedSentences([3, 4, 0])} />;
}
