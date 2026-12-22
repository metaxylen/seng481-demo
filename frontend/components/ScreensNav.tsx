"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BACKEND_WS_URL } from "@/lib/config";
import { DEMO_ROOM_PATH, keyStep, navShape, neighbour, SCREENS, walks } from "@/lib/screens";
import { DEMO_ROOM_ID } from "@/lib/session";
import "@/app/screens-nav.css";

/**
 * Once the demo meeting has been opened in this tab, a silent projector seat stays in it, so
 * walking to another screen and back does not end the recorded session or start it over.
 */
function useKeepDemo(active: boolean) {
  useEffect(() => {
    if (!active) return;
    let ws: WebSocket | null = null;
    let timer: number | undefined;
    let done = false;
    const open = () => {
      ws = new WebSocket(BACKEND_WS_URL);
      ws.onopen = () =>
        ws?.send(
          JSON.stringify({ type: "join", room_id: DEMO_ROOM_ID, name: "Screens", language: "en", tts: false, viewer: true, stage: true }),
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
  }, [active]);
}

function Arrow({ delta, pathname }: { delta: 1 | -1; pathname: string }) {
  const to = neighbour(pathname, delta);
  const label = delta < 0 ? "Previous screen" : "Next screen";
  const glyph = <span aria-hidden="true">{delta < 0 ? "‹" : "›"}</span>;
  return to ? (
    <Link href={to.href} aria-label={`${label}: ${to.label}`} title={to.label} className="sn-arrow">
      {glyph}
    </Link>
  ) : (
    <span aria-hidden="true" className="sn-arrow sn-off">
      {glyph}
    </span>
  );
}

export function ScreensNav() {
  const pathname = usePathname();
  const router = useRouter();
  const shape = navShape(pathname);
  const [keep, setKeep] = useState(false);
  if (pathname === DEMO_ROOM_PATH && !keep) setKeep(true);
  useKeepDemo(keep);

  useEffect(() => {
    if (!walks(pathname)) return;
    const onKey = (event: KeyboardEvent) => {
      // A screen with its own steps takes the key first (it calls preventDefault).
      if (event.defaultPrevented) return;
      const step = keyStep(event);
      const to = step ? neighbour(pathname, step) : null;
      if (!to) return;
      event.preventDefault();
      router.push(to.href);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pathname, router]);

  if (!shape) return null;
  const arrows = walks(pathname);
  return (
    <nav aria-label="Screens" className="sn" data-shape={shape}>
      {arrows ? <Arrow delta={-1} pathname={pathname} /> : null}
      <ul>
        {SCREENS.map((s) => (
          <li key={s.href}>
            <Link href={s.href} aria-current={s.href === pathname ? "page" : undefined} title={s.label}>
              <i aria-hidden="true" />
              <span>{s.label}</span>
            </Link>
          </li>
        ))}
      </ul>
      {arrows ? <Arrow delta={1} pathname={pathname} /> : null}
    </nav>
  );
}
