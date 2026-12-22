"use client";

import { useEffect, useRef, useState } from "react";
import { cleanQuestion, type AssistantQuestion, type AssistantState } from "@/lib/assistant";
import {
  asLang,
  DEMO_QUESTIONS,
  demoSuggestions,
  demoTurn,
  isFailedAnswer,
  matchPrepared,
  roomSuggestions,
  TAPPED_WAIT_MS,
  TYPED_WAIT_MS,
} from "@/lib/suggestions";

export type ShownQuestion = AssistantQuestion & { recorded?: boolean };
type Fallback = { answer: string; wait: number };

/**
 * The questions the card offers and, in the demo room, the prepared answer that stands in when the
 * live one fails or is late. The question is always really sent; once a prepared answer is shown,
 * a later live one does not replace it.
 */
export function useSuggestions({
  assistant,
  onAsk,
  lines,
  demo,
  finished,
  language,
  selfName,
}: {
  assistant: AssistantState;
  onAsk: (question: string) => boolean;
  lines: readonly { id: string }[];
  demo: boolean;
  finished: boolean;
  language: string;
  selfName?: string;
}) {
  const turn = demo ? demoTurn(lines) : null;
  const [asked, setAsked] = useState<string[]>([]);
  const [late, setLate] = useState<ReadonlyMap<string, string>>(() => new Map());
  const [local, setLocal] = useState<ShownQuestion[]>([]); // asked while the server was unreachable
  const [fallbacks, setFallbacks] = useState<ReadonlyMap<string, Fallback>>(() => new Map()); // by question text

  // "Play again" clears the captions: the next round starts with a clean slate.
  const [hadTurn, setHadTurn] = useState(false);
  if (demo && (turn !== null) !== hadTurn) {
    setHadTurn(turn !== null);
    if (turn === null) {
      setAsked([]);
      setLocal([]);
    }
  }

  const current = useRef(assistant.questions);
  useEffect(() => {
    current.current = assistant.questions;
  }, [assistant.questions]);
  const timers = useRef(new Set<string>());
  useEffect(() => {
    for (const q of assistant.questions) {
      const fallback = fallbacks.get(q.question);
      if (q.answer !== null || !fallback || timers.current.has(q.id)) continue;
      timers.current.add(q.id);
      setTimeout(() => {
        if (current.current.find((c) => c.id === q.id)?.answer === null) {
          setLate((prev) => new Map(prev).set(q.id, fallback.answer));
        }
      }, fallback.wait);
    }
  }, [assistant.questions, fallbacks]);

  const questions: ShownQuestion[] = assistant.questions.map((q) => {
    const stored = late.get(q.id);
    if (stored !== undefined) return { ...q, answer: stored, recorded: true };
    const fallback = fallbacks.get(q.question);
    if (q.answer !== null && fallback && isFailedAnswer(q.answer)) {
      return { ...q, answer: fallback.answer, recorded: true };
    }
    return q;
  });

  function send(text: string, preparedId: string | null): boolean {
    const question = cleanQuestion(text);
    if (!question) return false;
    const prepared = !demo
      ? null
      : preparedId
        ? DEMO_QUESTIONS.find((q) => q.id === preparedId)
        : matchPrepared(question, turn);
    if (prepared) {
      const answer = prepared.a[asLang(language)];
      const wait = preparedId ? TAPPED_WAIT_MS : TYPED_WAIT_MS;
      setFallbacks((prev) => new Map(prev).set(question, { answer, wait }));
    }
    setAsked((prev) => [...prev, demo ? (prepared?.id ?? question) : question]);
    if (onAsk(question)) return true;
    if (!prepared) return false;
    setLocal((prev) => [...prev, { id: `local-${prev.length}`, question, answer: prepared.a[asLang(language)], recorded: true }]);
    return true;
  }

  const suggestions = demo
    ? demoSuggestions(turn, finished, asked).map((q) => ({ key: q.id, text: q.q[asLang(language)], id: q.id as string | null }))
    : roomSuggestions(assistant.notes, language, selfName, asked).map((text) => ({ key: text, text, id: null }));

  return {
    assistant: { ...assistant, questions: [...questions, ...local] },
    suggestions,
    ask: (text: string) => send(text, null),
    tap: (text: string, id: string | null) => send(text, id),
  };
}
