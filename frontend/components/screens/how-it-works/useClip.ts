"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** One clip at a time, started only by a click. Stops when the screen is left. */
export function useClip() {
  const audio = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState<string | null>(null);

  const stop = useCallback(() => {
    audio.current?.pause();
    audio.current = null;
    setPlaying(null);
  }, []);

  const toggle = useCallback(
    (url: string) => {
      const same = audio.current?.dataset.url === url;
      stop();
      if (same) return;
      const next = new Audio(url);
      next.dataset.url = url;
      next.onended = stop;
      audio.current = next;
      setPlaying(url);
      next.play().catch(stop);
    },
    [stop],
  );

  useEffect(() => stop, [stop]);
  return { playing, toggle, stop };
}
