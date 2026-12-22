// The presentation order, and which screen an address belongs to.

import { DEMO_ROOM_ID } from "@/lib/session";

export type Screen = { href: string; label: string };

export const DEMO_ROOM_PATH = `/room/${DEMO_ROOM_ID}`;

export const SCREENS: Screen[] = [
  { href: "/", label: "Home" },
  { href: "/problem", label: "The problem" },
  { href: DEMO_ROOM_PATH, label: "Demo meeting" },
  { href: `${DEMO_ROOM_PATH}/stage`, label: "Projector view" },
  { href: `/listen/${DEMO_ROOM_ID}`, label: "Phone view" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/summary", label: "Summary" },
  { href: "/results", label: "Results" },
  { href: "/team", label: "Team" },
];

/** -1 for a screen outside the presentation (another room, the ready page): no navigation there. */
export function screenIndex(pathname: string): number {
  return SCREENS.findIndex((s) => s.href === pathname);
}

/** "bar": in the empty top right. "rail": a slim strip at the left edge, over a full screen. */
export function navShape(pathname: string): "bar" | "rail" | null {
  if (screenIndex(pathname) < 0) return null;
  return pathname.startsWith("/room/") || pathname.startsWith("/listen/") ? "rail" : "bar";
}

/** The meeting room keeps its arrow keys and gets no Previous/Next. */
export const walks = (pathname: string) => screenIndex(pathname) >= 0 && pathname !== DEMO_ROOM_PATH;

/** The screen an arrow key leads to, or null at either end. */
export function neighbour(pathname: string, delta: 1 | -1): Screen | null {
  const i = screenIndex(pathname);
  return i < 0 ? null : (SCREENS[i + delta] ?? null);
}

/** -1 or 1 for the keys that walk the presentation (arrows and presenter clickers), else 0. */
export function keyStep(event: {
  key: string;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  target?: EventTarget | null;
}): -1 | 0 | 1 {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return 0;
  const el = event.target as { tagName?: string; isContentEditable?: boolean } | null | undefined;
  if (el?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el?.tagName ?? "")) return 0;
  if (event.key === "ArrowRight" || event.key === "PageDown") return 1;
  if (event.key === "ArrowLeft" || event.key === "PageUp") return -1;
  return 0;
}
