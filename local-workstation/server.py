import asyncio
import base64
import hashlib
import hmac
import json
import logging
import os
import re
import sys
import tempfile
import time
from contextlib import asynccontextmanager
from pathlib import Path
from urllib.parse import parse_qs

# ---------------------------------------------------------------------------
# Register CUDA 12 DLL directories (nvidia-cublas-cu12 / nvidia-cudnn-cu12)
# BEFORE importing faster_whisper / ctranslate2.
# System CUDA Toolkit is v13.5, so ctranslate2 needs the cu12 wheels' DLLs.
# ---------------------------------------------------------------------------
def _register_cuda12_dlls() -> list[str]:
    added: list[str] = []
    nvidia_root = Path(sys.prefix) / "Lib" / "site-packages" / "nvidia"
    if not nvidia_root.exists():
        return added
    bin_dirs = [p for p in nvidia_root.rglob("bin") if p.is_dir()]
    # Ensure cublas and cudnn are prioritized cleanly
    path_entries = os.environ.get("PATH", "").split(os.pathsep)
    for b in bin_dirs:
        b_str = str(b)
        try:
            os.add_dll_directory(b_str)
        except (OSError, AttributeError):
            pass
        if b_str not in path_entries:
            path_entries.insert(0, b_str)
        added.append(b_str)
    os.environ["PATH"] = os.pathsep.join(path_entries)
    return added


_CUDA_DLL_DIRS = _register_cuda12_dlls()

import ssl  # noqa: E402

import truststore  # noqa: E402
import edge_tts  # noqa: E402
import edge_tts.communicate  # noqa: E402
import edge_tts.network  # noqa: E402

# Use the Windows/OS certificate store ONLY for outbound edge-tts connections
# (needed behind TLS-inspecting proxies). A global truststore.inject_into_ssl()
# breaks uvicorn's server-side HTTPS (--ssl-certfile) used for LAN access.
_OUTBOUND_SSL_CTX = truststore.SSLContext(ssl.PROTOCOL_TLS_CLIENT)
edge_tts.network.SSL_CTX = _OUTBOUND_SSL_CTX
edge_tts.communicate.SSL_CTX = _OUTBOUND_SSL_CTX
import httpx  # noqa: E402
from fastapi import FastAPI, Request, WebSocket, WebSocketDisconnect  # noqa: E402
from fastapi.responses import FileResponse, HTMLResponse, JSONResponse, RedirectResponse  # noqa: E402
from fastapi.staticfiles import StaticFiles  # noqa: E402
from faster_whisper import WhisperModel  # noqa: E402

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"

OLLAMA_BASE_URL = "http://127.0.0.1:11434"
OLLAMA_GENERATE_URL = f"{OLLAMA_BASE_URL}/api/generate"
OLLAMA_TAGS_URL = f"{OLLAMA_BASE_URL}/api/tags"
OLLAMA_MODEL = "batiai/muse-glimmer-1.5:iq3"

WHISPER_MODEL_SIZE = "small"
WHISPER_DEVICE = "cpu"
WHISPER_COMPUTE_TYPE = "int8"
WHISPER_CPU_THREADS = 12

DEFAULT_VOICE = "ko-KR-SunHiNeural"
ALLOWED_VOICES = {
    "ko-KR-SunHiNeural",
    "ko-KR-InJoonNeural",
}

MAX_HISTORY_MESSAGES = 20

SYSTEM_PROMPT = (
    "당신은 한국어로 실시간 음성 대화를 나누는 친절하고 똑똑한 AI 비서입니다. "
    "사용자가 말하듯 자연스럽고 간결하게 답변하세요. "
    "별도 요청이 없는 한 보통 1~4문장 이내로 핵심만 말하세요. "
    "답변은 음성 합성(TTS)으로 그대로 읽히므로 마크다운 기호(별표, 샵, 백틱, 목록 기호, 코드 블록 등)나 이모지를 절대 사용하지 말고, "
    "순수한 자연어 문장으로만 작성하세요."
)

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("voice-chat")

whisper_model: WhisperModel | None = None
whisper_lock = asyncio.Lock()
http_client: httpx.AsyncClient | None = None


def _format_glimmer_prompt(messages: list[dict[str, str]]) -> str:
    """Format messages using Muse Glimmer's native control tokens with an empty
    thought block on every assistant turn so multi-turn memory works cleanly
    and the model answers immediately instead of spending 20-35s thinking.
    Note: omit <|begin_of_text|> because add_bos_token=True in the GGUF."""
    parts: list[str] = []
    for msg in messages:
        if msg["role"] == "assistant":
            parts.append(
                f"<|start|>thought<|message|>\n<|eot|><|start|>assistant<|message|>{msg['content']}<|eot|>"
            )
        else:
            parts.append(f"<|start|>{msg['role']}<|message|>{msg['content']}<|eot|>")
    parts.append("<|start|>thought<|message|>\n<|eot|><|start|>assistant<|message|>")
    return "".join(parts)


async def _warmup_ollama() -> None:
    """Preload Muse Glimmer 1.5 IQ3 into GPU VRAM with keep_alive=30m."""
    if http_client is None:
        return
    try:
        logger.info("Warming up Ollama model: %s", OLLAMA_MODEL)
        payload = {
            "model": OLLAMA_MODEL,
            "prompt": _format_glimmer_prompt([{"role": "user", "content": "안녕"}]),
            "raw": True,
            "stream": False,
            "keep_alive": "30m",
            "options": {"num_predict": 1, "num_ctx": 4096},
        }
        resp = await http_client.post(OLLAMA_GENERATE_URL, json=payload, timeout=120.0)
        if resp.status_code == 200:
            logger.info("Ollama model warmed up and resident in VRAM.")
        else:
            logger.warning("Ollama warmup returned %s: %s", resp.status_code, resp.text[:300])
    except Exception as exc:
        logger.warning("Ollama warmup failed (will retry on first message): %s", exc)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    global whisper_model, http_client
    logger.info("Registered CUDA 12 DLL dirs: %s", _CUDA_DLL_DIRS)
    logger.info(
        "Loading faster-whisper '%s' on %s (%s)...",
        WHISPER_MODEL_SIZE,
        WHISPER_DEVICE,
        WHISPER_COMPUTE_TYPE,
    )
    t0 = time.perf_counter()
    whisper_model = await asyncio.to_thread(
        lambda: WhisperModel(
            WHISPER_MODEL_SIZE,
            device=WHISPER_DEVICE,
            compute_type=WHISPER_COMPUTE_TYPE,
            cpu_threads=WHISPER_CPU_THREADS,
        )
    )
    logger.info("faster-whisper loaded in %.2fs", time.perf_counter() - t0)

    http_client = httpx.AsyncClient(timeout=httpx.Timeout(120.0, connect=10.0))
    # Warm up Ollama in the background so startup returns promptly once Whisper is ready
    warmup_task = asyncio.create_task(_warmup_ollama())
    try:
        yield
    finally:
        warmup_task.cancel()
        if http_client is not None:
            await http_client.aclose()


app = FastAPI(title="Korean Voice AI Chat", lifespan=lifespan)
app.mount("/static", StaticFiles(directory=str(STATIC_DIR)), name="static")


# ---------------------------------------------------------------------------
# Optional access password (set VOICE_CHAT_PASSWORD). Required whenever the
# server is reachable from outside this PC (Cloudflare Tunnel / other devices),
# otherwise anyone with the link could use this PC's GPU.
# ---------------------------------------------------------------------------
AUTH_PASSWORD = os.environ.get("VOICE_CHAT_PASSWORD", "").strip()
AUTH_COOKIE = "vc_auth"
AUTH_TOKEN = (
    hmac.new(AUTH_PASSWORD.encode("utf-8"), b"korean-voice-ai-session", hashlib.sha256).hexdigest()
    if AUTH_PASSWORD
    else ""
)
AUTH_OPEN_PATHS = {"/login", "/api/health"}

LOGIN_HTML = """<!DOCTYPE html>
<html lang="ko"><head><meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>음성 AI 대화 · 로그인</title>
<style>
body{margin:0;min-height:100dvh;display:flex;align-items:center;justify-content:center;
font-family:"Malgun Gothic",-apple-system,sans-serif;background:#070b14;color:#eef2ff}
form{background:rgba(17,25,42,.85);border:1px solid rgba(148,163,184,.2);border-radius:16px;
padding:28px;width:min(340px,90vw);display:flex;flex-direction:column;gap:12px}
h1{font-size:1.1rem;margin:0}p{margin:0;color:#94a3b8;font-size:.85rem}
input{height:44px;border-radius:10px;border:1px solid rgba(148,163,184,.3);background:#0f172a;
color:#eef2ff;padding:0 12px;font-size:1rem}
button{height:44px;border:none;border-radius:10px;background:linear-gradient(135deg,#0ea5e9,#4f46e5);
color:#fff;font-weight:700;font-size:.95rem;cursor:pointer}.err{color:#fca5a5}
</style></head><body>
<form method="post" action="/login">
<h1>음성 AI 대화</h1><p>이 PC의 로컬 AI에 접속하려면 비밀번호를 입력하세요.</p>
__ERROR__
<input type="password" name="password" placeholder="비밀번호" autofocus required />
<button type="submit">접속</button>
</form></body></html>"""


def _is_authed(cookie_value: str | None) -> bool:
    if not AUTH_PASSWORD:
        return True
    return bool(cookie_value) and hmac.compare_digest(cookie_value, AUTH_TOKEN)


@app.middleware("http")
async def auth_middleware(request: Request, call_next):
    if AUTH_PASSWORD and request.url.path not in AUTH_OPEN_PATHS:
        if not _is_authed(request.cookies.get(AUTH_COOKIE)):
            if request.method == "GET" and request.url.path == "/":
                return RedirectResponse("/login", status_code=303)
            return JSONResponse({"error": "unauthorized"}, status_code=401)
    return await call_next(request)


@app.get("/login")
async def login_page():
    if not AUTH_PASSWORD:
        return RedirectResponse("/", status_code=303)
    return HTMLResponse(LOGIN_HTML.replace("__ERROR__", ""))


@app.post("/login")
async def login_submit(request: Request):
    if not AUTH_PASSWORD:
        return RedirectResponse("/", status_code=303)
    form = parse_qs((await request.body()).decode("utf-8", errors="ignore"))
    password = (form.get("password") or [""])[0]
    if not hmac.compare_digest(password.encode("utf-8"), AUTH_PASSWORD.encode("utf-8")):
        await asyncio.sleep(1.0)  # slow down guessing
        return HTMLResponse(
            LOGIN_HTML.replace("__ERROR__", '<p class="err">비밀번호가 맞지 않습니다.</p>'),
            status_code=401,
        )
    secure = request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https"
    resp = RedirectResponse("/", status_code=303)
    resp.set_cookie(
        AUTH_COOKIE, AUTH_TOKEN, max_age=60 * 60 * 24 * 30, httponly=True, samesite="lax", secure=secure
    )
    return resp


@app.get("/")
async def index():
    return FileResponse(str(STATIC_DIR / "index.html"))


@app.get("/api/health")
async def health():
    ollama_status = "unreachable"
    model_found = False
    available_models: list[str] = []
    try:
        client = http_client or httpx.AsyncClient(timeout=5.0)
        resp = await client.get(OLLAMA_TAGS_URL, timeout=5.0)
        if http_client is None:
            await client.aclose()
        if resp.status_code == 200:
            data = resp.json()
            available_models = [m.get("name", "") for m in data.get("models", [])]
            model_found = OLLAMA_MODEL in available_models
            ollama_status = "ok" if model_found else "model_missing"
        else:
            ollama_status = f"http_{resp.status_code}"
    except Exception as exc:
        logger.debug("Health check Ollama error: %s", exc)

    whisper_status = "loaded" if whisper_model is not None else "not_loaded"
    overall = "ok" if (whisper_status == "loaded" and ollama_status == "ok") else "degraded"
    return JSONResponse(
        {
            "status": overall,
            "whisper": whisper_status,
            "whisper_model": WHISPER_MODEL_SIZE,
            "ollama": ollama_status,
            "model": OLLAMA_MODEL,
            "model_found": model_found,
        }
    )


# ---------------------------------------------------------------------------
# Text cleaning & sentence chunking helpers for streaming TTS
# ---------------------------------------------------------------------------
_MD_RE = re.compile(r"[*#`~_>|]+")
_EMOJI_RE = re.compile(
    "["
    "\U0001F300-\U0001FAFF"
    "\U00002600-\U000027BF"
    "\U0001F000-\U0001F02F"
    "\U0001F0A0-\U0001F0FF"
    "]+",
    flags=re.UNICODE,
)
_SENTENCE_END_RE = re.compile(r"(?<=[.!?。\n])\s*")
_LIST_PREFIX_RE = re.compile(r"^\s*[-•]\s+", flags=re.MULTILINE)


def clean_for_tts(text: str) -> str:
    text = _LIST_PREFIX_RE.sub("", text)
    text = _MD_RE.sub("", text)
    text = _EMOJI_RE.sub("", text)
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def pop_speakable_chunk(buffer: str, is_first_chunk: bool) -> tuple[str | None, str]:
    """Extract a natural phrase/sentence chunk from the streaming buffer."""
    # Strong sentence boundary
    for i, ch in enumerate(buffer):
        if ch in ".!?。\n":
            chunk = buffer[: i + 1].strip()
            rest = buffer[i + 1 :].lstrip()
            # Avoid splitting on tiny decimal/abbreviation fragments like "1."
            if len(chunk) >= 4:
                return chunk, rest

    # For the first chunk only, allow splitting at comma/space after ~45 chars
    # to minimize time-to-first-audio.
    if is_first_chunk and len(buffer) >= 45:
        comma_idx = buffer.rfind(",", 18, len(buffer))
        if comma_idx != -1:
            return buffer[: comma_idx + 1].strip(), buffer[comma_idx + 1 :].lstrip()
        if len(buffer) >= 65:
            space_idx = buffer.rfind(" ", 25, len(buffer))
            if space_idx != -1:
                return buffer[:space_idx].strip(), buffer[space_idx + 1 :].lstrip()

    return None, buffer


def _transcribe_audio_bytes(audio_bytes: bytes, suffix: str = ".webm") -> str:
    if whisper_model is None:
        raise RuntimeError("Whisper model is not loaded.")
    tmp_path = None
    try:
        with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as tmp:
            tmp.write(audio_bytes)
            tmp_path = tmp.name

        segments, _info = whisper_model.transcribe(
            tmp_path,
            language="ko",
            vad_filter=True,
            beam_size=1,
            condition_on_previous_text=False,
        )
        text = " ".join(seg.text.strip() for seg in segments if seg.text.strip())
        return text.strip()
    finally:
        if tmp_path and os.path.exists(tmp_path):
            try:
                os.remove(tmp_path)
            except OSError:
                pass


async def _synthesize_edge_tts(text: str, voice: str) -> bytes:
    cleaned = clean_for_tts(text)
    if not cleaned:
        return b""
    communicate = edge_tts.Communicate(cleaned, voice=voice)
    chunks: list[bytes] = []
    async for msg in communicate.stream():
        if msg["type"] == "audio":
            chunks.append(msg["data"])
    return b"".join(chunks)


class SessionState:
    def __init__(self, ws: WebSocket):
        self.ws = ws
        self.voice = DEFAULT_VOICE
        self.audio_mime = "audio/webm"
        self.history: list[dict[str, str]] = []
        self.active_task: asyncio.Task | None = None
        self.cancel_event = asyncio.Event()
        self.send_lock = asyncio.Lock()

    async def send_json(self, payload: dict) -> None:
        async with self.send_lock:
            await self.ws.send_json(payload)

    def trim_history(self) -> None:
        if len(self.history) > MAX_HISTORY_MESSAGES:
            self.history = self.history[-MAX_HISTORY_MESSAGES:]

    async def cancel_active(self) -> None:
        self.cancel_event.set()
        if self.active_task is not None and not self.active_task.done():
            self.active_task.cancel()
            try:
                await self.active_task
            except (asyncio.CancelledError, Exception):
                pass
        self.active_task = None
        self.cancel_event = asyncio.Event()


def _mime_to_suffix(mime: str) -> str:
    m = mime.lower()
    if "mp4" in m or "m4a" in m:
        return ".mp4"
    if "ogg" in m:
        return ".ogg"
    if "wav" in m:
        return ".wav"
    return ".webm"


async def _run_llm_and_tts(
    session: SessionState,
    user_text: str,
    cancel_event: asyncio.Event,
    t_turn_start: float,
) -> None:
    tts_queue: asyncio.Queue[str | None] = asyncio.Queue()
    speaking_sent = False
    first_token_at: float | None = None
    first_audio_at: float | None = None
    full_response_parts: list[str] = []

    async def tts_worker() -> None:
        nonlocal speaking_sent, first_audio_at
        try:
            while not cancel_event.is_set():
                item = await tts_queue.get()
                if item is None:
                    break
                if cancel_event.is_set():
                    break
                cleaned = clean_for_tts(item)
                if not cleaned:
                    continue
                try:
                    audio_bytes = await _synthesize_edge_tts(cleaned, session.voice)
                except Exception as exc:
                    logger.warning("edge-tts failed for chunk '%s': %s", cleaned[:40], exc)
                    continue
                if cancel_event.is_set():
                    break
                if not audio_bytes:
                    continue
                if not speaking_sent:
                    speaking_sent = True
                    first_audio_at = time.perf_counter()
                    await session.send_json({"type": "status", "state": "speaking"})
                b64 = base64.b64encode(audio_bytes).decode("ascii")
                await session.send_json(
                    {
                        "type": "audio",
                        "data": b64,
                        "mime": "audio/mpeg",
                        "text": cleaned,
                    }
                )
        except asyncio.CancelledError:
            return

    tts_task = asyncio.create_task(tts_worker())
    try:
        await session.send_json({"type": "status", "state": "thinking"})

        messages = [{"role": "system", "content": SYSTEM_PROMPT}] + session.history + [
            {"role": "user", "content": user_text}
        ]
        payload = {
            "model": OLLAMA_MODEL,
            "prompt": _format_glimmer_prompt(messages),
            "raw": True,
            "stream": True,
            "keep_alive": "30m",
            "options": {
                "temperature": 0.5,
                "repeat_penalty": 1.1,
                "num_ctx": 4096,
                "num_predict": 384,
                "stop": ["<|eot|>", "<|end_of_text|>", "<|start|>"],
            },
        }

        client = http_client or httpx.AsyncClient(timeout=httpx.Timeout(120.0, connect=10.0))
        close_client = http_client is None
        buffer = ""
        is_first_chunk = True

        try:
            async with client.stream("POST", OLLAMA_GENERATE_URL, json=payload) as resp:
                if resp.status_code != 200:
                    err_body = (await resp.aread()).decode("utf-8", errors="ignore")
                    raise RuntimeError(f"Ollama HTTP {resp.status_code}: {err_body[:300]}")

                async for line in resp.aiter_lines():
                    if cancel_event.is_set():
                        break
                    if not line:
                        continue
                    data = json.loads(line)
                    token = data.get("response", "")
                    if token:
                        if first_token_at is None:
                            first_token_at = time.perf_counter()
                        full_response_parts.append(token)
                        buffer += token
                        await session.send_json({"type": "token", "text": token})

                        chunk, buffer = pop_speakable_chunk(buffer, is_first_chunk)
                        if chunk:
                            is_first_chunk = False
                            await tts_queue.put(chunk)

                    if data.get("done"):
                        break
        finally:
            if close_client:
                await client.aclose()

        if not cancel_event.is_set() and buffer.strip():
            await tts_queue.put(buffer.strip())

        await tts_queue.put(None)
        if not cancel_event.is_set():
            await tts_task

        full_text = "".join(full_response_parts).strip()
        if not cancel_event.is_set() and full_text:
            session.history.append({"role": "user", "content": user_text})
            session.history.append({"role": "assistant", "content": full_text})
            session.trim_history()
            t_done = time.perf_counter()
            logger.info(
                "Turn done | ttft=%.2fs | ttfa=%.2fs | total=%.2fs | chars=%d",
                (first_token_at - t_turn_start) if first_token_at else -1.0,
                (first_audio_at - t_turn_start) if first_audio_at else -1.0,
                t_done - t_turn_start,
                len(full_text),
            )
            await session.send_json({"type": "done", "full_text": full_text})
            await session.send_json({"type": "status", "state": "idle"})
    except asyncio.CancelledError:
        tts_task.cancel()
        raise
    except Exception as exc:
        logger.exception("Error during LLM/TTS turn: %s", exc)
        tts_task.cancel()
        if not cancel_event.is_set():
            await session.send_json({"type": "error", "message": f"응답 생성 오류: {exc}"})
            await session.send_json({"type": "status", "state": "idle"})
    finally:
        if not tts_task.done():
            tts_task.cancel()


async def _handle_audio_turn(
    session: SessionState,
    audio_bytes: bytes,
    cancel_event: asyncio.Event,
) -> None:
    t0 = time.perf_counter()
    await session.send_json({"type": "status", "state": "transcribing"})
    try:
        suffix = _mime_to_suffix(session.audio_mime)
        async with whisper_lock:
            text = await asyncio.to_thread(_transcribe_audio_bytes, audio_bytes, suffix)
    except asyncio.CancelledError:
        raise
    except Exception as exc:
        logger.exception("Whisper STT error: %s", exc)
        await session.send_json({"type": "error", "message": f"음성 인식 오류: {exc}"})
        await session.send_json({"type": "status", "state": "idle"})
        return

    if cancel_event.is_set():
        return

    stt_elapsed = time.perf_counter() - t0
    logger.info("STT (%.2fs): %s", stt_elapsed, text)

    if not text:
        await session.send_json({"type": "transcript", "text": ""})
        await session.send_json({"type": "status", "state": "idle"})
        return

    await session.send_json({"type": "transcript", "text": text, "stt_sec": round(stt_elapsed, 2)})
    await _run_llm_and_tts(session, text, cancel_event, t0)


@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    if not _is_authed(ws.cookies.get(AUTH_COOKIE)):
        await ws.close(code=1008)
        return
    await ws.accept()
    session = SessionState(ws)
    logger.info("WebSocket client connected")
    await session.send_json(
        {
            "type": "ready",
            "model": OLLAMA_MODEL,
            "whisper_model": WHISPER_MODEL_SIZE,
            "voice": session.voice,
        }
    )

    try:
        while True:
            message = await ws.receive()
            if message.get("type") == "websocket.disconnect":
                break

            if message.get("bytes") is not None:
                audio_bytes = message["bytes"]
                if len(audio_bytes) < 1000:
                    continue
                await session.cancel_active()
                ce = session.cancel_event
                session.active_task = asyncio.create_task(
                    _handle_audio_turn(session, audio_bytes, ce)
                )

            elif message.get("text") is not None:
                try:
                    data = json.loads(message["text"])
                except json.JSONDecodeError:
                    continue

                msg_type = data.get("type")
                if msg_type == "config":
                    voice = data.get("voice")
                    if voice in ALLOWED_VOICES:
                        session.voice = voice
                    audio_mime = data.get("audio_mime")
                    if isinstance(audio_mime, str) and audio_mime:
                        session.audio_mime = audio_mime
                elif msg_type == "clear":
                    await session.cancel_active()
                    session.history.clear()
                    await session.send_json({"type": "cleared"})
                    await session.send_json({"type": "status", "state": "idle"})
                elif msg_type == "interrupt":
                    await session.cancel_active()
                    await session.send_json({"type": "status", "state": "idle"})
                elif msg_type == "text":
                    user_text = str(data.get("text", "")).strip()
                    if not user_text:
                        continue
                    await session.cancel_active()
                    ce = session.cancel_event
                    await session.send_json({"type": "transcript", "text": user_text})
                    session.active_task = asyncio.create_task(
                        _run_llm_and_tts(session, user_text, ce, time.perf_counter())
                    )
    except WebSocketDisconnect:
        logger.info("WebSocket client disconnected")
    except Exception as exc:
        logger.exception("WebSocket error: %s", exc)
    finally:
        await session.cancel_active()
