"use client";

import type { ComponentProps } from "react";
import { AssistantPanel } from "@/components/AssistantPanel";
import { useSuggestions } from "@/lib/useSuggestions";

type PanelProps = ComponentProps<typeof AssistantPanel>;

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
  return (
    <AssistantPanel
      {...panel}
      assistant={s.assistant}
      onAsk={s.ask}
      suggestions={
        s.suggestions.length > 0 ? (
          <div aria-label="Suggested questions" role="group" className="flex shrink-0 flex-wrap gap-2 px-4 py-2" lang={language}>
            {s.suggestions.map((q) => (
              <button
                key={q.key}
                type="button"
                // In the demo room a tap is answered even with the server gone.
                disabled={waiting || (!panel.canAsk && !demo)}
                onClick={() => s.tap(q.text, q.id)}
                className={
                  "suggestion rounded-full border border-white/15 text-left font-bold " +
                  (drawer ? "min-h-11 px-4 text-base" : "min-h-9 px-3 text-sm") +
                  " text-soft transition-colors hover:border-white/35 hover:text-fg disabled:opacity-40"
                }
              >
                {q.text}
              </button>
            ))}
          </div>
        ) : null
      }
    />
  );
}
