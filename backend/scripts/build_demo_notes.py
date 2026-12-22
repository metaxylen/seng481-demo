"""Save the AI notes of the demo meeting from a real Gemini run (app/demo/notes.json).

    cd backend && python -m scripts.build_demo_notes

For each moment in app/demo/notes.py the live prompt is sent with the script up to that line, one
language at a time, and asked again until the answer holds what was plainly said. The result is
shown in the demo, labelled "recorded notes", when the live call fails or is late. Read the file
before committing it. Needs GEMINI_API_KEY (backend/.env).
"""

import json
import sys
import time
from dataclasses import asdict

from app.assistant import LiveNotes, make_live_notes
from app.config import Settings
from app.demo.notes import NOTES_FILE, POINTS, complete
from app.demo.replay import Recording
from app.languages import LANGUAGES
from app.rooms import TranscriptEntry

TRIES = 6


def entries_up_to(recording: Recording, turn: int) -> list[TranscriptEntry]:
    ids = {s["name"]: s["participant_id"] for s in recording.speakers}
    return [
        TranscriptEntry(
            utterance_id=f"notes-{i}",
            speaker_id=ids[t.speaker],
            speaker_name=t.speaker,
            source_language=t.language,
            source_text=t.texts[t.language],
            translations=dict(t.texts),
            ts=float(i),
        )
        for i, t in enumerate(recording.turns[: turn + 1])
    ]


def main() -> int:
    settings = Settings()
    recording = Recording()
    saved: dict = {}
    for point in POINTS:
        entries = entries_up_to(recording, point.after_turn)
        for code in LANGUAGES:
            for attempt in range(1, TRIES + 1):
                try:
                    notes = make_live_notes(entries, [code], settings).get(code)
                except Exception as exc:  # noqa: BLE001 - busy or rate limited: wait, try again
                    print(point.name, code, attempt, type(exc).__name__, exc, file=sys.stderr)
                    time.sleep(15)
                    continue
                if notes is not None and complete(point, notes):
                    if point.summary_only:
                        notes = LiveNotes(notes.text)
                    saved.setdefault(point.name, {})[code] = {
                        "summary": notes.text,
                        "decisions": notes.decisions,
                        "action_items": [
                            item.model_dump() if hasattr(item, "model_dump") else asdict(item)
                            for item in notes.action_items
                        ],
                    }
                    print(point.name, code, "ok", file=sys.stderr)
                    break
                print(point.name, code, attempt, "incomplete", notes, file=sys.stderr)
                time.sleep(5)
            else:
                return 1
            time.sleep(5)
    NOTES_FILE.write_text(json.dumps(saved, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {NOTES_FILE}", file=sys.stderr)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
