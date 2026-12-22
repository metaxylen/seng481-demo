import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import { TeamScreen } from "@/components/screens/team/TeamScreen";

export const metadata: Metadata = { title: "About · Meeting Translate" };

export default function AboutPage() {
  return (
    <>
      <SiteHeader />
      <TeamScreen />
    </>
  );
}
