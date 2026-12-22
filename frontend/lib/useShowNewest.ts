"use client";

import { useEffect, useRef, type RefObject } from "react";

const GAP = 8;

/**
 * Keeps the newest question and its whole answer in view in the assistant's scroll area, above the
 * suggested questions: after it is asked, answered, and whenever the space or the notes above it
 * change. One taller than the space shows from its start. Scrolling by hand stops the following
 * until the next question.
 */
export function useShowNewest(thread: RefObject<HTMLDivElement | null>, asked: number, answered: number, mounted: boolean) {
  const following = useRef(false);
  const last = useRef({ asked, answered });
  useEffect(() => {
    // Not on first show: the card opens at the top, where the live notes are.
    if (asked > last.current.asked || answered > last.current.answered) following.current = true;
    last.current = { asked, answered };

    const el = thread.current;
    if (!el || asked === 0) return;
    let frame = 0;
    const show = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const item = el.querySelector('[aria-label="Questions and answers"] > li:last-child');
        if (!following.current || !item) return;
        const view = el.getBoundingClientRect();
        const box = item.getBoundingClientRect();
        el.scrollTop += box.height + 2 * GAP > view.height ? box.top - view.top - GAP : box.bottom - view.bottom + GAP;
      });
    };
    const stop = () => {
      following.current = false;
    };
    const sizes = new ResizeObserver(show);
    sizes.observe(el);
    const content = new MutationObserver(show);
    content.observe(el, { childList: true, subtree: true, characterData: true });
    const hand = ["wheel", "touchstart", "pointerdown"] as const;
    hand.forEach((type) => el.addEventListener(type, stop, { passive: true }));
    show();
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      content.disconnect();
      hand.forEach((type) => el.removeEventListener(type, stop));
    };
  }, [thread, asked, answered, mounted]);
}
