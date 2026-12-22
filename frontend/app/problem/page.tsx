import type { Metadata } from "next";
import { ProblemScreen } from "@/components/screens/problem/ProblemScreen";
import "../cinema.css";

export const metadata: Metadata = { title: "The problem · Meeting Translate" };

export default function ProblemPage() {
  return <ProblemScreen />;
}
