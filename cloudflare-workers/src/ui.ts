export const INDEX_HTML = `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <title>음성 AI 대화 · Cloudflare Workers AI</title>
  <link rel="stylesheet" href="/styles.css" />
</head>
<body>
  <div class="app">
    <header class="topbar">
      <div class="brand">
        <span class="conn-dot online" id="connDot" title="연결 상태"></span>
        <h1>음성 AI 대화</h1>
        <span class="badge">Workers AI · Gemma 4 26B · Whisper Turbo</span>
      </div>
      <div class="topbar-actions">
        <select id="voiceSelect" class="voice-select" aria-label="음성 선택">
          <option value="">기본 한국어 음성</option>
        </select>
        <button id="clearBtn" class="icon-btn" title="대화 초기화">초기화</button>
      </div>
    </header>

    <main class="main">
      <section class="orb-stage" aria-live="polite">
        <div class="orb-wrap" id="orbWrap" data-state="idle">
          <div class="volume-ring" id="volumeRing"></div>
          <div class="orb-ring orb-ring-2"></div>
          <div class="orb-ring orb-ring-1"></div>
          <button class="orb" id="orbBtn" title="마이크 시작/중지">
            <span class="orb-icon" id="orbIcon">
              <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <rect x="9" y="2" width="6" height="12" rx="3" />
                <path d="M5 10a7 7 0 0 0 14 0" />
                <line x1="12" y1="17" x2="12" y2="21" />
                <line x1="8" y1="21" x2="16" y2="21" />
              </svg>
            </span>
          </button>
        </div>
        <div class="state-label" id="stateLabel">대기 중</div>
        <div class="state-hint" id="stateHint">마이크 버튼을 눌러 대화를 시작하세요</div>
      </section>

      <section class="chat-panel" id="chatLog" aria-label="대화 내역">
        <div class="empty-msg" id="emptyMsg">
          말씀하시거나 아래 입력창에 메시지를 입력하면<br />
          Cloudflare Workers AI가 한국어 음성과 텍스트로 대답합니다.
        </div>
      </section>
    </main>

    <footer class="controls">
      <div class="mode-row">
        <div class="mode-toggle" role="group" aria-label="대화 모드">
          <button class="mode-btn active" id="modeAuto" data-mode="auto">자동 대화 (말 끝나면 자동 전송)</button>
          <button class="mode-btn" id="modeManual" data-mode="manual">수동 버튼</button>
        </div>
        <button id="interruptBtn" class="interrupt-btn" disabled>말 끊기 / 중지</button>
      </div>

      <div class="action-row">
        <button id="micBtn" class="mic-btn" title="마이크 시작/중지">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="9" y="2" width="6" height="12" rx="3" />
            <path d="M5 10a7 7 0 0 0 14 0" />
            <line x1="12" y1="17" x2="12" y2="21" />
          </svg>
          <span id="micBtnLabel">대화 시작</span>
        </button>

        <form class="text-form" id="textForm">
          <input
            type="text"
            id="textInput"
            placeholder="텍스트로 질문 입력..."
            autocomplete="off"
          />
          <button type="submit" class="send-btn" id="sendBtn">전송</button>
        </form>
      </div>
    </footer>
  </div>

  <script src="/app.js"></script>
</body>
</html>
`;

export const STYLES_CSS = `:root {
  --bg: #070b14;
  --bg-grad: radial-gradient(circle at 20% 0%, #142243 0%, transparent 45%),
             radial-gradient(circle at 80% 100%, #1c1538 0%, transparent 45%),
             #070b14;
  --panel: rgba(17, 25, 42, 0.72);
  --panel-border: rgba(148, 163, 184, 0.16);
  --text: #eef2ff;
  --text-muted: #94a3b8;
  --accent: #38bdf8;
  --danger: #ef4444;
  --user-bubble: linear-gradient(135deg, #2563eb, #4f46e5);
  --ai-bubble: rgba(30, 41, 59, 0.85);
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html, body {
  height: 100%;
  font-family: "Pretendard", "Malgun Gothic", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  background: var(--bg-grad);
  color: var(--text);
  overflow: hidden;
  -webkit-font-smoothing: antialiased;
}

.app {
  display: flex;
  flex-direction: column;
  height: 100dvh;
  max-width: 920px;
  margin: 0 auto;
  padding: 12px 16px 14px;
  gap: 10px;
}

.topbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  background: var(--panel);
  border: 1px solid var(--panel-border);
  border-radius: 16px;
  backdrop-filter: blur(16px);
  flex-wrap: wrap;
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.brand h1 {
  font-size: 1.05rem;
  font-weight: 700;
  letter-spacing: -0.02em;
}

.conn-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #64748b;
  transition: background 0.25s, box-shadow 0.25s;
}

.conn-dot.online {
  background: #22c55e;
  box-shadow: 0 0 10px rgba(34, 197, 94, 0.75);
}

.conn-dot.offline {
  background: var(--danger);
  box-shadow: 0 0 10px rgba(239, 68, 68, 0.75);
}

.badge {
  font-size: 0.72rem;
  color: #fde68a;
  background: rgba(245, 158, 11, 0.14);
  border: 1px solid rgba(245, 158, 11, 0.32);
  padding: 3px 9px;
  border-radius: 999px;
  white-space: nowrap;
}

.topbar-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.voice-select,
.icon-btn {
  height: 34px;
  border-radius: 10px;
  border: 1px solid var(--panel-border);
  background: rgba(15, 23, 42, 0.75);
  color: var(--text);
  font-size: 0.82rem;
  padding: 0 10px;
  cursor: pointer;
  max-width: 190px;
  transition: border-color 0.2s, background 0.2s;
}

.voice-select:hover,
.icon-btn:hover {
  border-color: rgba(148, 163, 184, 0.45);
  background: rgba(30, 41, 59, 0.9);
}

.main {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.orb-stage {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 16px 12px 10px;
  flex-shrink: 0;
}

.orb-wrap {
  position: relative;
  width: 148px;
  height: 148px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.volume-ring {
  position: absolute;
  inset: 10px;
  border-radius: 50%;
  border: 2px solid rgba(16, 185, 129, 0);
  transform: scale(1);
  transition: transform 0.07s linear, border-color 0.15s ease;
  pointer-events: none;
}

.orb-ring {
  position: absolute;
  border-radius: 50%;
  border: 1px solid rgba(56, 189, 248, 0.22);
  pointer-events: none;
}

.orb-ring-1 { inset: 14px; }
.orb-ring-2 { inset: 0; border-color: rgba(129, 140, 248, 0.14); }

.orb {
  position: relative;
  z-index: 2;
  width: 98px;
  height: 98px;
  border-radius: 50%;
  border: none;
  cursor: pointer;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  background: radial-gradient(circle at 30% 30%, #f59e0b, #ea580c 70%, #431407);
  box-shadow: 0 0 36px rgba(245, 158, 11, 0.35), inset 0 0 18px rgba(255, 255, 255, 0.2);
  transition: transform 0.2s ease, background 0.3s ease, box-shadow 0.3s ease;
}

.orb:hover { transform: scale(1.04); }
.orb:active { transform: scale(0.96); }

.orb-wrap[data-state="idle"] .orb { animation: breathe 4s ease-in-out infinite; }

.orb-wrap[data-state="listening"] .orb {
  background: radial-gradient(circle at 30% 30%, #34d399, #059669 72%, #064e3b);
  box-shadow: 0 0 42px rgba(16, 185, 129, 0.55), inset 0 0 20px rgba(255, 255, 255, 0.25);
}
.orb-wrap[data-state="listening"] .volume-ring { border-color: rgba(52, 211, 153, 0.55); }
.orb-wrap[data-state="listening"] .orb-ring-1 {
  border-color: rgba(16, 185, 129, 0.4);
  animation: ripple 1.8s ease-out infinite;
}

.orb-wrap[data-state="transcribing"] .orb {
  background: radial-gradient(circle at 30% 30%, #22d3ee, #0284c7 72%, #0c4a6e);
  box-shadow: 0 0 42px rgba(6, 182, 212, 0.5);
  animation: pulse 1.1s ease-in-out infinite;
}

.orb-wrap[data-state="thinking"] .orb {
  background: radial-gradient(circle at 30% 30%, #fbbf24, #d97706 72%, #78350f);
  box-shadow: 0 0 44px rgba(245, 158, 11, 0.5);
  animation: spinPulse 1.6s ease-in-out infinite;
}
.orb-wrap[data-state="thinking"] .orb-ring-1 {
  border: 2px dashed rgba(251, 191, 36, 0.65);
  animation: spin 3s linear infinite;
}

.orb-wrap[data-state="speaking"] .orb {
  background: radial-gradient(circle at 30% 30%, #c084fc, #7c3aed 72%, #3b0764);
  box-shadow: 0 0 50px rgba(139, 92, 246, 0.65), inset 0 0 22px rgba(255, 255, 255, 0.3);
  animation: speakPulse 0.85s ease-in-out infinite alternate;
}
.orb-wrap[data-state="speaking"] .orb-ring-1 {
  border-color: rgba(167, 139, 250, 0.5);
  animation: ripple 1.4s ease-out infinite;
}
.orb-wrap[data-state="speaking"] .orb-ring-2 {
  border-color: rgba(167, 139, 250, 0.3);
  animation: ripple 1.4s ease-out 0.45s infinite;
}

.state-label { margin-top: 8px; font-size: 1rem; font-weight: 700; letter-spacing: -0.01em; }
.state-hint { margin-top: 3px; font-size: 0.8rem; color: var(--text-muted); text-align: center; }

.chat-panel {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 14px;
  background: var(--panel);
  border: 1px solid var(--panel-border);
  border-radius: 18px;
  backdrop-filter: blur(16px);
  display: flex;
  flex-direction: column;
  gap: 10px;
  scroll-behavior: smooth;
}

.empty-msg {
  margin: auto;
  text-align: center;
  color: var(--text-muted);
  font-size: 0.88rem;
  line-height: 1.6;
}

.msg {
  max-width: 82%;
  padding: 10px 14px;
  border-radius: 16px;
  font-size: 0.94rem;
  line-height: 1.55;
  word-break: break-word;
  white-space: pre-wrap;
}

.msg-meta {
  font-size: 0.7rem;
  color: rgba(226, 232, 240, 0.65);
  margin-bottom: 3px;
  font-weight: 600;
}

.msg.user {
  align-self: flex-end;
  background: var(--user-bubble);
  color: #fff;
  border-bottom-right-radius: 4px;
}

.msg.assistant {
  align-self: flex-start;
  background: var(--ai-bubble);
  border: 1px solid rgba(148, 163, 184, 0.16);
  color: var(--text);
  border-bottom-left-radius: 4px;
}

.msg.system {
  align-self: center;
  max-width: 92%;
  font-size: 0.8rem;
  color: #fca5a5;
  background: rgba(239, 68, 68, 0.12);
  border: 1px solid rgba(239, 68, 68, 0.25);
  border-radius: 10px;
  padding: 6px 12px;
}

.controls {
  display: flex;
  flex-direction: column;
  gap: 10px;
  padding: 12px;
  background: var(--panel);
  border: 1px solid var(--panel-border);
  border-radius: 18px;
  backdrop-filter: blur(16px);
  flex-shrink: 0;
}

.mode-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}

.mode-toggle {
  display: inline-flex;
  background: rgba(15, 23, 42, 0.8);
  border: 1px solid var(--panel-border);
  border-radius: 10px;
  padding: 3px;
  gap: 3px;
}

.mode-btn {
  border: none;
  background: transparent;
  color: var(--text-muted);
  font-size: 0.78rem;
  font-weight: 600;
  padding: 6px 11px;
  border-radius: 8px;
  cursor: pointer;
  transition: background 0.2s, color 0.2s;
}

.mode-btn.active { background: rgba(245, 158, 11, 0.22); color: #fef3c7; }

.interrupt-btn {
  height: 34px;
  padding: 0 13px;
  border-radius: 10px;
  border: 1px solid rgba(239, 68, 68, 0.4);
  background: rgba(239, 68, 68, 0.18);
  color: #fecaca;
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
}
.interrupt-btn:hover:not(:disabled) { background: rgba(239, 68, 68, 0.32); }
.interrupt-btn:disabled { opacity: 0.35; cursor: not-allowed; }

.action-row { display: flex; align-items: center; gap: 10px; }

.mic-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 46px;
  padding: 0 18px;
  border-radius: 13px;
  border: none;
  background: linear-gradient(135deg, #f59e0b, #ea580c);
  color: #fff;
  font-size: 0.9rem;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
  box-shadow: 0 4px 18px rgba(245, 158, 11, 0.3);
}
.mic-btn.recording {
  background: linear-gradient(135deg, #10b981, #059669);
  box-shadow: 0 4px 18px rgba(16, 185, 129, 0.4);
}
.mic-btn.stop-mode {
  background: linear-gradient(135deg, #ef4444, #dc2626);
  box-shadow: 0 4px 18px rgba(239, 68, 68, 0.4);
}

.text-form { flex: 1; display: flex; gap: 8px; min-width: 0; }
.text-form input {
  flex: 1;
  min-width: 0;
  height: 46px;
  border-radius: 13px;
  border: 1px solid var(--panel-border);
  background: rgba(15, 23, 42, 0.78);
  color: var(--text);
  font-size: 0.9rem;
  padding: 0 14px;
  outline: none;
}
.text-form input:focus { border-color: #f59e0b; }

.send-btn {
  height: 46px;
  padding: 0 16px;
  border-radius: 13px;
  border: 1px solid rgba(245, 158, 11, 0.35);
  background: rgba(245, 158, 11, 0.16);
  color: #fef3c7;
  font-size: 0.88rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
}

@keyframes breathe { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.04); } }
@keyframes pulse { 0%, 100% { transform: scale(0.98); } 50% { transform: scale(1.06); } }
@keyframes spinPulse { 0%, 100% { transform: scale(0.96); } 50% { transform: scale(1.05); } }
@keyframes speakPulse { 0% { transform: scale(1); } 100% { transform: scale(1.09); } }
@keyframes ripple { 0% { transform: scale(0.85); opacity: 0.85; } 100% { transform: scale(1.32); opacity: 0; } }
@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }

@media (max-width: 600px) {
  .app { padding: 8px 10px 10px; gap: 8px; }
  .badge { display: none; }
  .orb-stage { padding: 8px 8px 4px; }
  .orb-wrap { width: 122px; height: 122px; }
  .orb { width: 82px; height: 82px; }
  .action-row { flex-direction: column; align-items: stretch; }
  .mic-btn { width: 100%; }
  .msg { max-width: 90%; font-size: 0.9rem; }
}
`;

export const APP_JS = `(() => {
  const voiceSelect = document.getElementById("voiceSelect");
  const clearBtn = document.getElementById("clearBtn");
  const orbWrap = document.getElementById("orbWrap");
  const orbBtn = document.getElementById("orbBtn");
  const volumeRing = document.getElementById("volumeRing");
  const stateLabel = document.getElementById("stateLabel");
  const stateHint = document.getElementById("stateHint");
  const chatLog = document.getElementById("chatLog");
  const emptyMsg = document.getElementById("emptyMsg");
  const modeAutoBtn = document.getElementById("modeAuto");
  const modeManualBtn = document.getElementById("modeManual");
  const interruptBtn = document.getElementById("interruptBtn");
  const micBtn = document.getElementById("micBtn");
  const micBtnLabel = document.getElementById("micBtnLabel");
  const textForm = document.getElementById("textForm");
  const textInput = document.getElementById("textInput");

  let appState = "idle"; // idle | listening | recording | transcribing | thinking | speaking
  let mode = "auto";
  let autoConversationActive = false;
  let manualRecording = false;
  let preferredMime = "";
  let history = [];
  let activeAbort = null;

  // Media / VAD
  let mediaStream = null;
  let audioCtx = null;
  let analyser = null;
  let vadRafId = null;
  let mediaRecorder = null;
  let recordedChunks = [];
  let speechDetected = false;
  let speechStartAt = 0;
  let lastVoiceAt = 0;
  let isCapturingUtterance = false;
  let discardNextStop = false;

  const RMS_THRESHOLD = 0.022;
  const SILENCE_MS = 1100;
  const MIN_SPEECH_MS = 350;

  // SpeechSynthesis TTS
  let koVoices = [];
  let pendingUtterances = 0;
  let streamFinished = true;

  const STATE_META = {
    idle: { label: "대기 중", hint: "마이크 버튼을 눌러 대화를 시작하세요" },
    listening: { label: "듣는 중", hint: "말씀하세요. 말이 끝나면 자동 전송됩니다." },
    recording: { label: "녹음 중", hint: "말을 마치면 버튼을 다시 눌러 전송하세요." },
    transcribing: { label: "인식 중", hint: "Workers AI Whisper가 음성을 변환 중입니다..." },
    thinking: { label: "생각 중", hint: "Gemma 4 26B가 답변을 생성 중입니다..." },
    speaking: { label: "말하는 중", hint: "끼어들려면 '말 끊기 / 중지' 버튼을 누르세요." },
  };

  function populateVoices() {
    if (!("speechSynthesis" in window)) {
      voiceSelect.innerHTML = '<option value="">브라우저 TTS 미지원</option>';
      return;
    }
    const all = window.speechSynthesis.getVoices() || [];
    koVoices = all.filter((v) => v.lang && v.lang.toLowerCase().startsWith("ko"));
    const prev = voiceSelect.value;
    voiceSelect.innerHTML = "";
    if (koVoices.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "기본 한국어 음성";
      voiceSelect.appendChild(opt);
      return;
    }
    koVoices.forEach((v, i) => {
      const opt = document.createElement("option");
      opt.value = v.name;
      opt.textContent = v.name.replace(/^Microsoft\\s+/i, "").replace(/\\s+-\\s+Korean.*$/i, "") || ("한국어 음성 " + (i + 1));
      voiceSelect.appendChild(opt);
    });
    if (prev && koVoices.some((v) => v.name === prev)) {
      voiceSelect.value = prev;
    }
  }

  if ("speechSynthesis" in window) {
    populateVoices();
    window.speechSynthesis.onvoiceschanged = populateVoices;
  }

  function detectAudioMime() {
    if (typeof MediaRecorder === "undefined") return "";
    const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
    for (const mime of candidates) {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    }
    return "";
  }

  function setVisualState(state) {
    appState = state;
    orbWrap.dataset.state = state === "recording" ? "listening" : state;
    const meta = STATE_META[state] || STATE_META.idle;
    stateLabel.textContent = meta.label;
    stateHint.textContent = (state === "idle" && autoConversationActive) ? "자동 대화 대기 중..." : meta.hint;
    const busy = state === "transcribing" || state === "thinking" || state === "speaking";
    interruptBtn.disabled = !busy;

    if (mode === "manual") {
      micBtn.classList.toggle("recording", manualRecording);
      micBtn.classList.remove("stop-mode");
      micBtnLabel.textContent = manualRecording ? "전송하기" : "눌러서 말하기";
    } else {
      micBtn.classList.toggle("stop-mode", autoConversationActive);
      micBtn.classList.remove("recording");
      micBtnLabel.textContent = autoConversationActive ? "자동 대화 끄기" : "대화 시작";
    }
    if (state !== "listening" && state !== "recording") {
      volumeRing.style.transform = "scale(1)";
    }
  }

  function scrollChatToBottom() { chatLog.scrollTop = chatLog.scrollHeight; }
  function hideEmptyMsg() { if (emptyMsg) emptyMsg.style.display = "none"; }

  function appendMessage(role, text, metaLabel) {
    hideEmptyMsg();
    const el = document.createElement("div");
    el.className = "msg " + role;
    if (metaLabel) {
      const meta = document.createElement("div");
      meta.className = "msg-meta";
      meta.textContent = metaLabel;
      el.appendChild(meta);
    }
    const content = document.createElement("div");
    content.textContent = text;
    el.appendChild(content);
    chatLog.appendChild(el);
    scrollChatToBottom();
    return content;
  }

  function cleanForTts(text) {
    return text
      .replace(/^\s*[-•]\s+/gm, "")
      .replace(/[*#\`~_>|]+/g, "")
      .replace(/\\[([^\\]]+)\\]\\([^)]+\\)/g, "$1")
      .replace(/\\s+/g, " ")
      .trim();
  }

  function speakChunk(raw) {
    if (!("speechSynthesis" in window)) return;
    const cleaned = cleanForTts(raw);
    if (!cleaned) return;
    const u = new SpeechSynthesisUtterance(cleaned);
    u.lang = "ko-KR";
    const chosen = koVoices.find((v) => v.name === voiceSelect.value) || koVoices[0];
    if (chosen) u.voice = chosen;
    u.rate = 1.03;
    pendingUtterances++;
    setVisualState("speaking");

    u.onend = () => {
      pendingUtterances = Math.max(0, pendingUtterances - 1);
      if (pendingUtterances === 0 && streamFinished) {
        onTurnFinished();
      }
    };
    u.onerror = () => {
      pendingUtterances = Math.max(0, pendingUtterances - 1);
      if (pendingUtterances === 0 && streamFinished) {
        onTurnFinished();
      }
    };
    window.speechSynthesis.speak(u);
  }

  function stopSpeaking() {
    pendingUtterances = 0;
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.cancel(); } catch (_) {}
    }
  }

  function onTurnFinished() {
    if (autoConversationActive && mode === "auto") {
      setTimeout(() => startAutoListeningLoop(), 180);
    } else {
      setVisualState("idle");
    }
  }

  function popSentence(buf, isFirst) {
    for (let i = 0; i < buf.length; i++) {
      const ch = buf[i];
      if (ch === "." || ch === "!" || ch === "?" || ch === "。" || ch === "\\n") {
        const chunk = buf.slice(0, i + 1).trim();
        const rest = buf.slice(i + 1).trimStart();
        if (chunk.length >= 4) return [chunk, rest];
      }
    }
    if (isFirst && buf.length >= 45) {
      const ci = buf.lastIndexOf(",");
      if (ci >= 18) return [buf.slice(0, ci + 1).trim(), buf.slice(ci + 1).trimStart()];
    }
    return [null, buf];
  }

  async function runChatTurn(userText) {
    if (activeAbort) activeAbort.abort();
    const abortCtrl = new AbortController();
    activeAbort = abortCtrl;
    streamFinished = false;
    setVisualState("thinking");

    const aiContent = appendMessage("assistant", "", "Gemma 4 26B");
    let fullText = "";
    let speakBuf = "";
    let isFirstChunk = true;

    const reqMessages = history.slice(-20).concat([{ role: "user", content: userText }]);

    try {
      const resp = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messages: reqMessages }),
        signal: abortCtrl.signal,
      });
      if (!resp.ok || !resp.body) {
        const errText = await resp.text().catch(() => "");
        throw new Error("HTTP " + resp.status + " " + errText.slice(0, 200));
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let sseBuf = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        sseBuf += decoder.decode(value, { stream: true });
        const lines = sseBuf.split("\\n");
        sseBuf = lines.pop() || "";

        for (const rawLine of lines) {
          const line = rawLine.trim();
          if (!line.startsWith("data:")) continue;
          const payload = line.slice(5).trim();
          if (!payload || payload === "[DONE]") continue;
          let parsed;
          try { parsed = JSON.parse(payload); } catch (_) { continue; }
          const token = parsed.response ?? parsed.choices?.[0]?.delta?.content ?? "";
          if (!token) continue;
          fullText += token;
          speakBuf += token;
          aiContent.textContent = fullText;
          scrollChatToBottom();

          const [chunk, rest] = popSentence(speakBuf, isFirstChunk);
          if (chunk) {
            isFirstChunk = false;
            speakBuf = rest;
            speakChunk(chunk);
          }
        }
      }

      if (speakBuf.trim()) {
        speakChunk(speakBuf.trim());
      }

      streamFinished = true;
      if (fullText.trim()) {
        history.push({ role: "user", content: userText });
        history.push({ role: "assistant", content: fullText.trim() });
        if (history.length > 20) history = history.slice(-20);
      }
      if (pendingUtterances === 0) {
        onTurnFinished();
      }
    } catch (err) {
      streamFinished = true;
      if (err.name === "AbortError") return;
      appendMessage("system", "응답 생성 오류: " + err.message);
      setVisualState("idle");
    } finally {
      if (activeAbort === abortCtrl) activeAbort = null;
    }
  }

  async function handleAudioBlob(blob) {
    if (activeAbort) activeAbort.abort();
    const abortCtrl = new AbortController();
    activeAbort = abortCtrl;
    const t0 = performance.now();
    setVisualState("transcribing");

    try {
      const resp = await fetch("/api/stt", {
        method: "POST",
        headers: { "Content-Type": blob.type || "audio/webm" },
        body: blob,
        signal: abortCtrl.signal,
      });
      if (!resp.ok) {
        const errText = await resp.text().catch(() => "");
        throw new Error("HTTP " + resp.status + " " + errText.slice(0, 200));
      }
      const data = await resp.json();
      const text = (data.text || "").trim();
      const sec = ((performance.now() - t0) / 1000).toFixed(2);
      if (!text) {
        appendMessage("system", "음성이 감지되지 않았습니다. 조금 더 크게 말씀해 주세요.");
        onTurnFinished();
        return;
      }
      appendMessage("user", text, "나 · " + sec + "s");
      await runChatTurn(text);
    } catch (err) {
      if (err.name === "AbortError") return;
      appendMessage("system", "음성 인식 오류: " + err.message);
      setVisualState("idle");
    }
  }

  // Microphone & VAD
  async function ensureMicrophone() {
    if (mediaStream && mediaStream.active) {
      if (audioCtx && audioCtx.state === "suspended") await audioCtx.resume();
      return true;
    }
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioCtx.createMediaStreamSource(mediaStream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      return true;
    } catch (err) {
      appendMessage("system", "마이크 권한을 가져올 수 없습니다: " + err.message);
      return false;
    }
  }

  function startRecorder() {
    if (!mediaStream || isCapturingUtterance) return;
    recordedChunks = [];
    discardNextStop = false;
    const options = preferredMime ? { mimeType: preferredMime } : undefined;
    try {
      mediaRecorder = options ? new MediaRecorder(mediaStream, options) : new MediaRecorder(mediaStream);
    } catch (_) {
      mediaRecorder = new MediaRecorder(mediaStream);
    }
    isCapturingUtterance = true;
    speechDetected = false;
    speechStartAt = 0;
    lastVoiceAt = 0;

    mediaRecorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) recordedChunks.push(e.data);
    };
    mediaRecorder.onstop = () => {
      const shouldDiscard = discardNextStop;
      discardNextStop = false;
      isCapturingUtterance = false;
      const chunks = recordedChunks;
      recordedChunks = [];
      if (shouldDiscard || chunks.length === 0) return;
      const blob = new Blob(chunks, { type: preferredMime || "audio/webm" });
      if (blob.size < 1200) return;
      handleAudioBlob(blob);
    };
    mediaRecorder.start(100);
  }

  function stopCurrentRecorder() {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      try { mediaRecorder.stop(); } catch (_) {}
    } else {
      isCapturingUtterance = false;
    }
  }

  function stopVadMonitor() {
    if (vadRafId !== null) {
      cancelAnimationFrame(vadRafId);
      vadRafId = null;
    }
  }

  async function startAutoListeningLoop() {
    if (!autoConversationActive || mode !== "auto") return;
    if (appState === "transcribing" || appState === "thinking" || appState === "speaking") return;
    const ok = await ensureMicrophone();
    if (!ok) {
      autoConversationActive = false;
      setVisualState("idle");
      return;
    }
    stopVadMonitor();
    if (!isCapturingUtterance) startRecorder();
    setVisualState("listening");

    const dataArray = new Uint8Array(analyser.fftSize);
    const loop = () => {
      if (!autoConversationActive || mode !== "auto") { vadRafId = null; return; }
      analyser.getByteTimeDomainData(dataArray);
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const v = (dataArray[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / dataArray.length);
      volumeRing.style.transform = "scale(" + (1 + Math.min(rms * 4.5, 0.5)).toFixed(3) + ")";
      const now = performance.now();
      if (rms > RMS_THRESHOLD) {
        if (!speechDetected) { speechDetected = true; speechStartAt = now; }
        lastVoiceAt = now;
        stateLabel.textContent = "말씀 중...";
      } else if (speechDetected) {
        if (now - lastVoiceAt >= SILENCE_MS) {
          stopVadMonitor();
          if (lastVoiceAt - speechStartAt >= MIN_SPEECH_MS) {
            discardNextStop = false;
            stopCurrentRecorder();
            setVisualState("transcribing");
          } else {
            discardNextStop = true;
            stopCurrentRecorder();
            setTimeout(() => startAutoListeningLoop(), 120);
          }
          return;
        }
      }
      vadRafId = requestAnimationFrame(loop);
    };
    vadRafId = requestAnimationFrame(loop);
  }

  function stopAutoConversation() {
    autoConversationActive = false;
    stopVadMonitor();
    if (isCapturingUtterance) {
      discardNextStop = true;
      stopCurrentRecorder();
    }
    setVisualState(pendingUtterances > 0 ? "speaking" : "idle");
  }

  async function toggleManualRecording() {
    if (!manualRecording) {
      const ok = await ensureMicrophone();
      if (!ok) return;
      interruptCurrentTurn(false);
      manualRecording = true;
      startRecorder();
      setVisualState("recording");

      const dataArray = new Uint8Array(analyser.fftSize);
      const ringLoop = () => {
        if (!manualRecording) return;
        analyser.getByteTimeDomainData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          const v = (dataArray[i] - 128) / 128;
          sum += v * v;
        }
        const rms = Math.sqrt(sum / dataArray.length);
        volumeRing.style.transform = "scale(" + (1 + Math.min(rms * 4.5, 0.5)).toFixed(3) + ")";
        vadRafId = requestAnimationFrame(ringLoop);
      };
      vadRafId = requestAnimationFrame(ringLoop);
    } else {
      manualRecording = false;
      stopVadMonitor();
      discardNextStop = false;
      stopCurrentRecorder();
      setVisualState("transcribing");
    }
  }

  function interruptCurrentTurn(resumeAuto = true) {
    if (activeAbort) { activeAbort.abort(); activeAbort = null; }
    streamFinished = true;
    stopSpeaking();
    if (resumeAuto && autoConversationActive && mode === "auto") {
      setTimeout(() => startAutoListeningLoop(), 150);
    } else {
      setVisualState("idle");
    }
  }

  function handlePrimaryMicAction() {
    if ("speechSynthesis" in window) {
      try { window.speechSynthesis.resume(); } catch (_) {}
    }
    if (mode === "auto") {
      if (autoConversationActive) stopAutoConversation();
      else {
        autoConversationActive = true;
        startAutoListeningLoop();
      }
    } else {
      toggleManualRecording();
    }
  }

  micBtn.addEventListener("click", handlePrimaryMicAction);
  orbBtn.addEventListener("click", handlePrimaryMicAction);
  interruptBtn.addEventListener("click", () => interruptCurrentTurn(true));

  modeAutoBtn.addEventListener("click", () => {
    if (mode === "auto") return;
    mode = "auto";
    modeAutoBtn.classList.add("active");
    modeManualBtn.classList.remove("active");
    if (manualRecording) {
      manualRecording = false;
      stopVadMonitor();
      discardNextStop = true;
      stopCurrentRecorder();
    }
    setVisualState("idle");
  });

  modeManualBtn.addEventListener("click", () => {
    if (mode === "manual") return;
    mode = "manual";
    modeManualBtn.classList.add("active");
    modeAutoBtn.classList.remove("active");
    stopAutoConversation();
    setVisualState("idle");
  });

  clearBtn.addEventListener("click", () => {
    interruptCurrentTurn(false);
    history = [];
    chatLog.innerHTML = "";
    if (emptyMsg) { emptyMsg.style.display = "block"; chatLog.appendChild(emptyMsg); }
  });

  textForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const txt = textInput.value.trim();
    if (!txt) return;
    stopSpeaking();
    stopVadMonitor();
    if (isCapturingUtterance) { discardNextStop = true; stopCurrentRecorder(); }
    textInput.value = "";
    appendMessage("user", txt, "나");
    runChatTurn(txt);
  });

  preferredMime = detectAudioMime();
  setVisualState("idle");
})();
`;
