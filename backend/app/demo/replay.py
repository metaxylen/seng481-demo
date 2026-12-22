"""The saved demo meeting: a recording replayed in a room, with no model or TTS calls.

The room (default "canli-demo") shows five virtual speakers. While at least one real client
is in it, the recording plays in a loop and sends exactly the normal protocol messages
(participants, mic, speaking, translation, tts_audio) from the files in this folder. A visitor who
talks is waited for, so the recording never starts a line over them. When the last
real client leaves, the virtual speakers leave too. See scripts/build_demo_recording.py.
"""

import asyncio
import base64
import json
import logging
import time
from dataclasses import dataclass, field
from pathlib import Path

from app.assistant import readers as room_readers
from app.config import Settings
from app.demo.notes import load_saved, point_after, take_notes
from app.protocol import (
    DemoStatusMessage,
    MicStatusMessage,
    SpeakingStatusMessage,
    Timings,
    TranslationMessage,
    TtsAudioMessage,
    to_json,
)
from app.rooms import Participant, Room, RoomManager, TranscriptEntry

logger = logging.getLogger(__name__)

DEMO_DIR = Path(__file__).parent
AUDIO_DIR = DEMO_DIR / "audio"
GRACE_S = 3.0  # a room nobody joined (a refused join) is cleaned up after this
LEAD_IN_S = 3.0  # a moment to see who is there before the first line
RESTART_COOLDOWN_S = 5.0  # a second "Play again" press inside this is ignored  # quiet after the goodbye: time to talk about it or ask the assistant
CLIP_MARGIN_S = 0.3  # the browser needs a moment to decode and start a clip
VISITOR_QUIET_S = 3.0  # after a visitor stops: their caption arrives and can be read
VISITOR_MAX_S = 20.0  # never wait longer: a lost "stopped" message must not freeze the replay
# Shown as the latency of a recorded caption: plausible numbers, nothing is measured.
TIMINGS = Timings(stt=620, translate=240, total=900)


async def _nobody(_message: dict) -> None:
    """Virtual speakers listen to nothing."""


@dataclass(frozen=True)
class Turn:
    speaker: str
    language: str
    texts: dict[str, str]
    duration_s: float
    gap_s: float
    audio_s: dict[str, float] = field(default_factory=dict)  # clip length by "orig" or language


class Recording:
    def __init__(self, path: Path = DEMO_DIR / "recording.json", audio_dir: Path = AUDIO_DIR):
        data = json.loads(path.read_text(encoding="utf-8"))
        self.room_id: str = data["room_id"]
        self.speakers: list[dict] = data["speakers"]
        self.turns = [
            Turn(t["speaker"], t["language"], t["texts"], t["duration_s"], t["gap_s"], t.get("audio_s", {}))
            for t in data["turns"]
        ]
        self._audio_dir = audio_dir
        self._cache: dict[str, str] = {}

    def audio_b64(self, turn_index: int, kind: str) -> str | None:
        """Base64 of the saved mp3 of one turn: kind is a language (dub) or "orig"."""
        name = f"{turn_index:02d}_{kind}.mp3"
        if name not in self._cache:
            file = self._audio_dir / name
            if not file.exists():
                return None
            self._cache[name] = base64.b64encode(file.read_bytes()).decode()
        return self._cache[name]


class DemoReplayer:
    def __init__(
        self,
        rooms: RoomManager,
        room_id: str,
        recording: Recording | None = None,
        settings: Settings | None = None,
    ):
        self.settings = settings  # given: the live assistant takes notes on the recording too
        self.rooms = rooms
        self.room_id = room_id
        self.recording = recording or Recording()
        self.saved_notes = load_saved()
        self._notes: set[asyncio.Task] = set()
        self._tasks: dict[str, asyncio.Task] = {}
        self._restarts: dict[str, asyncio.Event] = {}
        self._restarted: dict[str, float] = {}
        self._states: dict[str, str] = {}  # what the clients were last told
        self._noisy: set[str] = set()  # a wait hit its cap and no quiet was heard since

    def is_demo(self, room: Room) -> bool:
        return room.room_id == self.room_id

    def prepare(self, room: Room) -> None:
        """Called right after a room is looked up for a join: seats the virtual speakers and
        starts the replay. Synchronous, so the real joiner is added before the loop can look."""
        if not self.is_demo(room) or room.ended:
            return
        room.scripted_notes = True
        if not any(p.participant_id.startswith("demo_") for p in room.participants.values()):
            if not self._real(room):  # a fresh session: a clean transcript and meeting clock
                room.entries.clear()
                room.created_at = time.time()
            for s in self.recording.speakers:
                room.participants[s["participant_id"]] = Participant(
                    s["participant_id"], s["name"], s["language"], False, _nobody
                )
        task = self._tasks.get(room.room_id)
        if task is None or task.done():
            self._states[room.room_id] = "starting"
            self._restarts[room.room_id] = asyncio.Event()
            self._tasks[room.room_id] = asyncio.create_task(self._run(room))

    def restart(self, room: Room) -> bool:
        """"Play again": back to line one for everybody. False when there is nothing to do."""
        event = self._restarts.get(room.room_id)
        if not self.is_demo(room) or room.ended or event is None:
            return False
        now = time.monotonic()
        if now - self._restarted.get(room.room_id, float("-inf")) < RESTART_COOLDOWN_S:
            return False
        self._restarted[room.room_id] = now
        event.set()
        return True

    async def send_status(self, room: Room, participant: Participant) -> None:
        """Tell a newcomer where the replay is (nothing outside the demo room)."""
        state = self._states.get(room.room_id)
        if state is None:
            return
        await participant.send(to_json(DemoStatusMessage(state=state)))
        # Somebody who joins (or comes back) later gets the mic badges and reads what was already
        # said, without audio. Audience phones never get mic badges.
        if state in ("playing", "waiting", "finished") and (participant.stage or not participant.viewer):
            for speaker in self._virtual(room):
                await self._send(
                    participant, to_json(MicStatusMessage(participant_id=speaker.participant_id, on=True))
                )
        for entry in list(room.entries):
            if not entry.speaker_id.startswith("demo_"):
                continue
            if participant.stage:
                languages = room.stage_languages() - {entry.source_language} or {entry.source_language}
            else:
                languages = {participant.language}
            for language in sorted(languages):
                await self._send(
                    participant,
                    to_json(
                        TranslationMessage(
                            utterance_id=entry.utterance_id,
                            speaker_id=entry.speaker_id,
                            speaker_name=entry.speaker_name,
                            source_language=entry.source_language,
                            target_language=language,
                            source_text=entry.source_text,
                            text=entry.translations.get(language, entry.source_text),
                            translated=language != entry.source_language and language in entry.translations,
                            ts=entry.ts,
                            timings_ms=TIMINGS,
                        )
                    ),
                )

    def seats_taken(self, room: Room) -> int:
        """Seats the virtual speakers hold: real people may still fill the whole room."""
        return len(room.participants) - len(self._real(room)) if self.is_demo(room) else 0

    @staticmethod
    def _virtual(room: Room) -> list[Participant]:
        return [p for p in room.participants.values() if p.participant_id.startswith("demo_")]

    @staticmethod
    def _real(room: Room) -> list[Participant]:
        return [p for p in room.participants.values() if not p.participant_id.startswith("demo_")]

    def _stop(self, room: Room) -> None:
        for pid in [p for p in room.participants if p.startswith("demo_")]:
            room.remove_participant(pid)
        room.entries.clear()
        for per_room in (self._tasks, self._restarts, self._restarted, self._states):
            per_room.pop(room.room_id, None)
        self._noisy.discard(room.room_id)
        self.rooms.delete_if_empty(room.room_id)

    async def _sleep(self, room: Room, seconds: float) -> bool:
        """Sleep; False when the meeting is over, the last real client left or someone pressed
        "Play again"."""
        end = time.monotonic() + seconds
        restart = self._restarts[room.room_id]
        while time.monotonic() < end:
            if room.ended or restart.is_set() or not self._real(room):
                return False
            await asyncio.sleep(min(0.2, max(0.0, end - time.monotonic())))
        return True

    async def _run(self, room: Room) -> None:
        """One round, then quiet (captions, notes and transcript stay) until "Play again"."""
        restart = self._restarts[room.room_id]
        try:
            if not self._real(room):
                await asyncio.sleep(GRACE_S)
            round_no = 0
            while self._real(room) and not room.ended:
                restart.clear()
                round_no += 1
                await self._reset(room)
                if await self._sleep(room, LEAD_IN_S):
                    for speaker in self._virtual(room):
                        await self._broadcast_mic(room, speaker, True)  # a hands-free meeting
                    await self._set_state(room, "playing")
                    if await self._play_round(room, round_no):
                        await self._set_state(room, "finished")
                        while await self._sleep(room, 1.0):
                            pass
                if not restart.is_set():
                    break
        except asyncio.CancelledError:
            raise
        except Exception:
            logger.exception("demo replay failed")
        finally:
            self._stop(room)

    async def _reset(self, room: Room) -> None:
        """A clean start: no transcript, no notes, and every screen clears its captions."""
        room.entries.clear()
        room.epoch += 1  # notes still being made from the old transcript are dropped
        if room.live_summary_task is not None:
            room.live_summary_task.cancel()
            room.live_summary_task = None
        room.live_summaries.clear()
        room.live_summary_entries = 0
        room.live_summary_last = float("-inf")
        await self._set_state(room, "starting")

    async def _set_state(self, room: Room, state: str) -> None:
        self._states[room.room_id] = state
        await room.broadcast(to_json(DemoStatusMessage(state=state)))

    async def _play_round(self, room: Room, round_no: int) -> bool:
        rec = self.recording
        for index, turn in enumerate(rec.turns):
            speaker = room.participants.get(
                next(s["participant_id"] for s in rec.speakers if s["name"] == turn.speaker)
            )
            if speaker is None:
                return False
            if not await self._wait_for_visitors(room):
                return False
            # One timeline per turn: caption and voice at the same moment, speaking
            # stays on while the clip plays, then off and a short pause before the next turn.
            # "speaking" goes after the caption, because a caption ends the highlight.
            await self._deliver(room, speaker, index, turn, f"demo-{round_no}-{index}")
            await self._broadcast_speaking(room, speaker, True)
            self._take_notes(room, index)
            ok = await self._sleep(room, self._hold(room, turn))
            await self._broadcast_speaking(room, speaker, False)
            if not ok or not await self._sleep(room, turn.gap_s):
                return False
        return True

    def _take_notes(self, room: Room, turn_index: int) -> None:
        """The assistant's notes on the recording, in the background so the meeting goes on."""
        point = point_after(turn_index)
        if point is None or self.settings is None:
            return
        task = asyncio.create_task(
            take_notes(room, point, room_readers(room), self.settings, self.saved_notes)
        )
        self._notes.add(task)
        task.add_done_callback(self._notes.discard)

    def _visitor_talking(self, room: Room) -> bool:
        now = time.monotonic()
        return any(p.speaking or now - p.spoke_at < VISITOR_QUIET_S for p in self._real(room))

    async def _wait_for_visitors(self, room: Room) -> bool:
        """Hold the next line while a real person is talking, and shortly after. Steady noise
        must not freeze the demo: a wait that hits the cap is not repeated until real quiet."""
        if not self._visitor_talking(room):
            self._noisy.discard(room.room_id)
            return True
        if room.room_id in self._noisy:
            return True
        await self._set_state(room, "waiting")
        end = time.monotonic() + VISITOR_MAX_S
        while self._visitor_talking(room):
            if time.monotonic() >= end:
                self._noisy.add(room.room_id)
                break
            if not await self._sleep(room, 0.2):
                return False
        await self._set_state(room, "playing")
        return True

    def _hold(self, room: Room, turn: Turn) -> float:
        """How long the speaker stays "speaking": the longest clip a read-aloud listener is
        hearing for this turn (their dub, or the original for the speaker's language), and at
        least the original. The caption and the voice arrive together at the start, so the
        speaking light, caption and sound all end together and the next turn starts after."""
        clips = [
            turn.audio_s.get("orig" if p.language == turn.language else p.language, 0.0)
            for p in self._real(room)
            if p.tts and not p.stage
        ]
        return max([turn.duration_s, *(c + CLIP_MARGIN_S for c in clips if c)])

    async def _broadcast_speaking(self, room: Room, speaker: Participant, active: bool) -> None:
        await self._to_the_room(
            room,
            SpeakingStatusMessage(
                participant_id=speaker.participant_id, name=speaker.name, active=active
            ),
        )

    async def _broadcast_mic(self, room: Room, speaker: Participant, on: bool) -> None:
        await self._to_the_room(room, MicStatusMessage(participant_id=speaker.participant_id, on=on))

    @staticmethod
    async def _to_the_room(room: Room, message: SpeakingStatusMessage | MicStatusMessage) -> None:
        skip = {
            p.participant_id
            for p in room.participants.values()
            if p.viewer and not p.stage  # audience phones get neither, as for live speakers
        }
        await room.broadcast(to_json(message), exclude=skip)

    async def _deliver(
        self, room: Room, speaker: Participant, index: int, turn: Turn, utterance_id: str
    ) -> None:
        ts = time.time()
        source = turn.texts[turn.language]
        room.entries.append(
            TranscriptEntry(
                utterance_id=utterance_id,
                speaker_id=speaker.participant_id,
                speaker_name=speaker.name,
                source_language=turn.language,
                source_text=source,
                translations=dict(turn.texts),
                ts=ts,
                duration_s=turn.audio_s.get("orig", turn.duration_s),
            )
        )
        room.touch()
        voices = self.recording.speakers
        voice = next(s["voice"] for s in voices if s["name"] == turn.speaker)

        def caption(language: str) -> dict:
            translated = language != turn.language and language in turn.texts
            return to_json(
                TranslationMessage(
                    utterance_id=utterance_id,
                    speaker_id=speaker.participant_id,
                    speaker_name=speaker.name,
                    source_language=turn.language,
                    target_language=language,
                    source_text=source,
                    text=turn.texts.get(language, source),
                    translated=translated,
                    ts=ts,
                    timings_ms=TIMINGS,
                )
            )

        stage_languages = room.stage_languages() - {turn.language} or {turn.language}
        audio_jobs: list[tuple[Participant, dict]] = []
        for p in self._real(room):
            if p.stage:
                for language in sorted(stage_languages):
                    await self._send(p, caption(language))
                continue
            await self._send(p, caption(p.language))
            if p.tts:
                # Same language as the speaker: nothing to dub, so play the original speech.
                same = p.language == turn.language
                audio = self.recording.audio_b64(index, "orig" if same else p.language)
                if audio is not None:
                    audio_jobs.append(
                        (
                            p,
                            to_json(
                                TtsAudioMessage(
                                    utterance_id=utterance_id,
                                    mime_type="audio/mpeg",
                                    audio_b64=audio,
                                    speaker_id=speaker.participant_id,
                                    voice=None if same else voice,
                                )
                            ),
                        )
                    )
        for p, message in audio_jobs:
            await self._send(p, message)

    @staticmethod
    async def _send(participant: Participant, message: dict) -> None:
        try:
            await participant.send(message)
        except Exception:  # noqa: BLE001 - a closed socket is normal
            logger.debug("demo send to %s failed", participant.participant_id)
