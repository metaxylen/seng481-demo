import { Suspense } from "react";
import type { Metadata } from "next";
import { SummaryScreen } from "@/components/screens/summary/SummaryScreen";
import { DEMO_ROOM_ID } from "@/lib/session";
import "@/app/cinema.css";

export const metadata: Metadata = { title: "Meeting summary · Meeting Translate" };

type Query = Promise<{ room?: string | string[]; lang?: string | string[] }>;

// The query is request data: read it inside Suspense so the page shell can be prerendered.
async function Summary({ searchParams }: { searchParams: Query }) {
  const { room, lang } = await searchParams;
  return (
    <SummaryScreen
      roomId={(typeof room === "string" && room) || DEMO_ROOM_ID}
      lang={typeof lang === "string" ? lang : undefined}
    />
  );
}

export default function SummaryPage({ searchParams }: { searchParams: Query }) {
  return (
    <Suspense fallback={<main className="min-h-dvh" aria-busy="true" />}>
      <Summary searchParams={searchParams} />
    </Suspense>
  );
}
