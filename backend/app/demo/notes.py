"""AI notes for the saved demo meeting, taken at three fixed moments of the script.

The recording is always the same conversation, so the notes are asked for when there is something
to say: once early (summary only), once right after the decision and once after the goodbye. The
call is a real, live one. When it fails, is late or misses what was plainly said, the notes saved
from an earlier real run of the same script are sent instead, marked `recorded` so the panel
never passes them off as live. Made by scripts/build_demo_notes.py.
"""

import asyncio
import json
import logging
import time
from dataclasses import dataclass
from pathlib import Path

from app.assistant import LiveNotes, assistant_mode, live_summary_message, make_live_notes
from app.config import Settings
from app.protocol import ActionItem
from app.rooms import Participant, Room, TranscriptEntry

logger = logging.getLogger(__name__)

NOTES_FILE = Path(__file__).parent / "notes.json"
FALLBACK_LANGUAGE = "en"


@dataclass(frozen=True)
class Point:
    name: str
    after_turn: int  # asked for right after this line of the recording is said
    deadline_s: float  # a live answer later than this is replaced by the saved notes
    owners: tuple[str, ...] = ()  # people whose task must be in the notes, at least one decision too
    summary_only: bool = False  # nothing is agreed yet: no decisions or tasks


POINTS = (
    Point("early", after_turn=5, deadline_s=12.0, summary_only=True),
    Point("decision", after_turn=14, deadline_s=10.0, owners=("Elif", "Lena", "Camille")),
    Point("goodbye", after_turn=18, deadline_s=12.0, owners=("Elif", "Lena", "Camille", "Lucía")),
)


def point_after(turn: int) -> Point | None:
    return next((p for p in POINTS if p.after_turn == turn), None)


def load_saved(path: Path = NOTES_FILE) -> dict:
    """{point: {language: {"summary", "decisions", "action_items"}}}; empty when there is no file."""
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))


def saved_notes(saved: dict, point: Point, language: str) -> LiveNotes | None:
    by_language = saved.get(point.name, {})
    block = by_language.get(language) or by_language.get(FALLBACK_LANGUAGE)
    if block is None:
        return None
    return LiveNotes(
        block["summary"],
        list(block["decisions"]),
        [ActionItem(**item) for item in block["action_items"]],
    )


def complete(point: Point, notes: LiveNotes) -> bool:
    """Does a live answer hold what the script has plainly said by this point?"""
    if point.summary_only:
        return True
    owners = {item.owner for item in notes.action_items}
    return bool(notes.decisions) and set(point.owners) <= owners and None not in owners


async def take_notes(
    room: Room,
    point: Point,
    readers: list[Participant],
    settings: Settings,
    saved: dict,
) -> None:
    """Ask for live notes on what has been said so far and send each reader theirs."""
    if assistant_mode(settings) == "off" or not readers:
        return
    epoch = room.epoch
    entries: list[TranscriptEntry] = list(room.entries)
    languages = sorted({p.language for p in readers})
    try:
        live = await asyncio.wait_for(
            asyncio.to_thread(make_live_notes, entries, languages, settings), point.deadline_s
        )
    except Exception:  # late or failed: the saved notes stand in
        logger.warning("demo notes (%s): no live answer, using the saved ones", point.name, exc_info=True)
        live = {}
    if room.ended or room.epoch != epoch:
        return
    ts = time.time()
    messages: dict[str, dict] = {}
    for language in languages:
        notes = live.get(language)
        recorded = notes is None or not complete(point, notes)
        if recorded:
            notes = saved_notes(saved, point, language)
        elif point.summary_only:
            notes = LiveNotes(notes.text)
        if notes is None:
            continue
        logger.info("demo notes (%s, %s): %s", point.name, language, "recorded" if recorded else "live")
        messages[language] = live_summary_message(notes, language, ts, recorded=recorded)
    room.live_summaries.update(messages)
    for reader in readers:
        message = messages.get(reader.language)
        if message is None:
            continue
        try:
            await reader.send(message)
        except Exception:  # noqa: BLE001 - one closed socket must not stop the others
            logger.debug("demo notes send to %s failed", reader.participant_id)
