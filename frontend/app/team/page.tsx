import type { Metadata } from "next";
import { TeamScreen } from "@/components/screens/team/TeamScreen";

export const metadata: Metadata = { title: "Team | Meeting Translate" };

export default function TeamPage() {
  return <TeamScreen />;
}
