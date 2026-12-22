"""Rebuild the audio of the saved demo meeting (app/demo/recording.json).

Run by hand, never at server start:

    cd backend && source .venv/bin/activate
    python scripts/build_demo_recording.py                     # only missing files
    python scripts/build_demo_recording.py --force             # everything again
    python scripts/build_demo_recording.py --redo 6:tr 17:en   # single clips again

The script text and the translations of each turn live in recording.json (written and checked by
hand). For every turn and every language of its texts there is one clip in the speaker's own
voice (`voice_id` in recording.json): the original line in the speaker's language
(audio/NN_orig.mp3, played to listeners who read that language) and the dubbing in each other
language (audio/NN_<lang>.mp3).

Each language is generated as one conversation (ElevenLabs Text to Dialogue, Eleven v4), so
every line is spoken as a reply to the one before it, and is then cut at the timestamps the API
returns. A single redone line gets its neighbours as context instead. The model speaks each
language with a native accent in the same voice, so a person stays recognisable across
languages. A clip is encoded to mp3 once, from the downloaded audio, and levelled to -16 LUFS.

Needs ELEVENLABS_API_KEY in backend/.env and ffmpeg; costs ElevenLabs credits. The length of
each clip is written back to recording.json (duration_s, audio_s).
"""

import argparse
import base64
import json
import re
import subprocess
import sys
import tempfile
from array import array
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from app.config import get_settings

DEMO = ROOT / "app" / "demo"
RECORDING = DEMO / "recording.json"
AUDIO = DEMO / "audio"
MODEL_ID = "eleven_v4"
STABILITY = 0.4  # a little under the default: livelier, still the same person
SOURCE_FORMAT = "mp3_44100_128"  # the best mp3 the Starter plan gives
BITRATE = "128k"
# Every clip is levelled to the same loudness, so no speaker drops away in a lecture hall.
TARGET_LUFS = -16.0
PEAK_LIMIT_DB = -1.5  # true peak
RATE = 16_000  # only for looking for the quiet spot between two lines
QUIET_DB = -60.0
TRIM = (
    "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.06,areverse,"
    "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.12,areverse"
)


def ffmpeg(*args: str) -> subprocess.CompletedProcess:
    return subprocess.run(["ffmpeg", "-hide_banner", "-y", *args], check=True, capture_output=True)


def loudness(path: Path) -> tuple[float, float]:
    """Integrated loudness (LUFS) and true peak (dBFS) of a clip."""
    report = ffmpeg("-i", str(path), "-af", "ebur128=peak=true", "-f", "null", "-").stderr.decode()
    summary = report[report.rindex("Summary:") :]
    return (
        float(re.search(r"I:\s+(-?[\d.]+) LUFS", summary).group(1)),
        float(re.search(r"Peak:\s+(-?[\d.]+) dBFS", summary).group(1)),
    )


def encode(source: Path, out: Path) -> None:
    """The clip's only mp3 encode: gain to TARGET_LUFS and a limiter that catches just the
    peaks. Each try starts from the source again, so nothing is compressed twice."""
    gain = TARGET_LUFS - loudness(source)[0]
    ceiling = PEAK_LIMIT_DB - 0.5
    for _ in range(8):
        chain = (
            f"volume={gain:.2f}dB,aresample=176400,alimiter=limit={10 ** (ceiling / 20):.4f}"
            ":level=false:latency=true:attack=2:release=40,aresample=44100"
        )
        ffmpeg("-i", str(source), "-af", chain, "-ac", "1", "-c:a", "libmp3lame", "-b:a", BITRATE,
               str(out))  # fmt: skip
        level, peak = loudness(out)
        if abs(level - TARGET_LUFS) <= 0.6 and peak <= PEAK_LIMIT_DB:
            return
        gain += TARGET_LUFS - level
        if peak > PEAK_LIMIT_DB:
            ceiling -= peak - PEAK_LIMIT_DB + 0.1
    raise SystemExit(f"{out.name}: could not reach the target ({level} LUFS, {peak} dB)")


def quiet_point(samples: array, at: float) -> float:
    """The silent moment nearest to a segment boundary, so no syllable is cut in half."""
    width = RATE // 50  # 20 ms
    best = None
    for step in range(-30, 21):
        moment = at + step * 0.01
        start = max(int(moment * RATE) - width // 2, 0)
        window = samples[start : start + width]
        if not window:
            continue
        power = sum(x * x for x in window) / len(window) / 32768**2
        score = (power > 10 ** (QUIET_DB / 10), abs(step) if power else 0, power)
        if best is None or score < best[0]:
            best = (score, moment)
    return best[1] if best else at


def duration(path: Path) -> float:
    out = subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)]
    )
    return round(float(out.decode().strip()), 2)


def clip_path(index: int, turn: dict, language: str) -> Path:
    return AUDIO / f"{index:02d}_{'orig' if language == turn['language'] else language}.mp3"


class Studio:
    def __init__(self, data: dict, work: Path) -> None:
        # imported here so that --help needs no package
        from elevenlabs.client import ElevenLabs

        self.client = ElevenLabs(api_key=get_settings().elevenlabs_api_key)
        self.voices = {s["name"]: s["voice_id"] for s in data["speakers"]}
        self.turns = data["turns"]
        self.work = work
        self.characters = 0

    def speak(self, language: str, indexes: list[int], **context: str) -> None:
        """Generate these lines as one conversation and encode a clip for each."""
        lines = [self.turns[i] for i in indexes]
        inputs = [
            {"text": t["texts"][language], "voice_id": self.voices[t["speaker"]]} for t in lines
        ]
        reply = self.client.text_to_dialogue.convert_with_timestamps(
            inputs=inputs,
            model_id=MODEL_ID,
            language_code=language,
            settings={"stability": STABILITY},
            output_format=SOURCE_FORMAT,
            **context,
        )
        self.characters += sum(len(i["text"]) for i in inputs)
        source = self.work / f"{language}_{indexes[0]:02d}.mp3"
        source.write_bytes(base64.b64decode(reply.audio_base_64))
        samples = array("h", ffmpeg("-i", str(source), "-ac", "1", "-ar", str(RATE), "-f", "s16le",
                                    "-").stdout)  # fmt: skip
        segments = sorted(reply.voice_segments, key=lambda s: s.start_time_seconds)
        if [s.dialogue_input_index for s in segments] != list(range(len(lines))):
            raise SystemExit(f"{language}: the segments do not match the lines one to one")
        cuts = [0.0]
        cuts += [quiet_point(samples, s.start_time_seconds) for s in segments[1:]]
        cuts.append(len(samples) / RATE)
        for position, (index, turn) in enumerate(zip(indexes, lines, strict=True)):
            piece = self.work / f"{language}_{index:02d}.wav"
            span = f"atrim={cuts[position]:.3f}:{cuts[position + 1]:.3f},asetpts=PTS-STARTPTS,"
            ffmpeg("-i", str(source), "-af", span + TRIM, "-ac", "1", "-c:a", "pcm_s16le",
                   str(piece))  # fmt: skip
            encode(piece, clip_path(index, turn, language))
            print(f"rendered {clip_path(index, turn, language).name}")

    def redo(self, index: int, language: str) -> None:
        """One line again, with the lines around it as context."""
        context = {}
        if index > 0:
            context["previous_text"] = self.turns[index - 1]["texts"][language][-100:]
        if index + 1 < len(self.turns):
            context["future_text"] = self.turns[index + 1]["texts"][language][:100]
        self.speak(language, [index], **context)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--force", action="store_true")
    parser.add_argument("--redo", nargs="+", default=[], metavar="LINE:LANG", help="1-based line")
    parser.add_argument("--keep-sources", type=Path, help="keep the downloaded audio here")
    args = parser.parse_args()
    data = json.loads(RECORDING.read_text(encoding="utf-8"))
    turns = data["turns"]
    AUDIO.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        work = args.keep_sources or Path(tmp)
        work.mkdir(parents=True, exist_ok=True)
        studio = Studio(data, work)
        if args.redo:
            for item in args.redo:
                line, language = item.split(":")
                studio.redo(int(line) - 1, language)
        else:
            for language in sorted({lang for t in turns for lang in t["texts"]}):
                missing = [
                    i for i, t in enumerate(turns) if not clip_path(i, t, language).exists()
                ]
                if args.force or len(missing) == len(turns):
                    studio.speak(language, list(range(len(turns))))
                else:
                    for index in missing:
                        studio.redo(index, language)
    for i, turn in enumerate(turns):
        turn["duration_s"] = duration(clip_path(i, turn, turn["language"]))
        # Length of every clip a listener may hear, so the replay can wait for it to finish.
        turn["audio_s"] = {
            ("orig" if lang == turn["language"] else lang): duration(clip_path(i, turn, lang))
            for lang in turn["texts"]
        }
    RECORDING.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"done, {studio.characters} characters sent to ElevenLabs")


if __name__ == "__main__":
    main()
