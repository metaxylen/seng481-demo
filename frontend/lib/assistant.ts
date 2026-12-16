// The live AI assistant panel (T-41): notes that refresh during the meeting and "ask the meeting".
// Pure helpers and state; the panel is components/AssistantPanel.tsx.

import type { ActionItem, AnswerMessage, LiveSummaryMessage } from "@/lib/protocol";

/** The backend refuses longer questions (DESIGN.md section 6, `ask`). */
export const MAX_QUESTION_CHARS = 300;

export const OFF_NOTICE = "AI assistant needs a Gemini key.";
export const WAITING_NOTICE = "Notes appear here a few seconds after someone speaks.";

export type AssistantQuestion = {
  id: string;
  question: string;
  /** null while the answer is on its way. */
  answer: string | null;
};

export type AssistantState = {
  /** From `joined`: null before the server answered, false when no AI runs in this room. */
  available: boolean | null;
  notes: LiveSummaryMessage | null;
  questions: AssistantQuestion[];
};

export const initialAssistantState: AssistantState = { available: null, notes: null, questions: [] };

/** One-tap questions, like the presets in Zoom AI Companion's in-meeting questions. */
export function presetQuestions(selfName?: string): string[] {
  return [
    "Catch me up",
    "What are the action items?",
    selfName ? `Was my name (${selfName}) mentioned?` : "Was my name mentioned?",
  ];
}

/** The question as it will be sent, or null when it is empty or too long. */
export function cleanQuestion(text: string): string | null {
  const question = text.replace(/\s+/g, " ").trim();
  if (question.length === 0 || question.length > MAX_QUESTION_CHARS) return null;
  return question;
}

export function addQuestion(state: AssistantState, id: string, question: string): AssistantState {
  return { ...state, questions: [...state.questions, { id, question, answer: null }] };
}

/** Fills in the matching question; an answer to a question we do not know is ignored. */
export function addAnswer(state: AssistantState, msg: AnswerMessage): AssistantState {
  if (!state.questions.some((q) => q.id === msg.question_id)) return state;
  return {
    ...state,
    questions: state.questions.map((q) => (q.id === msg.question_id ? { ...q, answer: msg.text } : q)),
  };
}

/** Whether to ask is allowed right now: one question at a time, like the backend. */
export function waitingForAnswer(state: AssistantState): boolean {
  return state.questions.some((q) => q.answer === null);
}

/** "You" for your own tasks, the owner's name, or "No owner yet". */
export function ownerLabel(item: ActionItem, selfName?: string): string {
  const owner = item.owner?.trim();
  if (!owner) return "No owner yet";
  if (selfName && owner.toLocaleLowerCase() === selfName.trim().toLocaleLowerCase()) return "You";
  return owner;
}

/** "just now", "40 s ago", "3 min ago". `ts` is in seconds (server time), `nowMs` from Date.now(). */
export function updatedAgo(ts: number, nowMs: number): string {
  const seconds = Math.max(0, Math.round(nowMs / 1000 - ts));
  if (seconds < 10) return "just now";
  if (seconds < 60) return `${seconds} s ago`;
  return `${Math.floor(seconds / 60)} min ago`;
}

/** What the panel says instead of notes, or null when there are notes to show. */
export function assistantNotice(state: AssistantState): string | null {
  if (state.available === false) return OFF_NOTICE;
  if (!state.notes) return WAITING_NOTICE;
  return null;
}

/** New notes arrived since the panel was last open (for the dot on its button). */
export function hasFreshNotes(notes: LiveSummaryMessage | null, seenTs: number): boolean {
  return notes !== null && notes.ts > seenTs;
}
