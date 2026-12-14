"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { TTS_ENABLED } from "@/lib/config";
import { friendlyError, JOIN_ERROR_KEY } from "@/lib/errorMessages";
import { parseInviteRoom } from "@/lib/invite";
import { validateJoinInput, type JoinErrors } from "@/lib/joinValidation";
import { LANGUAGES } from "@/lib/languages";
import { loadJoinInfo, saveJoinInfo } from "@/lib/session";

const noopSubscribe = () => () => {};
const cannotRecord = () => typeof MediaRecorder === "undefined";

type Field = "room" | "name" | "language";

/** Which field a refused join is about, so its message sits under that field. */
function fieldFor(code: string): Field {
  if (code === "name_taken" || code === "invalid_name") return "name";
  if (code === "unsupported_language") return "language";
  return "room"; // invalid_room_id, room_full, meeting_ended
}

/** Reads and removes the join error the room page left behind (browser only). */
function takeJoinError(): string | null {
  try {
    const code = sessionStorage.getItem(JOIN_ERROR_KEY);
    sessionStorage.removeItem(JOIN_ERROR_KEY);
    return code;
  } catch {
    return null;
  }
}

const fieldBase =
  "w-full rounded-lg border border-line bg-page px-4 text-fg " +
  "focus-visible:border-amber focus-visible:outline-offset-1 " +
  "placeholder:text-muted transition-colors hover:border-muted " +
  "aria-[invalid=true]:border-danger";
const fieldClass = fieldBase + " h-12 text-base";
// The language is the one choice that changes what you see, so it gets the biggest control.
const selectClass = fieldBase + " h-14 appearance-none bg-no-repeat pr-10 text-lg font-bold";

const labelClass = "text-base font-bold text-fg";
const errorClass = "text-base text-danger";

export function JoinForm() {
  const router = useRouter();
  const [errors, setErrors] = useState<JoinErrors>({});
  const roomRef = useRef<HTMLInputElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const languageRef = useRef<HTMLSelectElement>(null);
  // The server refused the last join: its message sits under that field until the next submit.
  const [serverError, setServerError] = useState<{ field: Field; text: string } | null>(null);
  // false on the server, real value in the browser, without a hydration mismatch.
  const noRecorder = useSyncExternalStore(noopSubscribe, cannotRecord, () => false);

  useEffect(() => {
    const code = takeJoinError();
    if (!code) {
      const invitedRoom = parseInviteRoom(window.location.search);
      if (invitedRoom && roomRef.current && !roomRef.current.value) {
        roomRef.current.value = invitedRoom;
        nameRef.current?.focus();
      }
      return;
    }
    // Put back what the user typed, so only the refused field needs a change.
    const last = loadJoinInfo();
    if (last) {
      if (roomRef.current) roomRef.current.value = last.roomId;
      if (nameRef.current) nameRef.current.value = last.name;
      if (languageRef.current) languageRef.current.value = last.language;
    }
    const field = fieldFor(code);
    // sessionStorage exists only in the browser, so this cannot happen during render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setServerError({ field, text: friendlyError(code) });
    ({ room: roomRef, name: nameRef, language: languageRef })[field].current?.focus();
  }, []);

  function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setServerError(null);
    const form = new FormData(event.currentTarget);
    const roomId = String(form.get("room") ?? "").trim();
    const name = String(form.get("name") ?? "").trim();
    const language = String(form.get("language") ?? LANGUAGES[0].code);
    const tts = TTS_ENABLED && form.get("tts") === "on";

    const found = validateJoinInput(roomId, name);
    setErrors(found);
    if (found.roomId) return roomRef.current?.focus();
    if (found.name) return nameRef.current?.focus();

    saveJoinInfo({ roomId, name, language, tts });
    router.push("/room/" + encodeURIComponent(roomId));
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex w-full flex-col gap-6 rounded-2xl border border-line bg-surface p-6 sm:p-8"
    >
      <div className="-mx-6 -mt-6 flex items-center justify-between border-b border-line px-6 py-4 sm:-mx-8 sm:-mt-8 sm:px-8">
        <h2 className="text-2xl font-semibold tracking-tight">Join a room</h2>
        <span className="text-sm text-muted">No sign-up</span>
      </div>
      {noRecorder ? (
        <p
          role="alert"
          className="rounded-lg border border-danger/60 bg-danger/10 px-4 py-3 text-base text-fg"
        >
          This browser cannot record audio. Use Chrome, Edge, Firefox or Safari.
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <label htmlFor="room" className={labelClass}>
          Room
        </label>
        <input
          ref={roomRef}
          id="room"
          name="room"
          placeholder="demo"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          maxLength={40}
          aria-invalid={errors.roomId || serverError?.field === "room" ? true : undefined}
          aria-describedby={
            errors.roomId
              ? "room-error"
              : serverError?.field === "room"
                ? "room-server-error"
                : "room-hint"
          }
          className={fieldClass}
        />
        {errors.roomId ? (
          <p id="room-error" role="alert" className={errorClass}>
            {errors.roomId}
          </p>
        ) : serverError?.field === "room" ? (
          <p id="room-server-error" role="alert" className={errorClass}>
            {serverError.text}
          </p>
        ) : (
          <p id="room-hint" className="text-base text-muted">
            Share this name with the others. A new room is created if it does not exist.
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="name" className={labelClass}>
          Name
        </label>
        <input
          ref={nameRef}
          id="name"
          name="name"
          placeholder="Serenay"
          autoComplete="given-name"
          maxLength={60}
          aria-invalid={errors.name || serverError?.field === "name" ? true : undefined}
          aria-describedby={
            errors.name
              ? "name-error"
              : serverError?.field === "name"
                ? "name-server-error"
                : undefined
          }
          className={fieldClass}
        />
        {errors.name ? (
          <p id="name-error" role="alert" className={errorClass}>
            {errors.name}
          </p>
        ) : serverError?.field === "name" ? (
          <p id="name-server-error" role="alert" className={errorClass}>
            {serverError.text}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="language" className={labelClass}>
          Your language
        </label>
        <select
          ref={languageRef}
          id="language"
          name="language"
          aria-invalid={serverError?.field === "language" ? true : undefined}
          aria-describedby={
            serverError?.field === "language" ? "language-server-error" : "language-hint"
          }
          defaultValue={LANGUAGES[0].code}
          className={selectClass}
          style={{
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' fill='none' stroke='%23a6a29a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m4 6 4 4 4-4'/%3E%3C/svg%3E\")",
            backgroundPosition: "right 1rem center",
          }}
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </select>
        {serverError?.field === "language" ? (
          <p id="language-server-error" role="alert" className={errorClass}>
            {serverError.text}
          </p>
        ) : (
          <p id="language-hint" className="text-base text-muted">
            You speak this language and read every subtitle in it.
          </p>
        )}
      </div>

      {TTS_ENABLED ? (
        <label className="flex min-h-11 items-center gap-3 text-base">
          <input
            type="checkbox"
            name="tts"
            className="size-5 accent-amber"
          />
          Read translations aloud
        </label>
      ) : null}

      <button
        type="submit"
        className="group flex h-14 items-center justify-center gap-3 rounded-xl bg-amber px-6 text-lg font-bold text-page shadow-[inset_0_-3px_0_rgb(0_0_0/0.14)] transition-[background-color,transform] hover:bg-[#f5b752] active:scale-[0.98]"
      >
        Join room
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 10h12M11 5l5 5-5 5" />
        </svg>
      </button>
    </form>
  );
}
