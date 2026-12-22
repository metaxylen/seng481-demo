# Team setup

Repository: <https://github.com/metaxylen/seng481-demo> (public, cloning needs no account).

Commands work in macOS Terminal and Windows PowerShell unless a block says otherwise. The demo below uses saved captions and voices: **no API keys and no model downloads**.

## A. You already have the project

In your project folder (commit or stash your own changes first):

```bash
git remote add demo https://github.com/metaxylen/seng481-demo.git
git fetch demo
git switch -c demo-son demo/main
```

`frontend/package.json`, `frontend/package-lock.json` and `backend/requirements*.txt` are the same as in public `main` at `8acfec3`, so **no dependency install is needed** if yours were installed from that version. If something is missing, run the install commands from B.

Then go to [Build and start](#build-and-start). Your `backend/.venv` and `frontend/node_modules` are reused.

## B. Fresh machine

Install Git, Python 3.11 or later and Node.js 20.9 or later (see [Prerequisites](../README.md#prerequisites)). Then:

```bash
git clone https://github.com/metaxylen/seng481-demo.git
cd seng481-demo
```

macOS:

```bash
python3 -m venv backend/.venv
backend/.venv/bin/python -m pip install -r backend/requirements.txt
cd frontend
npm ci
cd ..
```

Windows (PowerShell):

```powershell
py -m venv backend\.venv
backend\.venv\Scripts\python -m pip install -r backend\requirements.txt
cd frontend
npm ci
cd ..
```

If `python3 --version` (Windows: `py --version`) is older than 3.11, use the newer one, for example `python3.11`.

## Build and start

Build once, from the repository root:

```bash
cd frontend
npm run build
cd ..
```

Then open three terminals in the repository root.

Terminal 1, backend. `MOCK_MODELS=1` means no Whisper or NLLB is loaded; the recorded demo does not need them. `ASSISTANT_BACKEND=gemini` turns on the AI assistant card: without a key the live call fails and the demo shows its saved notes and prepared answers, labelled as recorded. The backend log then prints `No API key was provided` warnings; that is expected.

```bash
# macOS
cd backend
MOCK_MODELS=1 ASSISTANT_BACKEND=gemini .venv/bin/python -m uvicorn app.main:app --port 8000
```

```powershell
# Windows (PowerShell)
cd backend
$env:MOCK_MODELS="1"
$env:ASSISTANT_BACKEND="gemini"
.venv\Scripts\python -m uvicorn app.main:app --port 8000
```

Terminal 2, frontend:

```bash
cd frontend
npm run start -- -p 3010
```

Terminal 3, one address for both:

```bash
node scripts/demo-proxy.mjs --port 3000 --next 3010 --backend 8000 --host 127.0.0.1
```

Open <http://localhost:3000> and start the live demo from the home page. Stop each terminal with Ctrl+C.

macOS only, instead of the build and the three terminals: `MOCK_MODELS=1 ASSISTANT_BACKEND=gemini scripts/demo.sh --local` (needs a clean `git status`, same address). The script does not work in Windows PowerShell.

With `MOCK_MODELS=1` your own microphone produces placeholder captions. The recorded demo, its voices and the suggested questions work fully.

### If a port is busy

Pick other numbers and tell the backend the new page address. Example with 3070, 3071 and 8070:

```bash
# macOS, terminal 1 (in backend/)
MOCK_MODELS=1 ASSISTANT_BACKEND=gemini ALLOWED_ORIGINS=http://localhost:3070 .venv/bin/python -m uvicorn app.main:app --port 8070
```

```powershell
# Windows, terminal 1 (in backend\)
$env:MOCK_MODELS="1"
$env:ASSISTANT_BACKEND="gemini"
$env:ALLOWED_ORIGINS="http://localhost:3070"
.venv\Scripts\python -m uvicorn app.main:app --port 8070
```

```bash
# terminal 2 (in frontend/)
npm run start -- -p 3071
# terminal 3 (repository root)
node scripts/demo-proxy.mjs --port 3070 --next 3071 --backend 8070 --host 127.0.0.1
```

## Optional: full setup with real speech recognition

Downloads about 3 GB of models on first start; keep 10 GB free.

```bash
# macOS
backend/.venv/bin/python -m pip install -r backend/requirements-models.txt
```

```powershell
# Windows
backend\.venv\Scripts\python -m pip install -r backend\requirements-models.txt
```

Then start terminal 1 with `MOCK_MODELS=0` instead of `1`. Optional API keys go in `backend/.env` (names in [.env.example](../.env.example)); never commit that file.

## How to contribute

- **Never push to the old repository** `metaxylen/seng481-voice-meeting-assistant` (no push, pull request or issue there). In a copy from A, that is the `origin` remote.
- Work on a new branch and open a pull request against `main` of `metaxylen/seng481-demo`.
- No write access: fork `metaxylen/seng481-demo` on GitHub, push your branch to your fork and open the pull request from there.
