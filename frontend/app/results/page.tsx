import type { Metadata } from "next";
import { ResultsScreen } from "@/components/screens/results/ResultsScreen";

export const metadata: Metadata = { title: "Results | Meeting Translate" };

export default function ResultsPage() {
  return <ResultsScreen />;
}
