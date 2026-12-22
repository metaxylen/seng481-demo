"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BACKEND_WS_URL } from "@/lib/config";
import { DEMO_ROOM_ID } from "@/lib/session";

/**
 * Once the demo meeting has been opened in this tab, a silent projector seat stays in it, so
 * visiting another page and coming back does not end the recorded session or start it over.
 */
export function DemoKeeper() {
  const pathname = usePathname();
  const [keep, setKeep] = useState(false);
  if (pathname === `/room/${DEMO_ROOM_ID}` && !keep) setKeep(true);

  useEffect(() => {
    if (!keep) return;
    let ws: WebSocket | null = null;
    let timer: number | undefined;
    let done = false;
    const open = () => {
      ws = new WebSocket(BACKEND_WS_URL);
      ws.onopen = () =>
        ws?.send(
          JSON.stringify({ type: "join", room_id: DEMO_ROOM_ID, name: "Keeper", language: "en", tts: false, viewer: true, stage: true }),
        );
      ws.onclose = () => {
        if (!done) timer = window.setTimeout(open, 2000);
      };
    };
    open();
    return () => {
      done = true;
      window.clearTimeout(timer);
      ws?.close();
    };
  }, [keep]);

  return null;
}
