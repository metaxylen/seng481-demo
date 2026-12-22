"""GET /rooms/{room_id}/summary: what the "Meeting summary" screen shows.

Reads the room's real transcript and notes. The saved demo meeting is cleared when its last
visitor leaves, so for it an empty or unfinished room falls back to the notes recorded from an
earlier real run, marked `recorded`.
"""

import asyncio
import logging

from fastapi import FastAPI, HTTPException

from app.assistant import assistant_mode, live_summary_message, make_live_notes
from app.demo.notes import POINTS, load_saved, saved_notes
from app.demo.replay import Recording
from app.protocol import _ROOM_ID_RE
from app.rooms import Room, TranscriptEntry
from app.services import Services
from app.summary import summarize_meeting

logger = logging.getLogger(__name__)


def speakers_of(entries: list[TranscriptEntry]) -> list[dict]:
    """Seconds and turns per speaker, in the order they first spoke."""
    people: dict[str, dict] = {}
    for e in entries:
        person = people.setdefault(
            e.speaker_name,
            {"name": e.speaker_name, "language": e.source_language, "seconds": 0.0, "turns": 0},
        )
        person["seconds"] = round(person["seconds"] + e.duration_s, 3)
        person["turns"] += 1
    return list(people.values())


def recorded_entries(recording: Recording) -> list[TranscriptEntry]:
    return [
        TranscriptEntry(
            str(i), t.speaker, t.speaker, t.language, t.texts[t.language], dict(t.texts), 0.0,
            duration_s=t.audio_s.get("orig", t.duration_s),
        )
        for i, t in enumerate(recording.turns)
    ]


def _payload(source: str, entries: list[TranscriptEntry], summary: str = "",
             decisions: list | None = None, action_items: list | None = None,
             fallback_reason: str | None = None) -> dict:
    return {
        "source": source,  # "live", "recorded", "basic" or "empty"
        "summary": summary,
        "decisions": decisions or [],
        "action_items": action_items or [],
        "fallback_reason": fallback_reason,
        "speakers": speakers_of(entries),
    }


def _from_message(message: dict, entries: list[TranscriptEntry]) -> dict:
    return _payload(
        "recorded" if message.get("recorded") else "live", entries, message["text"],
        message["decisions"], message["action_items"],
    )


class SummaryView:
    def __init__(self, services: Services):
        self.services = services
        # (room, its start, language) -> (transcript length, answer): one model call per state.
        self._cache: dict[tuple[str, float, str], tuple[int, dict]] = {}
        self._lock = asyncio.Lock()

    async def read(self, room_id: str, language: str) -> dict | None:
        """None when there is no such meeting."""
        room = self.services.rooms.get(room_id)
        if room_id == self.services.settings.demo_room_id:
            return self._demo(room, language)
        if room is None:
            return None
        if not room.entries:
            return _payload("empty", [])
        async with self._lock:
            return await self._real(room, language)

    def _demo(self, room: Room | None, language: str) -> dict:
        recording = Recording()
        if room is not None and len(room.entries) >= len(recording.turns):
            message = room.live_summaries.get(language)
            # Before the goodbye notes arrive the room still holds the mid-meeting ones.
            if message is not None and message["ts"] >= room.entries[-1].ts:
                return _from_message(message, list(room.entries))
        notes = saved_notes(load_saved(), POINTS[-1], language)
        message = live_summary_message(notes, language, 0.0, recorded=True)
        return _from_message(message, recorded_entries(recording))

    async def _real(self, room: Room, language: str) -> dict:
        settings = self.services.settings
        entries = list(room.entries)
        key = (room.room_id, room.created_at, language)
        cached = self._cache.get(key)
        if cached is not None and cached[0] == len(entries):
            return cached[1]
        latest = room.live_summaries.get(language)
        if latest is not None and latest["ts"] >= entries[-1].ts:
            return _from_message(latest, entries)
        if assistant_mode(settings) != "off":
            try:
                notes = (
                    await asyncio.to_thread(make_live_notes, entries, [language], settings)
                ).get(language)
            except Exception:
                logger.warning("summary screen: no notes from the model", exc_info=True)
                notes = None
            if notes is not None:
                answer = _from_message(live_summary_message(notes, language, 0.0), entries)
                self._cache[key] = (len(entries), answer)
                return answer
        if latest is not None:
            return _from_message(latest, entries)
        result = await asyncio.to_thread(
            summarize_meeting, entries, language, settings, list(room.chat)
        )
        return _payload(
            "basic", entries, result.text,
            action_items=[{"owner": None, "task": t, "due": None} for t in result.action_items],
            fallback_reason=result.fallback_reason,
        )


def add_summary_view(app: FastAPI, services: Services) -> None:
    view = SummaryView(services)

    @app.get("/rooms/{room_id}/summary")
    async def summary(room_id: str, lang: str = "tr") -> dict:
        if not _ROOM_ID_RE.fullmatch(room_id):
            raise HTTPException(status_code=400, detail="room id is not valid")
        if lang not in services.settings.supported_language_codes:
            raise HTTPException(status_code=400, detail="lang is not supported")
        answer = await view.read(room_id, lang)
        if answer is None:
            raise HTTPException(status_code=404, detail="room not found")
        return answer
