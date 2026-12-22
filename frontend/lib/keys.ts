/** -1 or 1 for the arrow keys (and presenter clickers), else 0; never while typing. */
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
