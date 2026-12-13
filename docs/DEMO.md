# Demo day (T-31)

Everything for the live demo in one file: a timed 3-minute script, the slide outline, the rehearsal log, the morning checklist and what to do when something breaks. Blanks (`____`) are for the team to fill in during rehearsal.

Setup this script assumes (as in `docs/DESIGN.md` section 2 and `docs/FINAL-CHECK.md`): one laptop, backend with real models (`MOCK_MODELS=0`, `WHISPER_MODEL=small`), frontend with `npm run dev`, two browser windows side by side on the projector (left: a normal Chrome window, right: a private window or a second browser), headphones on. Button labels are those of the redesigned room screen (PR #26, `task/T-21-redesign`); if that PR is not merged on demo day, the labels are the same, only the look differs.

## Roles

| Role | What they do | Person |
| --- | --- | --- |
| Narrator | Talks to the audience between the lines, keeps the time | ____ (open item "Who presents" in `docs/PLAN.md`) |
| Speaker TR | Speaks the Turkish lines, display name `Serenay` | ____ |
| Speaker EN | Speaks the English lines, display name `Doruk` | ____ |
| Laptop driver | Clicks and holds the buttons, watches the backend terminal | ____ (open item "who runs the demo laptop") |

Both speakers use the laptop's microphone (or one shared USB headset microphone), so they stand on either side of the laptop and lean in for their line. The driver holds the talk button in the window of whoever speaks.

## Demo script

Total: 3:00. Room name: the next unused `demo-N` (write it here on the day: `demo-____`). A room whose meeting ended takes no new joins, and rooms live only in the backend's memory, so after a backend restart every name is free again but none of the old rooms exists.

Every sentence below was recognised word for word by Whisper `small` in all four runs of `docs/FINAL-CHECK.md`, and the expected subtitle is the translation seen in run 1 there. Small wording differences in the translation are normal. Do not say "Bütçe konusunda herkesin fikrini almak istiyorum": Whisper hears "Büyükçe" every time (`docs/PLAN.md` open items).

The models must already be warm (morning checklist item "warm-up"). The first utterance after a backend start takes 7 to 14 s instead of about 1.5 s.

### 0:00-0:20 Opening (Narrator)

"Six people, two languages, one meeting. Today each of us reads the meeting in our own language. Watch the two windows: left is Serenay in Turkish, right is Doruk in English."

What to click:
- Nothing yet. Both windows show the join screen ("Join a room"), already open at `http://localhost:3000`.

### 0:20-0:45 Join (Laptop driver)

Narrator: "Each person picks a room, a name and their language. No sign-up."

What to click:
- Left window: Room `demo-N`, Name `Serenay`, Your language `Türkçe`. Leave "Read translations aloud" unticked. Press **Join room**.
- Right window: Room `demo-N`, Name `Doruk`, Your language `English`. Tick **Read translations aloud**. Press **Join room**.
- Right window: press **Mute read-aloud** (speaker icon in the top bar) right away, so the sound only starts at 2:05.
- Check both top bars show "Connected" and both names in the participant list.

### 0:45-1:05 Line 1, Turkish (Speaker TR)

| Says (Turkish) | Left window (Serenay's own line) | Right window (Doruk reads) |
| --- | --- | --- |
| "Günaydın, toplantıyı başlatalım." | Günaydın, toplantıyı başlatalım. | Serenay: Good morning, let's get this meeting started. |

Narrator, while the line appears: "Whisper turns Serenay's speech into text, NLLB translates it, and Doruk reads it in English, about a second and a half later."

What to click:
- Left window: press and hold **Hold to talk** (it turns into "Release to send" and shows "Recording 0:0x"). Keep the pointer on the button.
- Speaker TR speaks. Wait half a second, then release.
- Do not move the pointer off the button while holding: leaving the button counts as releasing it.

### 1:05-1:25 Line 2, English (Speaker EN)

| Says (English) | Right window (Doruk's own line) | Left window (Serenay reads) |
| --- | --- | --- |
| "Sure, I can take the first topic." | Sure, I can take the first topic. | Doruk: Tabii ki, ilk konuyu ben alabilirim. |

What to click:
- Right window: click once on an empty part of the page, then hold **Hold to talk**, Speaker EN speaks, release.
- Keyboard alternative: press Tab until the talk button has a focus ring, then hold the Space bar while speaking.

### 1:25-1:45 Line 3, Turkish (Speaker TR)

| Says (Turkish) | Right window (Doruk reads) |
| --- | --- |
| "Bu hafta raporu bitirmemiz gerekiyor." | Serenay: We need to finish the report this week. |

What to click:
- Left window: hold **Hold to talk**, speak, release.

### 1:45-2:05 Line 4, English (Speaker EN)

| Says (English) | Left window (Serenay reads) |
| --- | --- |
| "I will send the slides after the meeting." | Doruk: Toplantıdan sonra slaytları göndereceğim. |

Narrator: "Both directions work, and the same code path takes a third language: German is enabled as well."

What to click:
- Right window: hold **Hold to talk**, speak, release.

### 2:05-2:25 Line 5, Turkish, read aloud (Speaker TR)

| Says (Turkish) | Right window (Doruk reads and hears) |
| --- | --- |
| "Bir sonraki toplantıyı cuma günü yapalım." | Serenay: Let's have the next meeting on Friday. (spoken by the ElevenLabs voice) |

Narrator: "Doruk can also listen instead of reading. One fixed voice, no voice cloning."

What to click:
- Right window: press **Unmute read-aloud** (the speaker icon).
- Left window: hold **Hold to talk**, speak, release. Wait for the voice in the headphones or speakers.
- Skip this step if read-aloud is not set up (no ElevenLabs key or no internet): say Line 5 like Lines 1 to 4 and move on. Real ElevenLabs audio is not tested yet (`docs/FINAL-CHECK.md`, "Not tested"), so try it in rehearsal first.

### 2:25-2:45 End meeting and recap (Laptop driver)

Narrator: "When the meeting ends, everyone gets a summary and action items in their own language."

What to click:
- Either window: press **End meeting**, then press it again: the second press reads **Tap again to end for everyone**.
- Both windows switch to "Meeting ended" with the summary, the action items, the meeting numbers and "Who spoke".
- Expected without a Gemini key: the label "Basic summary (no AI key)" and action items picked from the lines, for Doruk for example "We need to finish the report this week." and "I will send the slides after the meeting.". With a working Gemini key the summary is written by Gemini and the label is gone.

### 2:45-3:00 Transcript and close (Narrator)

"Each person downloads the transcript in their language. Thank you; the numbers behind this are on the next slide."

What to click:
- Right window: press **Download transcript**. Open the downloaded `transcript-demo-N-en.txt` from the browser's download bubble and show the timestamped lines for two seconds.
- Switch to the slides (evaluation slide).

## Slide outline

Eight slides, little text, the live demo in the middle. Presenter per slide is open until the team decides the open item "Who presents" in `docs/PLAN.md`.

| # | Slide | Content | Source | Presenter |
| --- | --- | --- | --- | --- |
| 1 | Problem | People in one meeting who do not share a language. One sentence, one photo or sketch of a mixed meeting. Course: SENG 481, Team 25, topic P01. | `docs/DESIGN.md` sections 1 and 2 | ____ |
| 2 | What we built | A browser meeting room: hold to talk, everyone reads live subtitles in their own language, summary and transcript at the end. One screenshot of the room screen. | `README.md` "Demo in five lines" | ____ |
| 3 | Architecture | The diagram of `docs/DESIGN.md` section 4 (browser with MediaRecorder and WebSocket; FastAPI with RoomManager, process_utterance, Whisper, NLLB, summary, optional ElevenLabs). Render the Mermaid block (GitHub shows it as a picture) and take a screenshot. One line: "one backend process, one WebSocket per participant, no database". | `docs/DESIGN.md` section 4 | ____ |
| 4 | Models | Speech to text: faster-whisper `small`, CPU, int8. Translation: NLLB-200 distilled 600M (Turkish, English, German, one code path). Summary: Gemini free tier, extractive fallback without a key. Read-aloud: ElevenLabs, one pre-made voice. Why each (one line each, from the "Approaches considered" table). | `docs/DESIGN.md` sections 10 and 13, `docs/TECH-NOTES.md` | ____ |
| 5 | Live demo | Title only. Switch to the browser windows and run the Demo script above. | this file | Narrator + speakers |
| 6 | Evaluation | The slide text of `docs/EVALUATION.md` section "Slide" (PR #22, not on main yet). BLEU is final (T-27): tr->en 46.22, en->tr 32.0 on 30 sentences. WER per Whisper size and language: ____ (**waits for T-26**: human recordings). Latency p50 / p90 per model: ____ (**waits for T-28**: rerun with the human clips on the demo laptop). The draft report holds numbers from synthetic text-to-speech clips: do not put them on this slide as if they were final. | `docs/EVALUATION.md`, `backend/eval/results/*.csv` | ____ |
| 7 | Limitations and next steps | Limits: push-to-talk, not streaming; one laptop on `localhost` (other devices need a tunnel, `docs/MULTI-DEVICE.md`); rooms only in memory; Whisper still mishears some Turkish words; small test sets (20 clips, 30 sentences); real Gemini and ElevenLabs paths not tested end to end yet. Next: streaming recognition, a larger human-voice test set, a GPU or a hosted deployment over HTTPS. | `docs/DESIGN.md` section 3, `docs/FINAL-CHECK.md` | ____ |
| 8 | Team and roles | Six names and what each built, read from the progress table in `docs/PLAN.md` (owner per task) on the day: backend core and integration, translation evaluation, error handling, visual polish and third language, text-to-speech, several devices. | `docs/PLAN.md` progress table, `README.md` "Team" | ____ |

## Rehearsal

Two full run-throughs with a timer, the second one exactly as on demo day (same laptop, projector or external screen if available, same people in the same places). Use a new room name for each run and write it down.

| Run | Date | Room | Laptop | Planned | Real duration | What went wrong | Fixed by |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | ____ | `demo-____` | ____ | 3:00 | ____ | ____ | ____ |
| 2 | ____ | `demo-____` | ____ | 3:00 | ____ | ____ | ____ |

Speaker positions: laptop in the middle, Speaker TR on the left (left window), Speaker EN on the right (right window), the driver in front of the keyboard, the narrator facing the audience on the side of the screen. Each speaker leans towards the microphone for their line and steps back after it. Headphones on the driver (read-aloud) so the sound does not reach the microphone.

Timing notes from the rehearsals: per line ____ s on average, slowest line ____ s, End meeting to summary ____ s.

### Backup recordings

Two recordings, both kept **outside git** (no video goes into the repo):

1. **Offline UI recording (exists).** A 67-second screen recording of the demo-mode room (`/room/demo?demo=1`, scripted fake meeting, no backend and no models): join screen filled in, captions arriving, a push-to-talk press, End meeting twice, the recap with summary, action items and Download transcript. It shows the screens only, not a real translation. MP4 (H.264, 1280x760, about 1 MB) plus a 34-second GIF of the same run. Copy both onto the USB stick: path on the stick `____`.
2. **Real run recording (still to make).** One good rehearsal run with real models, recorded with the system screen recorder (Windows: Win+Alt+R in Xbox Game Bar; macOS: Cmd+Shift+5). This is the one to play if the live demo fails. Path on the laptop `____`, copy on the USB stick `____`.

## Morning checklist

Checklist dry run done the day before on: ____ (date), by ____.

- [ ] Laptop charged to 100 %, power adapter and HDMI or USB-C display adapter in the bag.
- [ ] `git pull` on `main` done the day before, not on the morning; `cd backend && python -m pytest -q` green.
- [ ] `backend/.env` has `MOCK_MODELS=0`, `WHISPER_MODEL=small`, `SUPPORTED_LANGUAGES=tr,en,de`, and the keys if used: `GEMINI_API_KEY`, `TTS_BACKEND=elevenlabs` with `ELEVENLABS_API_KEY`.
- [ ] Models already in the cache (one real run done the day before); no download on the presentation Wi-Fi. At least 10 GB free disk.
- [ ] Backend started at least 10 minutes early: `uvicorn app.main:app --port 8000`, terminal kept visible to the driver.
- [ ] Warm-up: two windows join room `warmup`, one Turkish and one English utterance (two people in the room, so the translator loads too). Both subtitles appear in about 2 s. Leave the room without pressing End meeting.
- [ ] Frontend running: `cd frontend && npm run dev`, `http://localhost:3000` opens in both windows on the join screen.
- [ ] Microphone permission granted for `localhost:3000` in both windows (one test press in each, then reload).
- [ ] Headphones plugged in, system volume about 60 %, the right microphone picked in the system settings.
- [ ] Wi-Fi checked; phone hotspot ready as a backup (Gemini summary and read-aloud need internet, the rest works offline).
- [ ] Notifications, chat apps and automatic updates off; other heavy programs closed (they slow the models down).
- [ ] Slides open on the right slide, presenter view tested on the projector.
- [ ] Backup recordings on the laptop and on the USB stick, opened once in the video player.
- [ ] Next unused room name written in the Demo script (`demo-____`).

## If something fails

| What happens | What you see | What to do |
| --- | --- | --- |
| Gemini fails or no key | Summary label "Basic summary (no AI key)" | Nothing: the extractive summary is the designed fallback. Say "without a network the summary is extractive". |
| ElevenLabs fails or quota ends | Toast "Read aloud unavailable", no sound | Press **Mute read-aloud** and keep going with subtitles; skip the read-aloud sentence in the narration. |
| Microphone blocked | "Microphone blocked. Allow it in the browser address bar and press the button again." under the talk button | Click the microphone icon in the address bar, allow, press the button again (reload the page if it still fails); or let the speaker use the other window. |
| Models too slow (more than 5 s per line) | Subtitles arrive late | Between runs: set `WHISPER_MODEL=base` in `backend/.env`, restart the backend, warm up again. Live: keep talking, the line arrives. |
| First line takes 10 s or more | Nothing for a long time after the first press | The warm-up was skipped. Wait; the next lines are fast. |
| Network down | No Gemini summary, no read-aloud | Everything else runs offline on `localhost`: carry on, the summary falls back to extractive. |
| A wrong word in a subtitle | For example "Büyükçe" instead of "Bütçe" | Say "Whisper is not perfect on Turkish, this is in our evaluation" and go on. Do not repeat the line more than once. |
| "Didn't catch that, try again." | Short message above the talk button | The button was released too early or the voice was too quiet: hold, speak closer, release after the sentence. |
| Join refused: "This meeting has ended. Use a new room name for a new meeting." | Message under the Room field | Use the next `demo-N` in both windows. |
| "Connection lost. Press Reconnect to join the room again." | Bar above the talk button, top bar says "Offline" | Check the backend terminal. If it still runs, press **Reconnect**. If it crashed, start it again; rooms are gone, so join a new room name. |
| Talk button says "Waiting for the connection" | Grey dashed button | The backend is not running or not on port 8000: start it, reload the page. |
| Total failure (laptop, backend or browser) | Nothing works within 30 s | Narrator: "Here is the same run recorded yesterday." Play the real run recording (or, if that does not exist, the offline UI recording), then show the evaluation slide. |
