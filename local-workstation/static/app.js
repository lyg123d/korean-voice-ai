(() => {
  const connDot = document.getElementById("connDot");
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

  // App state
  let ws = null;
  let reconnectTimer = null;
  let serverState = "idle"; // idle | transcribing | thinking | speaking
  let mode = "auto"; // auto | manual
  let autoConversationActive = false;
  let manualRecording = false;
  let audioUnlocked = false;
  let preferredMime = "";

  // Media / VAD state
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

  // VAD tuning
  const RMS_THRESHOLD = 0.022;
  const SILENCE_MS = 1100;
  const MIN_SPEECH_MS = 350;

  // Playback queue
  const audioQueue = [];
  let isPlayingAudio = false;
  let currentAudio = null;
  let turnDoneReceived = false;

  // Chat streaming state
  let activeAiMsgEl = null;
  let activeAiTextEl = null;
  let activeAiText = "";

  const STATE_META = {
    idle: { label: "대기 중", hint: "마이크 버튼을 눌러 대화를 시작하세요" },
    listening: { label: "듣는 중", hint: "말씀하세요. 말이 끝나면 자동 전송됩니다." },
    recording: { label: "녹음 중", hint: "말을 마치면 버튼을 다시 눌러 전송하세요." },
    transcribing: { label: "인식 중", hint: "Whisper가 음성을 텍스트로 변환하고 있습니다..." },
    thinking: { label: "생각 중", hint: "Muse Glimmer 1.5가 답변을 생성하고 있습니다..." },
    speaking: { label: "말하는 중", hint: "끼어들려면 '말 끊기 / 중지' 버튼을 누르세요." },
  };

  function detectAudioMime() {
    if (typeof MediaRecorder === "undefined") return "";
    const candidates = [
      "audio/webm;codecs=opus",
      "audio/webm",
      "audio/mp4",
      "audio/ogg;codecs=opus",
    ];
    for (const mime of candidates) {
      if (MediaRecorder.isTypeSupported(mime)) return mime;
    }
    return "";
  }

  function setVisualState(state) {
    orbWrap.dataset.state = state === "recording" ? "listening" : state;
    const meta = STATE_META[state] || STATE_META.idle;
    stateLabel.textContent = meta.label;
    if (state === "idle" && autoConversationActive) {
      stateHint.textContent = "자동 대화 대기 중...";
    } else {
      stateHint.textContent = meta.hint;
    }

    const busy = serverState === "thinking" || serverState === "speaking" || serverState === "transcribing" || isPlayingAudio;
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

  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    try {
      const a = new Audio();
      a.src = "data:audio/wav;base64,UklGRigAAABXQVZFZm10IBIAAAABAAEARKwAAIhYAQACABAAAABkYXRhAgAAAAEA";
      a.play().catch(() => {});
    } catch (_) {}
  }

  function scrollChatToBottom() {
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  function hideEmptyMsg() {
    if (emptyMsg) emptyMsg.style.display = "none";
  }

  function appendMessage(role, text, metaLabel) {
    hideEmptyMsg();
    const el = document.createElement("div");
    el.className = `msg ${role}`;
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
    return { el, content };
  }

  function startNewAiMessage() {
    const { el, content } = appendMessage("assistant", "", "Muse Glimmer 1.5");
    activeAiMsgEl = el;
    activeAiTextEl = content;
    activeAiText = "";
  }

  function appendAiToken(token) {
    if (!activeAiTextEl) startNewAiMessage();
    activeAiText += token;
    activeAiTextEl.textContent = activeAiText;
    scrollChatToBottom();
  }

  function finalizeAiMessage(fullText) {
    if (activeAiTextEl && fullText) {
      activeAiTextEl.textContent = fullText;
    }
    activeAiMsgEl = null;
    activeAiTextEl = null;
    activeAiText = "";
    scrollChatToBottom();
  }

  // -------------------------------------------------------------------------
  // Audio Playback Queue
  // -------------------------------------------------------------------------
  function enqueueAudio(base64Data, mime = "audio/mpeg") {
    audioQueue.push({ base64Data, mime });
    if (!isPlayingAudio) {
      playNextAudio();
    }
  }

  function playNextAudio() {
    if (audioQueue.length === 0) {
      isPlayingAudio = false;
      currentAudio = null;
      onPlaybackIdle();
      return;
    }
    isPlayingAudio = true;
    const item = audioQueue.shift();
    const src = `data:${item.mime};base64,${item.base64Data}`;
    const audio = new Audio(src);
    currentAudio = audio;
    setVisualState("speaking");

    audio.onended = () => {
      if (currentAudio === audio) {
        currentAudio = null;
        playNextAudio();
      }
    };
    audio.onerror = () => {
      if (currentAudio === audio) {
        currentAudio = null;
        playNextAudio();
      }
    };
    audio.play().catch((err) => {
      console.warn("Audio play blocked:", err);
      if (currentAudio === audio) {
        currentAudio = null;
        playNextAudio();
      }
    });
  }

  function stopAudioPlayback() {
    audioQueue.length = 0;
    isPlayingAudio = false;
    if (currentAudio) {
      try {
        currentAudio.pause();
        currentAudio.src = "";
      } catch (_) {}
      currentAudio = null;
    }
  }

  function onPlaybackIdle() {
    if (turnDoneReceived && !isPlayingAudio && serverState === "idle") {
      if (autoConversationActive && mode === "auto") {
        startAutoListeningLoop();
      } else {
        setVisualState("idle");
      }
    } else if (!isPlayingAudio && serverState === "idle") {
      if (autoConversationActive && mode === "auto") {
        startAutoListeningLoop();
      } else {
        setVisualState("idle");
      }
    }
  }

  // -------------------------------------------------------------------------
  // WebSocket
  // -------------------------------------------------------------------------
  function sendConfig() {
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(
      JSON.stringify({
        type: "config",
        voice: voiceSelect.value,
        audio_mime: preferredMime || "audio/webm",
      })
    );
  }

  function connectWS() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    const proto = location.protocol === "https:" ? "wss:" : "ws:";
    const url = `${proto}//${location.host}/ws`;
    ws = new WebSocket(url);

    ws.onopen = () => {
      connDot.classList.add("online");
      connDot.classList.remove("offline");
      sendConfig();
    };

    ws.onclose = () => {
      connDot.classList.remove("online");
      connDot.classList.add("offline");
      reconnectTimer = setTimeout(connectWS, 2000);
    };

    ws.onerror = () => {
      connDot.classList.remove("online");
      connDot.classList.add("offline");
    };

    ws.onmessage = (event) => {
      let msg;
      try {
        msg = JSON.parse(event.data);
      } catch (_) {
        return;
      }

      switch (msg.type) {
        case "ready":
          break;
        case "status":
          serverState = msg.state;
          if (msg.state === "idle") {
            if (!isPlayingAudio) {
              onPlaybackIdle();
            }
          } else {
            // Pause auto listening while AI processes/speaks to avoid echo
            if (msg.state === "transcribing" || msg.state === "thinking" || msg.state === "speaking") {
              stopVadMonitor();
              if (isCapturingUtterance) {
                discardNextStop = true;
                stopCurrentRecorder();
              }
            }
            if (!(msg.state === "speaking" && isPlayingAudio)) {
              setVisualState(msg.state);
            }
          }
          break;
        case "transcript":
          if (msg.text) {
            const label = msg.stt_sec ? `나 · ${msg.stt_sec}s` : "나";
            appendMessage("user", msg.text, label);
            turnDoneReceived = false;
            startNewAiMessage();
          } else {
            appendMessage("system", "음성이 감지되지 않았습니다. 조금 더 크게 말씀해 주세요.");
          }
          break;
        case "token":
          appendAiToken(msg.text || "");
          break;
        case "audio":
          if (msg.data) {
            enqueueAudio(msg.data, msg.mime || "audio/mpeg");
          }
          break;
        case "done":
          turnDoneReceived = true;
          finalizeAiMessage(msg.full_text || "");
          break;
        case "cleared":
          chatLog.innerHTML = "";
          if (emptyMsg) {
            emptyMsg.style.display = "block";
            chatLog.appendChild(emptyMsg);
          }
          activeAiMsgEl = null;
          activeAiTextEl = null;
          activeAiText = "";
          break;
        case "error":
          appendMessage("system", msg.message || "오류가 발생했습니다.");
          break;
      }
    };
  }

  // -------------------------------------------------------------------------
  // Microphone & VAD
  // -------------------------------------------------------------------------
  async function ensureMicrophone() {
    if (mediaStream && mediaStream.active) {
      if (audioCtx && audioCtx.state === "suspended") {
        await audioCtx.resume();
      }
      return true;
    }
    try {
      mediaStream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const source = audioCtx.createMediaStreamSource(mediaStream);
      analyser = audioCtx.createAnalyser();
      analyser.fftSize = 1024;
      source.connect(analyser);
      return true;
    } catch (err) {
      appendMessage("system", `마이크 권한을 가져올 수 없습니다: ${err.message}`);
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
      if (e.data && e.data.size > 0) {
        recordedChunks.push(e.data);
      }
    };

    mediaRecorder.onstop = async () => {
      const shouldDiscard = discardNextStop;
      discardNextStop = false;
      isCapturingUtterance = false;
      const chunks = recordedChunks;
      recordedChunks = [];

      if (shouldDiscard || chunks.length === 0) return;

      const blob = new Blob(chunks, { type: preferredMime || "audio/webm" });
      if (blob.size < 1200) return;

      if (ws && ws.readyState === WebSocket.OPEN) {
        const buf = await blob.arrayBuffer();
        ws.send(buf);
      }
    };

    mediaRecorder.start(100);
  }

  function stopCurrentRecorder() {
    if (mediaRecorder && mediaRecorder.state !== "inactive") {
      try {
        mediaRecorder.stop();
      } catch (_) {}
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
    if (serverState !== "idle" || isPlayingAudio) return;

    const ok = await ensureMicrophone();
    if (!ok) {
      autoConversationActive = false;
      setVisualState("idle");
      return;
    }

    stopVadMonitor();
    if (!isCapturingUtterance) {
      startRecorder();
    }
    setVisualState("listening");

    const dataArray = new Uint8Array(analyser.fftSize);
    const loop = () => {
      if (!autoConversationActive || mode !== "auto" || serverState !== "idle" || isPlayingAudio) {
        vadRafId = null;
        return;
      }
      analyser.getByteTimeDomainData(dataArray);
      let sum = 0;
      for (let i = 0; i < dataArray.length; i++) {
        const v = (dataArray[i] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / dataArray.length);
      const scale = 1 + Math.min(rms * 4.5, 0.5);
      volumeRing.style.transform = `scale(${scale.toFixed(3)})`;

      const now = performance.now();
      if (rms > RMS_THRESHOLD) {
        if (!speechDetected) {
          speechDetected = true;
          speechStartAt = now;
        }
        lastVoiceAt = now;
        stateLabel.textContent = "말씀 중...";
      } else if (speechDetected) {
        const silentFor = now - lastVoiceAt;
        const spokeFor = lastVoiceAt - speechStartAt;
        if (silentFor >= SILENCE_MS) {
          stopVadMonitor();
          if (spokeFor >= MIN_SPEECH_MS) {
            discardNextStop = false;
            stopCurrentRecorder();
            setVisualState("transcribing");
          } else {
            // Too short noise burst -> restart clean recorder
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
    setVisualState(isPlayingAudio ? "speaking" : serverState);
  }

  async function toggleManualRecording() {
    if (!manualRecording) {
      const ok = await ensureMicrophone();
      if (!ok) return;
      interruptCurrentTurn(false);
      manualRecording = true;
      startRecorder();
      setVisualState("recording");

      // Show live mic volume ring in manual mode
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
        volumeRing.style.transform = `scale(${(1 + Math.min(rms * 4.5, 0.5)).toFixed(3)})`;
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
    stopAudioPlayback();
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "interrupt" }));
    }
    serverState = "idle";
    turnDoneReceived = true;
    activeAiMsgEl = null;
    activeAiTextEl = null;
    activeAiText = "";
    if (resumeAuto && autoConversationActive && mode === "auto") {
      setTimeout(() => startAutoListeningLoop(), 150);
    } else {
      setVisualState("idle");
    }
  }

  function handlePrimaryMicAction() {
    unlockAudio();
    if (mode === "auto") {
      if (autoConversationActive) {
        stopAutoConversation();
      } else {
        autoConversationActive = true;
        if (serverState === "idle" && !isPlayingAudio) {
          startAutoListeningLoop();
        } else {
          setVisualState(isPlayingAudio ? "speaking" : serverState);
        }
      }
    } else {
      toggleManualRecording();
    }
  }

  // -------------------------------------------------------------------------
  // Event Listeners
  // -------------------------------------------------------------------------
  micBtn.addEventListener("click", handlePrimaryMicAction);
  orbBtn.addEventListener("click", handlePrimaryMicAction);

  interruptBtn.addEventListener("click", () => {
    unlockAudio();
    interruptCurrentTurn(true);
  });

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
    setVisualState(serverState);
  });

  modeManualBtn.addEventListener("click", () => {
    if (mode === "manual") return;
    mode = "manual";
    modeManualBtn.classList.add("active");
    modeAutoBtn.classList.remove("active");
    stopAutoConversation();
    setVisualState(serverState);
  });

  voiceSelect.addEventListener("change", () => {
    unlockAudio();
    sendConfig();
  });

  clearBtn.addEventListener("click", () => {
    stopAudioPlayback();
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ type: "clear" }));
    }
  });

  textForm.addEventListener("submit", (e) => {
    e.preventDefault();
    unlockAudio();
    const txt = textInput.value.trim();
    if (!txt || !ws || ws.readyState !== WebSocket.OPEN) return;
    stopAudioPlayback();
    stopVadMonitor();
    if (isCapturingUtterance) {
      discardNextStop = true;
      stopCurrentRecorder();
    }
    textInput.value = "";
    ws.send(JSON.stringify({ type: "text", text: txt }));
  });

  // Homepage CTA & quick prompt chips
  const heroStartBtn = document.getElementById("heroStartBtn");
  if (heroStartBtn) {
    heroStartBtn.addEventListener("click", () => {
      const studio = document.getElementById("studio");
      if (studio) studio.scrollIntoView({ behavior: "smooth" });
      unlockAudio();
      if (mode === "auto" && !autoConversationActive) {
        autoConversationActive = true;
        if (serverState === "idle" && !isPlayingAudio) {
          startAutoListeningLoop();
        }
      }
    });
  }

  document.querySelectorAll(".prompt-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const prompt = chip.getAttribute("data-prompt");
      if (!prompt || !ws || ws.readyState !== WebSocket.OPEN) return;
      unlockAudio();
      stopAudioPlayback();
      stopVadMonitor();
      if (isCapturingUtterance) {
        discardNextStop = true;
        stopCurrentRecorder();
      }
      ws.send(JSON.stringify({ type: "text", text: prompt }));
    });
  });

  // Init
  preferredMime = detectAudioMime();
  setVisualState("idle");
  connectWS();
})();
