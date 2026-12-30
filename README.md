<div align="center">

# 🎙️ K-Voice AI

**어디서나 바로 이어지는 실시간 한국어 음성 AI 채팅**

<a href="https://korean-voice-ai.z28933227.workers.dev">
  <img src="https://img.shields.io/badge/Cloudflare%20Workers%20AI-Live%20Demo-F38020?style=for-the-badge&logo=cloudflare&logoColor=white" alt="Live Demo" />
</a>

<br />

<img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
<img src="https://img.shields.io/badge/Python%203.12-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python 3.12" />
<img src="https://img.shields.io/badge/FastAPI-009688?style=flat-square&logo=fastapi&logoColor=white" alt="FastAPI" />
<img src="https://img.shields.io/badge/Cloudflare%20Workers%20AI-F38020?style=flat-square&logo=cloudflareworkers&logoColor=white" alt="Cloudflare Workers AI" />
<img src="https://img.shields.io/badge/Ollama-000000?style=flat-square&logo=ollama&logoColor=white" alt="Ollama" />
<img src="https://img.shields.io/badge/Whisper-412991?style=flat-square&logo=openai&logoColor=white" alt="Whisper" />

<br />

<p>
  <a href="https://korean-voice-ai.z28933227.workers.dev"><strong>라이브 데모</strong></a> ·
  <a href="#-ui-미리보기">UI 미리보기</a> ·
  <a href="#-주요-기능">주요 기능</a> ·
  <a href="#-아키텍처-및-실행-구성">아키텍처</a> ·
  <a href="#-로컬-하드웨어-최적화-및-벤치마크">성능 벤치마크</a> ·
  <a href="#-빠른-시작">빠른 시작</a>
</p>

<a href="https://korean-voice-ai.z28933227.workers.dev">
  <img src="docs/images/hero.png" alt="K-Voice AI 메인 화면" width="100%" />
</a>

</div>

> [!TIP]
> **라이브 데모 (Cloudflare Workers AI)** — [korean-voice-ai.z28933227.workers.dev](https://korean-voice-ai.z28933227.workers.dev)  
> 별도 설치나 도메인 없이 PC·모바일 브라우저에서 HTTPS 환경으로 즉시 한국어 음성 대화를 체험할 수 있습니다.

한국어 실시간 음성 대화 웹 애플리케이션 모노레포입니다.  
두 가지 실행 구성을 모두 포함하고 있습니다.

1. **`local-workstation/`**: 워크스테이션 로컬 구동 버전 (**`Muse Glimmer 1.5 30B (IQ3)` 100% GPU + `Whisper small` CPU `int8` + `edge-tts`**)
2. **`cloudflare-workers/`**: Cloudflare Workers + Workers AI 클라우드 배포 버전 (**`Gemma 4 26B A4B` + `Whisper large-v3-turbo` + 브라우저 한국어 TTS**)

---

## 🖼️ UI 미리보기

<p align="center">
  <img src="docs/images/voice-studio.png" alt="K-Voice AI 실시간 음성 AI 스튜디오" width="100%" />
  <br />
  <sub>
    상태별 애니메이션 음성 오브 · 자동(VAD) / 수동 버튼 모드 전환 · 빠른 질문 칩 · 실시간 스트리밍 대화 로그
  </sub>
</p>

---

## ✨ 주요 기능

| 기능 | 설명 |
| :--- | :--- |
| **🎧 자동 대화 모드 (VAD)** | 말이 끝나면 자동으로 인식·전송하고, AI 답변 재생이 끝나면 다시 듣기 모드로 복귀합니다. |
| **🎙️ 수동 버튼 모드** | 버튼을 직접 눌러 녹음 시작과 전송 시점을 제어할 수 있습니다. |
| **🔊 문장 단위 스트리밍 TTS** | 답변 전체가 끝나기를 기다리지 않고 첫 문장이 완성되는 즉시 음성 출력을 시작합니다. |
| **✋ 말 끊기 / 중지 (Barge-in)** | AI가 생각 중이거나 말하는 도중에도 즉시 중단하고 다음 발화로 전환합니다. |
| **⌨️ 텍스트 입력 폴백** | 마이크가 없는 환경에서도 일반 채팅 입력으로 동일하게 대화할 수 있습니다. |
| **🌌 모바일 대응 다크 글래스모피즘 UI** | 상태별 애니메이션 오브(`대기 / 듣는 중 / 인식 중 / 생각 중 / 말하는 중`)와 반응형 레이아웃을 제공합니다. |

---

## 🏗️ 아키텍처 및 실행 구성

```mermaid
flowchart LR
    subgraph Cloud["Cloudflare Workers AI (클라우드)"]
        direction LR
        C1["Browser Mic / VAD"] --> C2["Whisper large-v3-turbo (STT)"]
        C2 --> C3["Gemma 4 26B A4B (SSE)"]
        C3 --> C4["Web Speech API (TTS)"]
    end

    subgraph Local["Local Workstation (RTX A4000 16GB)"]
        direction LR
        L1["Browser Mic / WebSocket"] --> L2["faster-whisper small (CPU int8)"]
        L2 --> L3["Muse Glimmer 1.5 30B IQ3 (GPU)"]
        L3 --> L4["edge-tts (Streaming Audio)"]
    end
```

### 두 가지 구성 비교

| 항목 | `local-workstation/` (로컬) | `cloudflare-workers/` (클라우드) |
| :--- | :--- | :--- |
| **호스팅** | FastAPI + WebSocket (`http://localhost:8000`) | Cloudflare Workers (`*.workers.dev`, HTTPS) |
| **대화 모델 (LLM)** | Ollama `batiai/muse-glimmer-1.5:iq3` (빈 thought 프리필) | `@cf/google/gemma-4-26b-a4b-it` (`enable_thinking: false`) |
| **음성 인식 (STT)** | `faster-whisper` (`small`, CPU `int8`, 12 threads) | `@cf/openai/whisper-large-v3-turbo` |
| **음성 출력 (TTS)** | `edge-tts` (`ko-KR-SunHiNeural` / `ko-KR-InJoonNeural`) | Web Speech API (브라우저 내장 한국어 음성) |
| **외부/모바일 접속** | `cloudflared` 터널 (`start.ps1`) | 도메인 없이 기본 HTTPS 즉시 제공 |
| **PC 전원 의존** | 로컬 PC 실행 필요 | 24시간 무중단 접속 가능 |

---

## 📊 로컬 하드웨어 최적화 및 벤치마크

| CPU | RAM | GPU |
| :---: | :---: | :---: |
| Intel Xeon w5-2455X (12코어 / 24스레드) | 128 GB | NVIDIA RTX A4000 (16 GB VRAM) |

> [!NOTE]
> **`Muse Glimmer 1.5 30B (IQ3)` 100% GPU 적재 및 첫 토큰 지연 최적화**  
> `Muse Glimmer 1.5`는 Meta의 30B 밀집형(Dense) 멀티모달 모델입니다. `batiai/muse-glimmer-1.5:iq3` 양자화(13.19 GB)를 적용해 **RTX A4000 16GB VRAM 안에 100% GPU 단독 적재**했습니다.  
> 기본 `/api/chat` 경로에서는 Ollama의 `glimmer` 렌더러가 매 턴 510~996개의 숨은 추론 토큰(21~37초 지연)을 생성하므로, `/api/generate` (`raw: true`)에서 각 어시스턴트 턴 앞에 빈 thought 블록을 프리필해 **첫 토큰 지연을 `0.14초`로 단축**했습니다.

### VRAM 및 메모리 점유 비교

| 구분 | 메모리/용량 | 비고 |
| :--- | :---: | :--- |
| `Muse Glimmer 1.5 30B` 원본 (`BF16`) | ~65 GB | 16GB VRAM 단독 구동 불가 |
| **`Muse Glimmer 1.5 30B (IQ3)` (현재 로컬)** | **13.19 GB** (실측 **13,582 MiB / 16,376 MiB**) | **100% GPU 적재**, 여유 VRAM 약 2.7 GB |
| 이전 `Gemma 4 26B A4B` (`Q4_K_M`) | ~17 GB (실측 15,359 MiB / 16,376 MiB) | GPU 80% / CPU 20% 하이브리드 |
| Whisper STT VRAM 점유 | **0 MB** | `Whisper small (int8)`을 Xeon 12코어 CPU로 분리 |
| TTS VRAM 점유 | **0 MB** | `edge-tts` 사용 |

### 실측 응답 속도

| 구성 | LLM 생성 속도 | STT 지연 | LLM 첫 토큰 (STT 후) | 첫 음성 출력 (TTFA) | 전체 완료 |
| :--- | :---: | :---: | :---: | :---: | :---: |
| **로컬 현재: `Muse Glimmer 1.5 30B (IQ3)` + `Whisper small CPU`** | **25.9 tok/s** | **2.09초** | **0.14초** | **2.92초** | **5.25초** (3문장) |
| **로컬 이전: `Gemma 4 26B Q4` + `Whisper small CPU`** | 73.5 tok/s | 1.96초 | 0.29초 | 2.79초 | 4.05초 (3문장) |
| **로컬 초기: `EXAONE 3.5 7.8B INT8` + `Whisper turbo GPU`** | — | 0.65초 | 0.08초 | 1.41초 | 2.28초 (2문장) |
| **Cloudflare: `Gemma 4 26B A4B` + `Whisper turbo`** | ~0.67초 TTFT | 1.43~2.43초 | 0.67초 | — | 0.93초 (LLM 단독) |

---

## 📁 디렉터리 구조

```text
korean-voice-ai/
├── docs/
│   └── images/
│       ├── hero.png            # 라이브 데모 메인 히어로 스크린샷
│       └── voice-studio.png    # 실시간 음성 AI 스튜디오 UI 스크린샷
├── local-workstation/          # 로컬 GPU/CPU 워크스테이션 서버 (FastAPI + WebSocket)
│   ├── docs/
│   │   └── NETWORK_ADMIN_REQUEST.md
│   ├── make_cert.py            # 내부망 HTTPS 자체 서명 인증서 생성 스크립트
│   ├── server.py               # CUDA 12 DLL 자동 등록, truststore, Whisper + Ollama + edge-tts
│   ├── requirements.txt        # Python 3.12 패키지 목록
│   ├── start.ps1               # Ollama · FastAPI · Cloudflare Tunnel 원클릭 실행
│   └── static/
│       ├── index.html
│       ├── styles.css
│       └── app.js
├── cloudflare-workers/         # Cloudflare Workers + Workers AI 배포 프로젝트
│   ├── cloudflare.config.ts    # cf CLI 설정 (AI 바인딩, 로그·트레이스 활성화)
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── src/
│       ├── index.ts            # /api/stt, /api/chat (SSE), /api/health, 정적 UI 라우팅
│       └── ui.ts               # 반응형 음성 대화 웹 UI
├── .gitignore
└── README.md
```

---

## ⚡ 빠른 시작

### 1. 로컬 워크스테이션 실행 (`local-workstation/`)

**사전 요구사항**: Python 3.12, Ollama, (외부 링크 필요 시) `cloudflared`

```powershell
# 1) Ollama 모델 다운로드
ollama pull batiai/muse-glimmer-1.5:iq3

# 2) Python 3.12 가상환경 생성 및 의존성 설치
cd local-workstation
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt

# 3) 서버 실행
.\.venv\Scripts\python -m uvicorn server:app --host 0.0.0.0 --port 8000
```

브라우저에서 `http://localhost:8000`으로 접속하세요.  
*(사내/학교 TLS 검사 프록시 환경에서도 동작하도록 `edge-tts` 외부 연결에만 OS 인증서 저장소(`truststore`)를 사용합니다.)*

<details>
<summary><strong>같은 네트워크의 다른 기기(노트북·휴대폰)에서 접속하기 (HTTPS)</strong></summary>

<br />

브라우저는 HTTPS(또는 `localhost`)에서만 마이크를 허용하므로, 내부망용 자체 서명 인증서로 HTTPS 서버를 함께 띄웁니다.

```powershell
cd local-workstation
.\.venv\Scripts\python make_cert.py          # certs\cert.pem, certs\key.pem 생성 (localhost + 이 PC의 내부망 IP)
.\.venv\Scripts\python -m uvicorn server:app --host 0.0.0.0 --port 8443 --ssl-keyfile certs\key.pem --ssl-certfile certs\cert.pem
```

다른 기기에서 `https://<이 PC의 내부망 IP>:8443` 으로 접속합니다. 처음 접속하면 "안전하지 않음" 경고가 뜨는데, 직접 만든 인증서라서 그렇습니다. **고급 → 계속 진행**을 누르면 마이크를 쓸 수 있습니다. (`start.ps1`을 쓰면 인증서 생성과 8443 서버 실행까지 자동으로 합니다.)

</details>

<details>
<summary><strong>다른 네트워크(학교 밖, 집, LTE)에서 접속하기 (Cloudflare Tunnel)</strong></summary>

<br />

`start.ps1`을 실행하면 Cloudflare Tunnel로 `https://xxxx.trycloudflare.com` 외부 주소를 만들고, 접속 정보를 화면에 출력합니다.

- **비밀번호 보호**: 이 PC의 GPU를 아무나 쓰지 못하도록, 외부·다른 기기에서 접속하면 로그인 화면이 먼저 나옵니다. 비밀번호는 처음 실행할 때 자동 생성되어 `local-workstation\.access_password`에 저장됩니다. 직접 정하려면 실행 전에 `$env:VOICE_CHAT_PASSWORD = "원하는비밀번호"`를 설정하세요.
- **외부 주소는 실행할 때마다 바뀝니다** (Cloudflare 임시 터널).
- **터널이 차단된 네트워크**: 학교·회사 방화벽이 Cloudflare Tunnel을 막으면 "연결 실패"로 표시됩니다. 이 경우 정책을 우회하지 말고 [docs/NETWORK_ADMIN_REQUEST.md](local-workstation/docs/NETWORK_ADMIN_REQUEST.md)를 관리자에게 전달해 허용을 받거나, 집처럼 차단되지 않은 네트워크에서 실행하세요.

</details>

### 2. Cloudflare Workers 배포 (`cloudflare-workers/`)

**사전 요구사항**: Node.js 22.18+ (`cf` CLI)

```powershell
npm install --global cf
cd cloudflare-workers
npm install
cf auth login
cf deploy
```

> 참고: `workers.dev` 도메인을 사용하므로 별도 개인 도메인 없이 무료 HTTPS 웹 링크가 발급됩니다.
