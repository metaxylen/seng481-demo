"use client";

import { useSyncExternalStore, type ComponentProps } from "react";
import { AssistantPanel } from "@/components/AssistantPanel";
import { SHOWN, SHOWN_SMALL, SMALL_SCREEN_QUERY } from "@/lib/suggestions";
import { useSuggestions } from "@/lib/useSuggestions";

type PanelProps = ComponentProps<typeof AssistantPanel>;

function subscribeSmall(onChange: () => void): () => void {
  const query = window.matchMedia(SMALL_SCREEN_QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
}

/** The card shows the long general questions under shorter names; the full one is what is asked. */
function shortLabel(text: string): string {
  if (text === "What are the action items?") return "Action items";
  if (text.startsWith("Was my name")) return "Was I mentioned?";
  return text;
}

/** The assistant card with its always-there suggested questions (lib/useSuggestions.ts). */
export function AssistantWithSuggestions({
  lines,
  demo,
  finished,
  language,
  ...panel
}: Omit<PanelProps, "suggestions"> & {
  lines: readonly { id: string }[];
  /** The recorded demo room: questions follow the script and have prepared answers. */
  demo: boolean;
  finished: boolean;
  language: string;
}) {
  const s = useSuggestions({
    assistant: panel.assistant,
    onAsk: panel.onAsk,
    lines,
    demo,
    finished,
    language,
    selfName: panel.selfName,
  });
  const waiting = s.assistant.questions.some((q) => q.answer === null);
  const drawer = panel.mode === "drawer";
  const small = useSyncExternalStore(
    subscribeSmall,
    () => window.matchMedia(SMALL_SCREEN_QUERY).matches,
    () => false,
  );
  const shown = s.suggestions.slice(0, small ? SHOWN_SMALL : SHOWN);
  return (
    <AssistantPanel
      {...panel}
      assistant={s.assistant}
      onAsk={s.ask}
      suggestions={
        shown.length > 0 ? (
          <div aria-label="Suggested questions" role="group" className={"suggestions flex shrink-0 gap-2 px-4 py-2 " + (small ? "flex-col items-start" : "flex-wrap")} lang={language}>
            {shown.map((q) => (
              <button
                key={q.key}
                title={drawer ? undefined : q.text}
                type="button"
                // In the demo room a tap is answered even with the server gone.
                disabled={waiting || (!panel.canAsk && !demo)}
                onClick={() => s.tap(q.text, q.id)}
                className={
                  "suggestion max-w-full truncate rounded-full border border-white/15 text-left font-bold " +
                  (drawer ? "min-h-11 px-4 text-base" : "min-h-9 px-3 text-sm") +
                  " text-soft transition-colors hover:border-white/35 hover:text-fg disabled:opacity-40"
                }
              >
                {drawer ? q.text : shortLabel(q.text)}
              </button>
            ))}
          </div>
        ) : null
      }
    />
  );
}
