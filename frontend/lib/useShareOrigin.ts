"use client";

import { useEffect, useState } from "react";
import { useOrigin } from "@/lib/useOrigin";

const LOOPBACK = /^(localhost|127\.0\.0\.1|\[::1\])$/;

/**
 * The origin to hand to other devices (QR code, printed link). A page opened on the laptop as
 * localhost would give phones an address that only means themselves, so the demo proxy
 * (scripts/demo-proxy.mjs) is asked for the laptop's network address. Without the proxy, or on
 * any other address, it is the page's own origin. "" until known.
 */
export function useShareOrigin(): string {
  const origin = useOrigin();
  const loopback = origin !== "" && LOOPBACK.test(new URL(origin).hostname);
  const [shared, setShared] = useState<string | null>(null);
  useEffect(() => {
    if (!loopback) return;
    let live = true;
    const ask = () =>
      fetch("/share-origin")
        .then((r) => (r.ok ? r.json() : null))
        .then((body) => live && setShared(typeof body?.origin === "string" ? body.origin : ""))
        .catch(() => live && setShared(""));
    void ask();
    const again = window.setInterval(ask, 10_000); // the laptop may change networks in class
    return () => {
      live = false;
      window.clearInterval(again);
    };
  }, [loopback]);
  if (!loopback) return origin;
  return shared === null ? "" : shared || origin;
}
