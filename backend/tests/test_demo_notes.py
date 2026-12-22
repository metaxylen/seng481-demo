"""The saved demo meeting's notes: live when the call is good and on time, else saved ones."""

import asyncio
import time

import pytest

from app import assistant
from app.assistant import LiveNotes
from app.config import Settings
from app.demo import notes
from app.protocol import ActionItem
from app.rooms import Participant, Room, TranscriptEntry

SETTINGS = Settings(assistant_backend="gemini")
FULL = ("Elif", "Lena", "Camille", "Lucía")
SAVED = {
    p.name: {
        "en": {
            "summary": f"saved {p.name}",
            "decisions": [] if p.summary_only else ["saved decision"],
            "action_items": [{"owner": o, "task": "saved", "due": None} for o in p.owners],
        }
    }
    for p in notes.POINTS
}
GOODBYE = notes.POINTS[2]


def _run(monkeypatch: pytest.MonkeyPatch, make, point=GOODBYE, on_call=None) -> list[dict]:
    sent: list[dict] = []

    async def send(message: dict) -> None:
        sent.append(message)

    async def main() -> None:
        room = Room("canli-demo")
        room.entries.append(
            TranscriptEntry("u1", "demo_1", "Mark", "en", "Deal.", {}, 1.0)
        )
        reader = Participant("p1", "Alp", "en", False, send)

        def fake(entries, languages, settings):
            if on_call:
                on_call(room)
            return make()

        monkeypatch.setattr(notes, "make_live_notes", fake)
        await notes.take_notes(room, point, [reader], SETTINGS, SAVED)

    asyncio.run(main())
    return sent


def _live(owners=FULL, decisions=("Launch Friday if the test passes.",)) -> dict:
    items = [ActionItem(owner=o, task="do it", due=None) for o in owners]
    return {"en": LiveNotes("live summary", list(decisions), items)}


def test_a_good_live_answer_is_sent_as_live(monkeypatch) -> None:
    (message,) = _run(monkeypatch, _live)
    assert message["recorded"] is False
    assert message["text"] == "live summary"


def test_a_failed_call_sends_the_saved_notes_marked_recorded(monkeypatch) -> None:
    def fail():
        raise RuntimeError("503")

    (message,) = _run(monkeypatch, fail)
    assert message["recorded"] is True
    assert message["text"] == "saved goodbye"


def test_a_late_answer_is_replaced_by_the_saved_notes(monkeypatch) -> None:
    def slow():
        time.sleep(0.3)
        return _live()

    point = notes.Point("goodbye", 18, 0.05, owners=FULL)
    (message,) = _run(monkeypatch, slow, point)
    assert message["recorded"] is True


@pytest.mark.parametrize(
    "answer",
    [_live(owners=("Elif", "Lena")), _live(decisions=()), _live(owners=(*FULL, None))],
    ids=["a task missing", "no decision", "a task without an owner"],
)
def test_an_answer_that_misses_what_was_said_is_not_used(monkeypatch, answer) -> None:
    (message,) = _run(monkeypatch, lambda: answer)
    assert message["recorded"] is True


def test_the_early_point_is_a_summary_only(monkeypatch) -> None:
    (message,) = _run(monkeypatch, _live, notes.POINTS[0])
    assert message["decisions"] == [] and message["action_items"] == []
    assert message["recorded"] is False


def test_notes_of_a_restarted_meeting_are_dropped(monkeypatch) -> None:
    def restart(room: Room) -> None:
        room.epoch += 1

    assert _run(monkeypatch, _live, on_call=restart) == []


def test_the_saved_file_covers_every_point_and_language() -> None:
    saved = notes.load_saved()
    for point in notes.POINTS:
        assert set(saved[point.name]) == {"tr", "en", "de", "fr", "es"}
        for language in saved[point.name]:
            kept = notes.saved_notes(saved, point, language)
            assert notes.complete(point, kept)
            if point.summary_only:
                assert kept.decisions == [] and kept.action_items == []


def test_the_demo_room_is_left_out_of_the_thirty_second_notes() -> None:
    async def main() -> None:
        room = Room("canli-demo")
        room.scripted_notes = True
        assistant.schedule_live_summary(room, SETTINGS)
        assert room.live_summary_task is None

    asyncio.run(main())
