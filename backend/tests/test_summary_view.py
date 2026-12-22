import time

from fastapi.testclient import TestClient

from app.config import Settings
from app.demo.replay import Recording
from app.main import create_app
from app.rooms import TranscriptEntry
from app.services import build_services
from app.summary_view import recorded_entries


def _client(**kwargs):
    settings = Settings(_env_file=None, mock_models=True, assistant_backend="mock", **kwargs)
    services = build_services(settings)
    return TestClient(create_app(settings, services)), services


def _entry(i, name, language, text, seconds):
    return TranscriptEntry(str(i), name, name, language, text, {"tr": text}, time.time(), seconds)


def test_demo_room_falls_back_to_recorded_notes_after_everyone_left():
    client, _ = _client()
    data = client.get("/rooms/canli-demo/summary?lang=tr").json()
    assert data["source"] == "recorded"
    assert len(data["decisions"]) == 3
    assert {i["owner"] for i in data["action_items"]} == {"Elif", "Lena", "Lucía", "Camille"}
    total = sum(e.duration_s for e in recorded_entries(Recording()))
    assert abs(sum(s["seconds"] for s in data["speakers"]) - total) < 0.01


def test_real_room_uses_its_own_transcript_and_clip_lengths():
    client, services = _client()
    room = services.rooms.get_or_create("demo-1")
    room.entries += [
        _entry(1, "Ada", "tr", "Toplantıda karar verdik.", 3.0),
        _entry(2, "Bob", "en", "I will send it.", 1.0),
        _entry(3, "Ada", "tr", "Tamam.", 2.0),
    ]
    room.ended = True
    data = client.get("/rooms/demo-1/summary?lang=tr").json()
    assert data["source"] == "live"
    assert data["speakers"] == [
        {"name": "Ada", "language": "tr", "seconds": 5.0, "turns": 2},
        {"name": "Bob", "language": "en", "seconds": 1.0, "turns": 1},
    ]


def test_without_ai_the_answer_is_marked_basic():
    settings = Settings(_env_file=None, mock_models=True, assistant_backend="off")
    services = build_services(settings)
    services.rooms.get_or_create("demo-2").entries.append(
        _entry(1, "Ada", "tr", "Raporu hazırla.", 2.0)
    )
    data = TestClient(create_app(settings, services)).get("/rooms/demo-2/summary").json()
    assert data["source"] == "basic"
    assert data["fallback_reason"] == "ai_off"


def test_unknown_room_and_bad_language():
    client, _ = _client()
    assert client.get("/rooms/nothing-here/summary").status_code == 404
    assert client.get("/rooms/canli-demo/summary?lang=xx").status_code == 400
