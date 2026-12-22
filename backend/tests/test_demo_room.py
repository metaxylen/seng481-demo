"""The saved demo meeting replays a recording: right messages, right order, no model calls."""

import base64
import time

import pytest
from fastapi.testclient import TestClient

from app.config import Settings
from app.demo import replay
from app.main import create_app
from app.services import build_services

_RealRecording = replay.Recording  # the fixture below swaps in a fast copy


class _Boom:
    """Any model or TTS call during replay is a bug."""

    def __getattr__(self, name):
        def fail(*_a, **_k):
            raise AssertionError(f"{name} called during demo replay")

        return fail


@pytest.fixture(autouse=True)
def _fast(monkeypatch):
    monkeypatch.setattr(replay, "GRACE_S", 0.2)
    monkeypatch.setattr(replay, "RESTART_COOLDOWN_S", 0.3)
    monkeypatch.setattr(replay, "LEAD_IN_S", 0.0)
    rec = replay.Recording()
    rec.turns = [
        replay.Turn(t.speaker, t.language, t.texts, 0.05, 0.05) for t in rec.turns
    ]
    monkeypatch.setattr(replay, "Recording", lambda *a, **k: rec)


def _app():
    app = create_app()
    s = app.state.services
    s.transcriber, s.translator, s.synthesizer = _Boom(), _Boom(), _Boom()
    return app


def _join(ws, name="Reader", language="en", room="canli-demo", tts=False, **extra):
    ws.send_json(
        {"type": "join", "room_id": room, "name": name, "language": language, "tts": tts, **extra}
    )
    return ws.receive_json()


def _collect(ws, until, limit=200):
    got = []
    for _ in range(limit):
        m = ws.receive_json()
        got.append(m)
        if until(m):
            return got
    raise AssertionError("did not arrive")


def test_joined_lists_virtual_speakers():
    with TestClient(_app()) as c, c.websocket_connect("/ws") as ws:
        joined = _join(ws)
        names = {p["name"]: p["language"] for p in joined["participants"]}
        assert names == {
            "Mark": "en", "Elif": "tr", "Lena": "de", "Lucía": "es", "Camille": "fr", "Reader": "en"
        }


def test_replay_in_order_with_speaking_and_translations_per_language():
    with TestClient(_app()) as c, c.websocket_connect("/ws") as ws:
        _join(ws, language="de")
        msgs = _collect(ws, lambda m: m["type"] == "translation" and m["speaker_name"] == "Lena")
        kinds = [(m["type"], m.get("active")) for m in msgs if m["type"] in ("speaking", "translation")]
        # the caption, then speaking true (a caption ends the highlight), then speaking false
        assert kinds[:3] == [("translation", None), ("speaking", True), ("speaking", False)]
        caps = [m for m in msgs if m["type"] == "translation"]
        assert [m["speaker_name"] for m in caps] == ["Mark", "Elif", "Mark", "Elif", "Lena"]
        assert all(m["target_language"] == "de" for m in caps)
        assert caps[0]["translated"] and caps[0]["text"].startswith("Hallo zusammen")
        assert caps[0]["source_text"].startswith("Hi all")
        assert not caps[4]["translated"]  # Lena speaks German: shown as is


def test_dubbing_and_original_audio_for_read_aloud_listeners():
    with TestClient(_app()) as c, c.websocket_connect("/ws") as ws:
        _join(ws, name="Ayse", language="tr", tts=True)
        msgs = _collect(ws, lambda m: m["type"] == "tts_audio" and m["utterance_id"].endswith("-1"))
        audio = [m for m in msgs if m["type"] == "tts_audio"]
        assert len(audio) == 2
        dub, original = audio  # Mark's line dubbed into Turkish, then Elif's own voice
        assert dub["voice"] == 0 and original["voice"] is None
        for m in audio:
            assert base64.b64decode(m["audio_b64"])[:3] in (b"ID3", b"\xff\xfb", b"\xff\xf3")
        assert dub["audio_b64"] != original["audio_b64"]


def test_stage_gets_captions_in_the_other_languages():
    with TestClient(_app()) as c, c.websocket_connect("/ws") as ws:
        _join(ws, name="Stage", language="en", stage=True, viewer=True)
        msgs = _collect(ws, lambda m: m["type"] == "translation" and m["speaker_name"] == "Elif")
        caps = [m for m in msgs if m["type"] == "translation"]
        assert {m["target_language"] for m in caps if m["speaker_name"] == "Mark"} == {"tr", "de", "es", "fr"}


def test_pauses_and_clears_when_the_room_is_empty():
    app = _app()
    services = app.state.services
    with TestClient(app) as c:
        with c.websocket_connect("/ws") as ws:
            _join(ws)
            assert services.rooms.get("canli-demo") is not None
        deadline = time.time() + 3
        while services.rooms.get("canli-demo") is not None and time.time() < deadline:
            time.sleep(0.05)
        assert services.rooms.get("canli-demo") is None
        # and it starts again for the next visitor
        with c.websocket_connect("/ws") as ws2:
            assert len(_join(ws2)["participants"]) == 6


def test_other_rooms_are_unaffected():
    with TestClient(_app()) as c, c.websocket_connect("/ws") as ws:
        joined = _join(ws, room="standup")
        assert [p["name"] for p in joined["participants"]] == ["Reader"]
        assert ws.receive_json()["type"] == "participants"


def test_virtual_speakers_do_not_use_up_the_seats():
    with TestClient(_app()) as c:
        sockets = [c.websocket_connect("/ws") for _ in range(6)]
        wss = [s.__enter__() for s in sockets]
        try:
            for i, ws in enumerate(wss):  # max_participants is 6 real people
                assert _join(ws, name=f"Person{i}")["type"] == "joined"
            with c.websocket_connect("/ws") as extra:
                assert _join(extra, name="OneTooMany")["code"] == "room_full"
        finally:
            for s in sockets:
                s.__exit__(None, None, None)


def test_disabled_by_setting():
    settings = Settings(demo_room_enabled=False)
    services = build_services(settings)
    assert services.demo is None


def test_recording_is_complete():
    rec = _RealRecording()
    assert len(rec.turns) == 19
    assert {t.speaker for t in rec.turns} == {s["name"] for s in rec.speakers}
    for i, t in enumerate(rec.turns):
        assert set(t.texts) == {"tr", "en", "de", "es", "fr"}
        assert rec.audio_b64(i, "orig")
        for lang in t.texts.keys() - {t.language}:
            assert rec.audio_b64(i, lang)
    # every clip has its length stored, so the replay can wait for it
    for t in rec.turns:
        assert set(t.audio_s) == {"orig"} | (t.texts.keys() - {t.language})
        assert all(0.5 < s < 10 for s in t.audio_s.values())


def test_speaker_stays_speaking_for_the_clip_a_read_aloud_listener_hears():
    # a line whose German dub is longer than the speaker's own clip
    turn = next(t for t in _RealRecording().turns if t.audio_s.get("de", 0) > t.duration_s)
    with TestClient(_app()) as c, c.websocket_connect("/ws") as ws:
        _join(ws, name="Hans", language="de", tts=True)
        room = c.app.state.services.rooms.get_or_create("canli-demo")
        player = c.app.state.services.demo
        assert player._hold(room, turn) == pytest.approx(turn.audio_s["de"] + replay.CLIP_MARGIN_S)
        ws.send_json({"type": "tts", "on": False})
        ws.send_json({"type": "react", "emoji": "👍"})
        time.sleep(0.2)
        assert player._hold(room, turn) == turn.duration_s


def test_speaking_caption_and_voice_start_together_and_speaking_ends_after():
    with TestClient(_app()) as c, c.websocket_connect("/ws") as ws:
        _join(ws, name="Ayse", language="tr", tts=True)
        msgs = _collect(ws, lambda m: m["type"] == "speaking" and m["active"] is False)
        kinds = [m["type"] for m in msgs if m["type"] != "participants"]
        kinds = [k for k in kinds if k not in ("mic", "demo_status")]
        assert kinds == ["translation", "tts_audio", "speaking", "speaking"]


def test_each_dub_follows_its_own_caption_in_order():
    with TestClient(_app()) as c, c.websocket_connect("/ws") as ws:
        _join(ws, name="Ayse", language="tr", tts=True)
        msgs = _collect(ws, lambda m: m["type"] == "tts_audio" and m["utterance_id"].endswith("-4"))
        captions = [m["utterance_id"] for m in msgs if m["type"] == "translation"]
        audio = [m["utterance_id"] for m in msgs if m["type"] == "tts_audio"]
        assert audio == captions  # one clip per caption, same order, nothing skipped


def test_read_aloud_can_be_switched_on_after_joining():
    with TestClient(_app()) as c, c.websocket_connect("/ws") as ws:
        _join(ws, name="Ayse", language="tr", tts=False)
        ws.send_json({"type": "tts", "on": True})
        msgs = _collect(ws, lambda m: m["type"] == "tts_audio", limit=400)
        assert msgs[-1]["type"] == "tts_audio"


def test_recorded_speakers_have_their_mics_open():
    with TestClient(_app()) as c, c.websocket_connect("/ws") as ws:
        _join(ws)
        msgs = _collect(ws, lambda m: m["type"] == "speaking" and m["active"] is False)
        msgs.append(ws.receive_json())
        mine = [m["on"] for m in msgs if m["type"] == "mic" and m["participant_id"] == "demo_1"]
        assert mine == [True]  # hands-free meeting: open for the whole round


def test_replay_waits_while_a_visitor_is_talking(monkeypatch):
    monkeypatch.setattr(replay, "VISITOR_QUIET_S", 0.3)
    with TestClient(_app()) as c, c.websocket_connect("/ws") as ws:
        _join(ws)
        _collect(ws, lambda m: m["type"] == "translation")
        ws.send_json({"type": "speaking", "active": True})
        room = c.app.state.services.rooms.get("canli-demo")
        time.sleep(0.8)  # the line that was running ends; no new one may start
        said = len(room.entries)
        time.sleep(0.8)
        assert len(room.entries) == said
        ws.send_json({"type": "speaking", "active": False})
        time.sleep(1.0)
        assert len(room.entries) > said


def _ping(ws):
    """Ask for an immediate reply, so everything sent before it can be read."""
    ws.send_json({"type": "join", "room_id": "x", "name": "x", "language": "en"})
    return _collect(ws, lambda m: m["type"] == "error")[:-1]


def _status(state):
    return lambda m: m["type"] == "demo_status" and m["state"] == state


def test_plays_once_then_stays_quiet_with_the_transcript_intact():
    with TestClient(_app()) as c, c.websocket_connect("/ws") as ws:
        _join(ws)
        msgs = _collect(ws, _status("finished"), limit=400)
        assert sum(m["type"] == "translation" for m in msgs) == 19
        time.sleep(1.5)
        room = c.app.state.services.rooms.get("canli-demo")
        assert len(room.entries) == 19  # kept for the assistant and the transcript
        after = _ping(ws)
        assert not [m for m in after if m["type"] in ("translation", "demo_status")]
        # a late joiner is told the meeting is over
        with c.websocket_connect("/ws") as late:
            _join(late, name="Late")
            assert _collect(late, lambda m: m["type"] == "demo_status")[-1]["state"] == "finished"


def test_play_again_restarts_from_line_one_for_everybody():
    with (
        TestClient(_app()) as c,
        c.websocket_connect("/ws") as ws,
        c.websocket_connect("/ws") as phone,
    ):
        _join(ws)
        _join(phone, name="Guest", language="tr", viewer=True)
        _collect(ws, lambda m: m["type"] == "translation" and m["speaker_name"] == "Lena")
        phone.send_json({"type": "demo_restart"})  # any client may press it
        for socket in (ws, phone):
            # "clear your captions" comes first, then line one of the new round
            seen = _collect(socket, lambda m: m.get("utterance_id") == "demo-2-0")
            states = [m["state"] for m in seen if m["type"] == "demo_status"]
            assert "starting" in states
        room = c.app.state.services.rooms.get("canli-demo")
        assert all(e.utterance_id.startswith("demo-2-") for e in room.entries)


def test_play_again_after_the_end_and_double_presses_count_once():
    with TestClient(_app()) as c, c.websocket_connect("/ws") as ws:
        _join(ws)
        _collect(ws, _status("finished"), limit=400)
        room = c.app.state.services.rooms.get("canli-demo")
        player = c.app.state.services.demo
        assert player.restart(room) is True
        assert player.restart(room) is False  # inside the cooldown
        msgs = _collect(ws, lambda m: m["type"] == "translation")
        assert [m["state"] for m in msgs if m["type"] == "demo_status"] == ["starting", "playing"]
        assert msgs[-1]["utterance_id"] == "demo-2-0"


def test_play_again_does_nothing_in_other_rooms():
    with TestClient(_app()) as c, c.websocket_connect("/ws") as ws:
        _join(ws, room="standup")
        ws.send_json({"type": "demo_restart"})
        msgs = _ping(ws)  # no error for the restart itself
        assert not [m for m in msgs if m["type"] in ("error", "demo_status")]


def test_steady_noise_cannot_freeze_the_demo(monkeypatch):
    monkeypatch.setattr(replay, "VISITOR_MAX_S", 0.6)
    with TestClient(_app()) as c, c.websocket_connect("/ws") as ws:
        _join(ws)
        _collect(ws, lambda m: m["type"] == "translation")
        ws.send_json({"type": "speaking", "active": True})  # and it never stops
        started = time.monotonic()
        _collect(ws, _status("waiting"))
        msgs = _collect(ws, lambda m: m["type"] == "demo_status" and m["state"] == "playing")
        assert time.monotonic() - started < 3
        for _ in range(4):
            msgs = _collect(ws, lambda m: m["type"] == "translation")
            assert not [m for m in msgs if m["type"] == "demo_status"]  # no second wait
