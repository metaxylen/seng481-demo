"use client";

import { useRouter } from "next/navigation";
import { DEMO_ROOM_ID, saveJoinInfo } from "@/lib/session";

export { DEMO_ROOM_ID };


/** Reads the form's language (or the browser's) and name (or a guest name) and opens the demo room. */
export function DemoLink() {
  const router = useRouter();

  function open() {
    const nameInput = document.getElementById("name") as HTMLInputElement | null;
    const languageInput = document.getElementById("language") as HTMLSelectElement | null;
    const browser = navigator.language.slice(0, 2).toLowerCase();
    const language = languageInput?.value || (["tr", "de"].includes(browser) ? browser : "en");
    const name = nameInput?.value.trim() || `Guest ${Math.floor(100 + Math.random() * 900)}`;
    // Watching first: mic off and no permission prompt. One tap on Microphone turns it on.
    saveJoinInfo({ roomId: DEMO_ROOM_ID, name, language, tts: true, mic: false });
    router.push("/room/" + DEMO_ROOM_ID);
  }

  return (
    <p className="demo-link-row">
      <button type="button" onClick={open} className="demo-link">
        <svg aria-hidden="true" viewBox="0 0 24 24" className="demo-link-play">
          <path d="M6 4.5v15l13-7.5z" />
        </svg>
        Watch a live demo
        <span lang="tr" className="demo-link-alt">
          Canlı demoyu izle
        </span>
      </button>
    </p>
  );
}
