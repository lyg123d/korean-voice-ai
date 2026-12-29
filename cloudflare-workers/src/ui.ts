export const INDEX_HTML = "<!DOCTYPE html>\n<html lang=\"ko\">\n<head>\n  <meta charset=\"UTF-8\" />\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\" />\n  <title>K-Voice AI · Cloudflare Workers AI 실시간 음성 대화</title>\n  <link rel=\"stylesheet\" href=\"/styles.css\" />\n</head>\n<body class=\"theme-cloud\">\n  <!-- Sticky Navbar -->\n  <header class=\"navbar\">\n    <div class=\"container nav-inner\">\n      <a href=\"#top\" class=\"brand\">\n        <span class=\"brand-logo\" aria-hidden=\"true\">\n          <svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2.2\" stroke-linecap=\"round\">\n            <line x1=\"6\" y1=\"9\" x2=\"6\" y2=\"15\" />\n            <line x1=\"10\" y1=\"5\" x2=\"10\" y2=\"19\" />\n            <line x1=\"14\" y1=\"8\" x2=\"14\" y2=\"16\" />\n            <line x1=\"18\" y1=\"10\" x2=\"18\" y2=\"14\" />\n          </svg>\n        </span>\n        <span class=\"brand-name\">K-Voice AI</span>\n        <span class=\"conn-pill\">\n          <span class=\"conn-dot online\" id=\"connDot\" title=\"연결 상태\"></span>\n          <span>Workers AI</span>\n        </span>\n      </a>\n\n      <nav class=\"nav-links\" aria-label=\"주요 메뉴\">\n        <a href=\"#studio\">실시간 체험</a>\n        <a href=\"#features\">주요 기능</a>\n        <a href=\"#architecture\">아키텍처</a>\n        <a href=\"#specs\">성능 벤치마크</a>\n      </nav>\n\n      <div class=\"nav-actions\">\n        <a href=\"https://github.com/lyg123d/korean-voice-ai\" target=\"_blank\" rel=\"noopener\" class=\"nav-ghost\">GitHub</a>\n        <a href=\"#studio\" class=\"nav-cta\">바로 체험하기</a>\n      </div>\n    </div>\n  </header>\n\n  <main id=\"top\">\n    <!-- Hero Section -->\n    <section class=\"hero\">\n      <div class=\"hero-glow\" aria-hidden=\"true\"></div>\n      <div class=\"container hero-inner\">\n        <div class=\"eyebrow\">\n          <span class=\"eyebrow-dot\"></span>\n          CLOUDFLARE WORKERS AI · GEMMA 4 26B A4B\n        </div>\n        <h1 class=\"hero-title\">\n          어디서나 바로 이어지는<br />\n          <span class=\"gradient-text\">실시간 한국어 음성 AI</span>\n        </h1>\n        <p class=\"hero-sub\">\n          별도 도메인이나 서버 설치 없이 Cloudflare 글로벌 엣지 네트워크에서 동작하는\n          <strong>Gemma 4 26B A4B</strong>와 <strong>Whisper large-v3-turbo</strong> 기반 한국어 음성 비서입니다.\n        </p>\n\n        <div class=\"hero-actions\">\n          <button type=\"button\" id=\"heroStartBtn\" class=\"btn-primary\">\n            <svg viewBox=\"0 0 24 24\" width=\"18\" height=\"18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n              <rect x=\"9\" y=\"2\" width=\"6\" height=\"12\" rx=\"3\" />\n              <path d=\"M5 10a7 7 0 0 0 14 0\" />\n              <line x1=\"12\" y1=\"17\" x2=\"12\" y2=\"21\" />\n            </svg>\n            <span>음성 대화 시작하기</span>\n          </button>\n          <a href=\"#architecture\" class=\"btn-secondary\">기술 아키텍처 보기 →</a>\n        </div>\n\n        <div class=\"kpi-grid\">\n          <div class=\"kpi-card\">\n            <div class=\"kpi-value\">0.67초</div>\n            <div class=\"kpi-label\">LLM 첫 토큰 지연</div>\n            <div class=\"kpi-note\">Gemma 4 26B A4B (SSE)</div>\n          </div>\n          <div class=\"kpi-card\">\n            <div class=\"kpi-value\">2 ms</div>\n            <div class=\"kpi-label\">Worker 기동 시간</div>\n            <div class=\"kpi-note\">글로벌 엣지 서버리스</div>\n          </div>\n          <div class=\"kpi-card\">\n            <div class=\"kpi-value\">24/7 HTTPS</div>\n            <div class=\"kpi-label\">어디서나 즉시 접속</div>\n            <div class=\"kpi-note\">PC·모바일 마이크 지원</div>\n          </div>\n        </div>\n      </div>\n    </section>\n\n    <!-- Live Voice Studio -->\n    <section id=\"studio\" class=\"section\">\n      <div class=\"container\">\n        <div class=\"section-head\">\n          <span class=\"section-tag\">LIVE VOICE STUDIO</span>\n          <h2>실시간 음성 AI 스튜디오</h2>\n          <p>버튼을 눌러 자동 대화를 시작하거나, 아래 예시 질문으로 바로 대화해 보세요.</p>\n        </div>\n\n        <div class=\"studio-grid\">\n          <!-- Left: Voice Orb & Controls -->\n          <div class=\"studio-card voice-pane\">\n            <div class=\"pane-top\">\n              <span class=\"engine-badge\">Workers AI · Gemma 4 26B · Whisper Turbo</span>\n              <select id=\"voiceSelect\" class=\"voice-select\" aria-label=\"음성 선택\">\n                <option value=\"\">기본 한국어 음성</option>\n              </select>\n            </div>\n\n            <div class=\"orb-stage\" aria-live=\"polite\">\n              <div class=\"orb-wrap\" id=\"orbWrap\" data-state=\"idle\">\n                <div class=\"volume-ring\" id=\"volumeRing\"></div>\n                <div class=\"orb-ring orb-ring-2\"></div>\n                <div class=\"orb-ring orb-ring-1\"></div>\n                <button class=\"orb\" id=\"orbBtn\" title=\"마이크 시작/중지\">\n                  <span class=\"orb-icon\" id=\"orbIcon\">\n                    <svg viewBox=\"0 0 24 24\" width=\"38\" height=\"38\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n                      <rect x=\"9\" y=\"2\" width=\"6\" height=\"12\" rx=\"3\" />\n                      <path d=\"M5 10a7 7 0 0 0 14 0\" />\n                      <line x1=\"12\" y1=\"17\" x2=\"12\" y2=\"21\" />\n                      <line x1=\"8\" y1=\"21\" x2=\"16\" y2=\"21\" />\n                    </svg>\n                  </span>\n                </button>\n              </div>\n              <div class=\"state-label\" id=\"stateLabel\">대기 중</div>\n              <div class=\"state-hint\" id=\"stateHint\">마이크 버튼을 눌러 대화를 시작하세요</div>\n            </div>\n\n            <div class=\"voice-controls\">\n              <div class=\"mode-toggle\" role=\"group\" aria-label=\"대화 모드\">\n                <button class=\"mode-btn active\" id=\"modeAuto\" data-mode=\"auto\">자동 대화 (VAD)</button>\n                <button class=\"mode-btn\" id=\"modeManual\" data-mode=\"manual\">수동 버튼</button>\n              </div>\n\n              <div class=\"btn-pair\">\n                <button id=\"micBtn\" class=\"mic-btn\" title=\"마이크 시작/중지\">\n                  <svg viewBox=\"0 0 24 24\" width=\"20\" height=\"20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\">\n                    <rect x=\"9\" y=\"2\" width=\"6\" height=\"12\" rx=\"3\" />\n                    <path d=\"M5 10a7 7 0 0 0 14 0\" />\n                    <line x1=\"12\" y1=\"17\" x2=\"12\" y2=\"21\" />\n                  </svg>\n                  <span id=\"micBtnLabel\">대화 시작</span>\n                </button>\n                <button id=\"interruptBtn\" class=\"interrupt-btn\" disabled>말 끊기</button>\n              </div>\n            </div>\n\n            <div class=\"prompt-chips\" aria-label=\"추천 질문\">\n              <span class=\"chips-label\">빠른 질문</span>\n              <div class=\"chips-list\">\n                <button type=\"button\" class=\"prompt-chip\" data-prompt=\"오늘 점심 메뉴 추천해 줘\">오늘 점심 메뉴 추천해 줘</button>\n                <button type=\"button\" class=\"prompt-chip\" data-prompt=\"파이썬 비동기를 쉽게 설명해 줘\">파이썬 비동기를 쉽게 설명해 줘</button>\n                <button type=\"button\" class=\"prompt-chip\" data-prompt=\"면접 1분 자기소개 도와줘\">면접 1분 자기소개 도와줘</button>\n                <button type=\"button\" class=\"prompt-chip\" data-prompt=\"가볍게 일상 대화하자\">가볍게 일상 대화하자</button>\n              </div>\n            </div>\n          </div>\n\n          <!-- Right: Chat Console -->\n          <div class=\"studio-card chat-pane\">\n            <div class=\"pane-top chat-top\">\n              <div>\n                <div class=\"pane-title\">실시간 대화 로그</div>\n                <div class=\"pane-sub\">음성 인식 결과와 AI 스트리밍 답변이 표시됩니다</div>\n              </div>\n              <button id=\"clearBtn\" class=\"icon-btn\" title=\"대화 초기화\">초기화</button>\n            </div>\n\n            <div class=\"chat-panel\" id=\"chatLog\" aria-label=\"대화 내역\">\n              <div class=\"empty-msg\" id=\"emptyMsg\">\n                <strong>아직 시작된 대화가 없습니다.</strong><br />\n                왼쪽 마이크 버튼을 눌러 말씀하시거나, 추천 질문 또는 아래 입력창으로 질문을 보내보세요.\n              </div>\n            </div>\n\n            <form class=\"text-form\" id=\"textForm\">\n              <input\n                type=\"text\"\n                id=\"textInput\"\n                placeholder=\"텍스트로 질문 입력 후 Enter...\"\n                autocomplete=\"off\"\n              />\n              <button type=\"submit\" class=\"send-btn\" id=\"sendBtn\">전송</button>\n            </form>\n          </div>\n        </div>\n      </div>\n    </section>\n\n    <!-- Features Section -->\n    <section id=\"features\" class=\"section section-alt\">\n      <div class=\"container\">\n        <div class=\"section-head\">\n          <span class=\"section-tag\">CORE FEATURES</span>\n          <h2>자연스러운 한국어 음성 대화를 위한 설계</h2>\n          <p>PC가 꺼져 있어도 언제 어디서나 스마트폰·노트북으로 바로 접속해 대화할 수 있습니다.</p>\n        </div>\n\n        <div class=\"feature-grid\">\n          <article class=\"feature-card\">\n            <div class=\"feature-icon\">🎙️</div>\n            <h3>자동 발화 감지 (VAD)</h3>\n            <p>브라우저 Web Audio API로 말 시작과 끝을 자동 감지해, 버튼을 매번 누르지 않아도 자연스럽게 다음 턴으로 이어집니다.</p>\n          </article>\n          <article class=\"feature-card\">\n            <div class=\"feature-icon\">⚡</div>\n            <h3>문장 단위 스트리밍 TTS</h3>\n            <p>SSE 토큰 스트림을 문장 단위로 끊어 브라우저 한국어 음성 합성(Web Speech API)으로 즉시 읽기 시작합니다.</p>\n          </article>\n          <article class=\"feature-card\">\n            <div class=\"feature-icon\">🧠</div>\n            <h3>실시간 끼어들기 &amp; 멀티턴 기억</h3>\n            <p>AI가 말하는 도중에도 즉시 중단하고 새 질문을 던질 수 있으며, 최근 20개 대화 맥락을 유지합니다.</p>\n          </article>\n          <article class=\"feature-card\">\n            <div class=\"feature-icon\">☁️</div>\n            <h3>도메인 없는 글로벌 HTTPS 배포</h3>\n            <p>Cloudflare Workers(<code>*.workers.dev</code>)로 별도 도메인 구매나 서버 운영 없이 전 세계 어디서나 HTTPS로 접속합니다.</p>\n          </article>\n        </div>\n      </div>\n    </section>\n\n    <!-- Architecture Section -->\n    <section id=\"architecture\" class=\"section\">\n      <div class=\"container\">\n        <div class=\"section-head\">\n          <span class=\"section-tag\">ARCHITECTURE</span>\n          <h2>서버리스 4단계 음성 파이프라인</h2>\n          <p>클라이언트와 Cloudflare Workers AI를 REST + SSE 스트리밍으로 연결해 가볍고 빠르게 동작합니다.</p>\n        </div>\n\n        <div class=\"pipeline-grid\">\n          <div class=\"pipe-step\">\n            <div class=\"pipe-num\">01</div>\n            <h3>음성 감지 · 캡처</h3>\n            <p>MediaRecorder + Web Audio AnalyserNode가 마이크 음성을 감지하고 무음 구간에서 자동 업로드합니다.</p>\n          </div>\n          <div class=\"pipe-step\">\n            <div class=\"pipe-num\">02</div>\n            <h3>Whisper Turbo STT</h3>\n            <p><code>@cf/openai/whisper-large-v3-turbo</code>가 엣지 GPU에서 한국어 음성을 텍스트로 변환합니다.</p>\n          </div>\n          <div class=\"pipe-step\">\n            <div class=\"pipe-num\">03</div>\n            <h3>Gemma 4 26B 추론</h3>\n            <p><code>@cf/google/gemma-4-26b-a4b-it</code> MoE 모델이 추론 지연을 끈 상태로 0.67초 만에 SSE 스트리밍합니다.</p>\n          </div>\n          <div class=\"pipe-step\">\n            <div class=\"pipe-num\">04</div>\n            <h3>스트리밍 TTS 재생</h3>\n            <p>문장 단위로 완성된 응답을 브라우저 내장 한국어 음성 합성으로 지연 없이 읽어줍니다.</p>\n          </div>\n        </div>\n\n        <div class=\"stack-bar\">\n          <span class=\"stack-label\">주요 기술 스택</span>\n          <div class=\"stack-tags\">\n            <span>TypeScript</span>\n            <span>Cloudflare Workers</span>\n            <span>Workers AI</span>\n            <span>Gemma 4 26B A4B</span>\n            <span>Whisper large-v3-turbo</span>\n            <span>SSE Streaming</span>\n            <span>Web Audio API</span>\n            <span>Web Speech API</span>\n            <span>Python / FastAPI (로컬)</span>\n            <span>GitHub</span>\n          </div>\n        </div>\n      </div>\n    </section>\n\n    <!-- Benchmark & Specs Section -->\n    <section id=\"specs\" class=\"section section-alt\">\n      <div class=\"container\">\n        <div class=\"section-head\">\n          <span class=\"section-tag\">BENCHMARKS &amp; SPECS</span>\n          <h2>실측 성능 비교 (클라우드 vs 로컬 워크스테이션)</h2>\n          <p>Cloudflare Workers AI 글로벌 엣지 서버와 RTX A4000 (16GB VRAM) 로컬 워크스테이션의 실측 비교입니다.</p>\n        </div>\n\n        <div class=\"table-wrap\">\n          <table class=\"spec-table\">\n            <thead>\n              <tr>\n                <th>구성</th>\n                <th>대화 모델 (LLM)</th>\n                <th>음성 인식 (STT)</th>\n                <th>GPU VRAM 점유</th>\n                <th>첫 토큰 지연</th>\n                <th>첫 음성 출력</th>\n              </tr>\n            </thead>\n            <tbody>\n              <tr class=\"highlight-row\">\n                <td><strong>Cloudflare Workers AI (현재)</strong></td>\n                <td>Gemma 4 26B A4B (Edge)</td>\n                <td>Whisper large-v3-turbo</td>\n                <td>클라우드 GPU (0 MB)</td>\n                <td><strong>0.67초</strong></td>\n                <td>브라우저 TTS</td>\n              </tr>\n              <tr>\n                <td>로컬 현재 (온프레미스)</td>\n                <td>Muse Glimmer 1.5 30B (IQ3)</td>\n                <td>Whisper small (CPU int8)</td>\n                <td>13.3 GB / 16 GB (100% GPU)</td>\n                <td>0.14초</td>\n                <td>2.92초</td>\n              </tr>\n              <tr>\n                <td>로컬 이전 (하이브리드)</td>\n                <td>Gemma 4 26B A4B (Q4_K_M)</td>\n                <td>Whisper small (CPU int8)</td>\n                <td>15.0 GB / 16 GB (80% GPU)</td>\n                <td>0.29초</td>\n                <td>2.79초</td>\n              </tr>\n              <tr>\n                <td>로컬 초기 (고속형)</td>\n                <td>EXAONE 3.5 7.8B (INT8)</td>\n                <td>Whisper turbo (GPU FP16)</td>\n                <td>10.7 GB / 16 GB (100% GPU)</td>\n                <td>0.08초</td>\n                <td>1.41초</td>\n              </tr>\n            </tbody>\n          </table>\n        </div>\n      </div>\n    </section>\n  </main>\n\n  <footer class=\"footer\">\n    <div class=\"container footer-inner\">\n      <div>\n        <div class=\"footer-brand\">K-Voice AI · Cloudflare Workers AI Edition</div>\n        <div class=\"footer-copy\">현재 엔진: <code>@cf/google/gemma-4-26b-a4b-it</code> · <code>@cf/openai/whisper-large-v3-turbo</code> · Web Speech API</div>\n      </div>\n      <div class=\"footer-links\">\n        <a href=\"#top\">맨 위로</a>\n        <a href=\"#studio\">실시간 체험</a>\n        <a href=\"https://github.com/lyg123d/korean-voice-ai\" target=\"_blank\" rel=\"noopener\">GitHub 저장소</a>\n      </div>\n    </div>\n  </footer>\n\n  <script src=\"/app.js\"></script>\n</body>\n</html>\n";

export const STYLES_CSS = ":root {\n  --bg: #050811;\n  --surface: rgba(14, 21, 37, 0.78);\n  --surface-strong: rgba(17, 25, 44, 0.92);\n  --surface-alt: rgba(10, 15, 28, 0.6);\n  --border: rgba(148, 163, 184, 0.16);\n  --border-strong: rgba(148, 163, 184, 0.3);\n  --text: #f1f5f9;\n  --text-muted: #94a3b8;\n  --accent: #38bdf8;\n  --accent-2: #6366f1;\n  --accent-soft: rgba(56, 189, 248, 0.14);\n  --accent-border: rgba(56, 189, 248, 0.34);\n  --accent-text: #bae6fd;\n  --grad: linear-gradient(135deg, #38bdf8 0%, #818cf8 55%, #c084fc 100%);\n  --btn-grad: linear-gradient(135deg, #0ea5e9, #4f46e5);\n  --user-bubble: linear-gradient(135deg, #2563eb, #4f46e5);\n  --ai-bubble: rgba(30, 41, 59, 0.88);\n  --danger: #ef4444;\n  --radius: 20px;\n}\n\nbody.theme-cloud {\n  --accent: #f59e0b;\n  --accent-2: #ea580c;\n  --accent-soft: rgba(245, 158, 11, 0.14);\n  --accent-border: rgba(245, 158, 11, 0.34);\n  --accent-text: #fde68a;\n  --grad: linear-gradient(135deg, #fbbf24 0%, #f97316 55%, #fb7185 100%);\n  --btn-grad: linear-gradient(135deg, #f59e0b, #ea580c);\n}\n\n* {\n  box-sizing: border-box;\n  margin: 0;\n  padding: 0;\n}\n\nhtml {\n  scroll-behavior: smooth;\n}\n\nbody {\n  font-family: \"Pretendard\", \"Malgun Gothic\", -apple-system, BlinkMacSystemFont, \"Segoe UI\", sans-serif;\n  background:\n    radial-gradient(circle at 15% 0%, rgba(56, 189, 248, 0.14) 0%, transparent 42%),\n    radial-gradient(circle at 85% 15%, rgba(99, 102, 241, 0.15) 0%, transparent 42%),\n    radial-gradient(circle at 50% 100%, rgba(139, 92, 246, 0.1) 0%, transparent 45%),\n    var(--bg);\n  color: var(--text);\n  overflow-x: hidden;\n  overflow-y: auto;\n  line-height: 1.55;\n  -webkit-font-smoothing: antialiased;\n}\n\nbody.theme-cloud {\n  background:\n    radial-gradient(circle at 15% 0%, rgba(245, 158, 11, 0.14) 0%, transparent 42%),\n    radial-gradient(circle at 85% 15%, rgba(234, 88, 12, 0.14) 0%, transparent 42%),\n    radial-gradient(circle at 50% 100%, rgba(251, 113, 133, 0.08) 0%, transparent 45%),\n    var(--bg);\n}\n\na {\n  color: inherit;\n  text-decoration: none;\n}\n\ncode {\n  font-family: \"JetBrains Mono\", Consolas, monospace;\n  font-size: 0.85em;\n  background: rgba(148, 163, 184, 0.14);\n  padding: 2px 6px;\n  border-radius: 6px;\n  color: var(--accent-text);\n}\n\n.container {\n  max-width: 1160px;\n  margin: 0 auto;\n  padding: 0 24px;\n}\n\n/* Navbar */\n.navbar {\n  position: sticky;\n  top: 0;\n  z-index: 50;\n  background: rgba(5, 8, 17, 0.78);\n  backdrop-filter: blur(18px);\n  border-bottom: 1px solid var(--border);\n}\n\n.nav-inner {\n  height: 68px;\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 16px;\n}\n\n.brand {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n  font-weight: 800;\n  white-space: nowrap;\n}\n\n.brand-logo {\n  width: 34px;\n  height: 34px;\n  border-radius: 10px;\n  background: var(--btn-grad);\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  color: #fff;\n  box-shadow: 0 6px 20px rgba(56, 189, 248, 0.28);\n}\n\nbody.theme-cloud .brand-logo {\n  box-shadow: 0 6px 20px rgba(245, 158, 11, 0.28);\n}\n\n.brand-name {\n  font-size: 1.08rem;\n  letter-spacing: -0.02em;\n}\n\n.conn-pill {\n  display: inline-flex;\n  align-items: center;\n  gap: 6px;\n  font-size: 0.72rem;\n  font-weight: 600;\n  color: var(--text-muted);\n  background: rgba(15, 23, 42, 0.8);\n  border: 1px solid var(--border);\n  padding: 3px 9px;\n  border-radius: 999px;\n}\n\n.conn-dot {\n  width: 8px;\n  height: 8px;\n  border-radius: 50%;\n  background: #64748b;\n  transition: background 0.25s, box-shadow 0.25s;\n}\n\n.conn-dot.online {\n  background: #22c55e;\n  box-shadow: 0 0 8px rgba(34, 197, 94, 0.8);\n}\n\n.conn-dot.offline {\n  background: var(--danger);\n  box-shadow: 0 0 8px rgba(239, 68, 68, 0.8);\n}\n\n.nav-links {\n  display: flex;\n  align-items: center;\n  gap: 24px;\n  font-size: 0.9rem;\n  color: var(--text-muted);\n}\n\n.nav-links a:hover {\n  color: var(--text);\n}\n\n.nav-actions {\n  display: flex;\n  align-items: center;\n  gap: 10px;\n}\n\n.nav-ghost {\n  font-size: 0.86rem;\n  font-weight: 600;\n  color: var(--text-muted);\n  padding: 8px 12px;\n  border-radius: 10px;\n  border: 1px solid transparent;\n  transition: color 0.2s, border-color 0.2s;\n}\n\n.nav-ghost:hover {\n  color: var(--text);\n  border-color: var(--border);\n}\n\n.nav-cta {\n  font-size: 0.86rem;\n  font-weight: 700;\n  color: #fff;\n  background: var(--btn-grad);\n  padding: 9px 16px;\n  border-radius: 10px;\n  transition: transform 0.15s, opacity 0.2s;\n  white-space: nowrap;\n}\n\n.nav-cta:hover {\n  transform: translateY(-1px);\n  opacity: 0.95;\n}\n\n/* Hero */\n.hero {\n  position: relative;\n  padding: 84px 0 64px;\n  overflow: hidden;\n}\n\n.hero-glow {\n  position: absolute;\n  top: -120px;\n  left: 50%;\n  transform: translateX(-50%);\n  width: 780px;\n  height: 420px;\n  background: radial-gradient(ellipse at center, rgba(56, 189, 248, 0.22) 0%, transparent 70%);\n  pointer-events: none;\n  filter: blur(20px);\n}\n\nbody.theme-cloud .hero-glow {\n  background: radial-gradient(ellipse at center, rgba(245, 158, 11, 0.22) 0%, transparent 70%);\n}\n\n.hero-inner {\n  position: relative;\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  text-align: center;\n}\n\n.eyebrow {\n  display: inline-flex;\n  align-items: center;\n  gap: 8px;\n  font-size: 0.76rem;\n  font-weight: 700;\n  letter-spacing: 0.08em;\n  color: var(--accent-text);\n  background: var(--accent-soft);\n  border: 1px solid var(--accent-border);\n  padding: 6px 14px;\n  border-radius: 999px;\n  margin-bottom: 24px;\n}\n\n.eyebrow-dot {\n  width: 7px;\n  height: 7px;\n  border-radius: 50%;\n  background: var(--accent);\n}\n\n.hero-title {\n  font-size: clamp(2.1rem, 5vw, 3.6rem);\n  font-weight: 800;\n  line-height: 1.18;\n  letter-spacing: -0.03em;\n  max-width: 820px;\n  margin-bottom: 20px;\n}\n\n.gradient-text {\n  background: var(--grad);\n  -webkit-background-clip: text;\n  background-clip: text;\n  color: transparent;\n}\n\n.hero-sub {\n  font-size: clamp(1rem, 1.8vw, 1.14rem);\n  color: var(--text-muted);\n  max-width: 680px;\n  line-height: 1.7;\n  margin-bottom: 34px;\n}\n\n.hero-sub strong {\n  color: var(--text);\n  font-weight: 600;\n}\n\n.hero-actions {\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  gap: 12px;\n  flex-wrap: wrap;\n  margin-bottom: 52px;\n}\n\n.btn-primary {\n  display: inline-flex;\n  align-items: center;\n  gap: 9px;\n  height: 52px;\n  padding: 0 26px;\n  border-radius: 14px;\n  border: none;\n  background: var(--btn-grad);\n  color: #fff;\n  font-size: 1rem;\n  font-weight: 700;\n  cursor: pointer;\n  box-shadow: 0 10px 30px rgba(56, 189, 248, 0.28);\n  transition: transform 0.15s, box-shadow 0.2s;\n}\n\nbody.theme-cloud .btn-primary {\n  box-shadow: 0 10px 30px rgba(245, 158, 11, 0.28);\n}\n\n.btn-primary:hover {\n  transform: translateY(-2px);\n}\n\n.btn-secondary {\n  display: inline-flex;\n  align-items: center;\n  height: 52px;\n  padding: 0 22px;\n  border-radius: 14px;\n  border: 1px solid var(--border-strong);\n  background: rgba(15, 23, 42, 0.65);\n  color: var(--text);\n  font-size: 0.96rem;\n  font-weight: 600;\n  transition: background 0.2s, border-color 0.2s;\n}\n\n.btn-secondary:hover {\n  background: rgba(30, 41, 59, 0.85);\n}\n\n.kpi-grid {\n  width: 100%;\n  max-width: 820px;\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 16px;\n}\n\n.kpi-card {\n  background: var(--surface);\n  border: 1px solid var(--border);\n  border-radius: 16px;\n  padding: 20px 18px;\n  backdrop-filter: blur(12px);\n}\n\n.kpi-value {\n  font-size: 1.7rem;\n  font-weight: 800;\n  letter-spacing: -0.02em;\n  background: var(--grad);\n  -webkit-background-clip: text;\n  background-clip: text;\n  color: transparent;\n}\n\n.kpi-label {\n  font-size: 0.9rem;\n  font-weight: 600;\n  margin-top: 4px;\n}\n\n.kpi-note {\n  font-size: 0.78rem;\n  color: var(--text-muted);\n  margin-top: 2px;\n}\n\n/* Sections */\n.section {\n  padding: 76px 0;\n  scroll-margin-top: 68px;\n}\n\n.section-alt {\n  background: var(--surface-alt);\n  border-top: 1px solid var(--border);\n  border-bottom: 1px solid var(--border);\n}\n\n.section-head {\n  text-align: center;\n  max-width: 680px;\n  margin: 0 auto 44px;\n}\n\n.section-tag {\n  display: inline-block;\n  font-size: 0.72rem;\n  font-weight: 700;\n  letter-spacing: 0.1em;\n  color: var(--accent-text);\n  margin-bottom: 10px;\n}\n\n.section-head h2 {\n  font-size: clamp(1.6rem, 3.2vw, 2.2rem);\n  font-weight: 800;\n  letter-spacing: -0.025em;\n  margin-bottom: 10px;\n}\n\n.section-head p {\n  color: var(--text-muted);\n  font-size: 0.98rem;\n}\n\n/* Live Voice Studio */\n.studio-grid {\n  display: grid;\n  grid-template-columns: 420px 1fr;\n  gap: 20px;\n  align-items: stretch;\n}\n\n.studio-card {\n  background: var(--surface);\n  border: 1px solid var(--border);\n  border-radius: var(--radius);\n  padding: 20px;\n  backdrop-filter: blur(18px);\n  display: flex;\n  flex-direction: column;\n  gap: 16px;\n  box-shadow: 0 20px 50px rgba(0, 0, 0, 0.28);\n}\n\n.pane-top {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 10px;\n  flex-wrap: wrap;\n}\n\n.engine-badge {\n  font-size: 0.72rem;\n  font-weight: 600;\n  color: var(--accent-text);\n  background: var(--accent-soft);\n  border: 1px solid var(--accent-border);\n  padding: 4px 10px;\n  border-radius: 999px;\n}\n\n.voice-select,\n.icon-btn {\n  height: 34px;\n  border-radius: 10px;\n  border: 1px solid var(--border);\n  background: rgba(15, 23, 42, 0.85);\n  color: var(--text);\n  font-size: 0.8rem;\n  padding: 0 10px;\n  cursor: pointer;\n  max-width: 170px;\n  transition: border-color 0.2s, background 0.2s;\n}\n\n.voice-select:hover,\n.icon-btn:hover {\n  border-color: var(--border-strong);\n  background: rgba(30, 41, 59, 0.95);\n}\n\n.orb-stage {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n  justify-content: center;\n  padding: 18px 8px 10px;\n}\n\n.orb-wrap {\n  position: relative;\n  width: 164px;\n  height: 164px;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n}\n\n.volume-ring {\n  position: absolute;\n  inset: 12px;\n  border-radius: 50%;\n  border: 2px solid rgba(16, 185, 129, 0);\n  transform: scale(1);\n  transition: transform 0.07s linear, border-color 0.15s ease;\n  pointer-events: none;\n}\n\n.orb-ring {\n  position: absolute;\n  border-radius: 50%;\n  border: 1px solid rgba(56, 189, 248, 0.22);\n  pointer-events: none;\n}\n\nbody.theme-cloud .orb-ring {\n  border-color: rgba(245, 158, 11, 0.22);\n}\n\n.orb-ring-1 { inset: 16px; }\n.orb-ring-2 { inset: 0; border-color: rgba(129, 140, 248, 0.16); }\n\n.orb {\n  position: relative;\n  z-index: 2;\n  width: 108px;\n  height: 108px;\n  border-radius: 50%;\n  border: none;\n  cursor: pointer;\n  color: #fff;\n  display: flex;\n  align-items: center;\n  justify-content: center;\n  background: radial-gradient(circle at 30% 30%, #38bdf8, #4f46e5 70%, #1e1b4b);\n  box-shadow: 0 0 42px rgba(56, 189, 248, 0.35), inset 0 0 18px rgba(255, 255, 255, 0.22);\n  transition: transform 0.2s ease, background 0.3s ease, box-shadow 0.3s ease;\n}\n\nbody.theme-cloud .orb {\n  background: radial-gradient(circle at 30% 30%, #f59e0b, #ea580c 70%, #431407);\n  box-shadow: 0 0 42px rgba(245, 158, 11, 0.35), inset 0 0 18px rgba(255, 255, 255, 0.22);\n}\n\n.orb:hover { transform: scale(1.04); }\n.orb:active { transform: scale(0.96); }\n\n.orb-wrap[data-state=\"idle\"] .orb { animation: breathe 4s ease-in-out infinite; }\n.orb-wrap[data-state=\"listening\"] .orb {\n  background: radial-gradient(circle at 30% 30%, #34d399, #059669 72%, #064e3b);\n  box-shadow: 0 0 46px rgba(16, 185, 129, 0.55), inset 0 0 20px rgba(255, 255, 255, 0.25);\n}\n.orb-wrap[data-state=\"listening\"] .volume-ring { border-color: rgba(52, 211, 153, 0.58); }\n.orb-wrap[data-state=\"listening\"] .orb-ring-1 {\n  border-color: rgba(16, 185, 129, 0.42);\n  animation: ripple 1.8s ease-out infinite;\n}\n.orb-wrap[data-state=\"transcribing\"] .orb {\n  background: radial-gradient(circle at 30% 30%, #22d3ee, #0284c7 72%, #0c4a6e);\n  box-shadow: 0 0 46px rgba(6, 182, 212, 0.5);\n  animation: pulse 1.1s ease-in-out infinite;\n}\n.orb-wrap[data-state=\"thinking\"] .orb {\n  background: radial-gradient(circle at 30% 30%, #fbbf24, #d97706 72%, #78350f);\n  box-shadow: 0 0 46px rgba(245, 158, 11, 0.5);\n  animation: spinPulse 1.6s ease-in-out infinite;\n}\n.orb-wrap[data-state=\"thinking\"] .orb-ring-1 {\n  border: 2px dashed rgba(251, 191, 36, 0.68);\n  animation: spin 3s linear infinite;\n}\n.orb-wrap[data-state=\"speaking\"] .orb {\n  background: radial-gradient(circle at 30% 30%, #c084fc, #7c3aed 72%, #3b0764);\n  box-shadow: 0 0 54px rgba(139, 92, 246, 0.68), inset 0 0 22px rgba(255, 255, 255, 0.3);\n  animation: speakPulse 0.85s ease-in-out infinite alternate;\n}\n.orb-wrap[data-state=\"speaking\"] .orb-ring-1 {\n  border-color: rgba(167, 139, 250, 0.55);\n  animation: ripple 1.4s ease-out infinite;\n}\n.orb-wrap[data-state=\"speaking\"] .orb-ring-2 {\n  border-color: rgba(167, 139, 250, 0.32);\n  animation: ripple 1.4s ease-out 0.45s infinite;\n}\n\n.state-label { margin-top: 10px; font-size: 1.05rem; font-weight: 700; }\n.state-hint { margin-top: 3px; font-size: 0.82rem; color: var(--text-muted); text-align: center; }\n\n.voice-controls {\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n}\n\n.mode-toggle {\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  background: rgba(10, 15, 28, 0.85);\n  border: 1px solid var(--border);\n  border-radius: 12px;\n  padding: 4px;\n  gap: 4px;\n}\n\n.mode-btn {\n  border: none;\n  background: transparent;\n  color: var(--text-muted);\n  font-size: 0.8rem;\n  font-weight: 600;\n  padding: 8px 10px;\n  border-radius: 9px;\n  cursor: pointer;\n  transition: background 0.2s, color 0.2s;\n}\n\n.mode-btn.active {\n  background: var(--accent-soft);\n  color: var(--accent-text);\n}\n\n.btn-pair {\n  display: grid;\n  grid-template-columns: 1fr auto;\n  gap: 10px;\n}\n\n.mic-btn {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  gap: 8px;\n  height: 48px;\n  padding: 0 18px;\n  border-radius: 13px;\n  border: none;\n  background: var(--btn-grad);\n  color: #fff;\n  font-size: 0.92rem;\n  font-weight: 700;\n  cursor: pointer;\n  white-space: nowrap;\n  box-shadow: 0 6px 20px rgba(14, 165, 233, 0.28);\n  transition: transform 0.15s, background 0.25s;\n}\n\nbody.theme-cloud .mic-btn {\n  box-shadow: 0 6px 20px rgba(245, 158, 11, 0.28);\n}\n\n.mic-btn.recording {\n  background: linear-gradient(135deg, #10b981, #059669);\n  box-shadow: 0 6px 20px rgba(16, 185, 129, 0.35);\n}\n\n.mic-btn.stop-mode {\n  background: linear-gradient(135deg, #ef4444, #dc2626);\n  box-shadow: 0 6px 20px rgba(239, 68, 68, 0.35);\n}\n\n.interrupt-btn {\n  height: 48px;\n  padding: 0 16px;\n  border-radius: 13px;\n  border: 1px solid rgba(239, 68, 68, 0.4);\n  background: rgba(239, 68, 68, 0.16);\n  color: #fecaca;\n  font-size: 0.86rem;\n  font-weight: 600;\n  cursor: pointer;\n  white-space: nowrap;\n}\n\n.interrupt-btn:hover:not(:disabled) { background: rgba(239, 68, 68, 0.3); }\n.interrupt-btn:disabled { opacity: 0.35; cursor: not-allowed; }\n\n.prompt-chips {\n  border-top: 1px solid var(--border);\n  padding-top: 14px;\n}\n\n.chips-label {\n  display: block;\n  font-size: 0.74rem;\n  font-weight: 700;\n  color: var(--text-muted);\n  margin-bottom: 8px;\n}\n\n.chips-list {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 7px;\n}\n\n.prompt-chip {\n  border: 1px solid var(--border);\n  background: rgba(15, 23, 42, 0.7);\n  color: var(--text);\n  font-size: 0.78rem;\n  padding: 6px 11px;\n  border-radius: 999px;\n  cursor: pointer;\n  transition: border-color 0.2s, background 0.2s, color 0.2s;\n}\n\n.prompt-chip:hover {\n  border-color: var(--accent-border);\n  background: var(--accent-soft);\n  color: var(--accent-text);\n}\n\n/* Chat Pane */\n.chat-pane {\n  min-width: 0;\n}\n\n.chat-top {\n  border-bottom: 1px solid var(--border);\n  padding-bottom: 12px;\n}\n\n.pane-title {\n  font-size: 1rem;\n  font-weight: 700;\n}\n\n.pane-sub {\n  font-size: 0.78rem;\n  color: var(--text-muted);\n}\n\n.chat-panel {\n  height: 380px;\n  overflow-y: auto;\n  padding: 14px;\n  background: rgba(7, 11, 20, 0.65);\n  border: 1px solid var(--border);\n  border-radius: 14px;\n  display: flex;\n  flex-direction: column;\n  gap: 10px;\n  scroll-behavior: smooth;\n}\n\n.empty-msg {\n  margin: auto;\n  text-align: center;\n  color: var(--text-muted);\n  font-size: 0.88rem;\n  line-height: 1.7;\n  max-width: 360px;\n}\n\n.empty-msg strong {\n  color: var(--text);\n  display: inline-block;\n  margin-bottom: 4px;\n}\n\n.msg {\n  max-width: 84%;\n  padding: 10px 14px;\n  border-radius: 16px;\n  font-size: 0.93rem;\n  line-height: 1.55;\n  word-break: break-word;\n  white-space: pre-wrap;\n}\n\n.msg-meta {\n  font-size: 0.7rem;\n  color: rgba(226, 232, 240, 0.65);\n  margin-bottom: 3px;\n  font-weight: 600;\n}\n\n.msg.user {\n  align-self: flex-end;\n  background: var(--user-bubble);\n  color: #fff;\n  border-bottom-right-radius: 4px;\n}\n\n.msg.assistant {\n  align-self: flex-start;\n  background: var(--ai-bubble);\n  border: 1px solid var(--border);\n  color: var(--text);\n  border-bottom-left-radius: 4px;\n}\n\n.msg.system {\n  align-self: center;\n  max-width: 92%;\n  font-size: 0.8rem;\n  color: #fca5a5;\n  background: rgba(239, 68, 68, 0.12);\n  border: 1px solid rgba(239, 68, 68, 0.28);\n  border-radius: 10px;\n  padding: 6px 12px;\n}\n\n.text-form {\n  display: flex;\n  gap: 8px;\n}\n\n.text-form input {\n  flex: 1;\n  min-width: 0;\n  height: 46px;\n  border-radius: 12px;\n  border: 1px solid var(--border);\n  background: rgba(10, 15, 28, 0.85);\n  color: var(--text);\n  font-size: 0.92rem;\n  padding: 0 14px;\n  outline: none;\n  transition: border-color 0.2s;\n}\n\n.text-form input:focus {\n  border-color: var(--accent);\n}\n\n.send-btn {\n  height: 46px;\n  padding: 0 20px;\n  border-radius: 12px;\n  border: 1px solid var(--accent-border);\n  background: var(--accent-soft);\n  color: var(--accent-text);\n  font-size: 0.9rem;\n  font-weight: 700;\n  cursor: pointer;\n  white-space: nowrap;\n  transition: opacity 0.2s;\n}\n\n.send-btn:hover { opacity: 0.9; }\n\n/* Feature Grid */\n.feature-grid {\n  display: grid;\n  grid-template-columns: repeat(4, 1fr);\n  gap: 16px;\n}\n\n.feature-card {\n  background: var(--surface);\n  border: 1px solid var(--border);\n  border-radius: 18px;\n  padding: 24px 20px;\n  transition: transform 0.2s, border-color 0.2s;\n}\n\n.feature-card:hover {\n  transform: translateY(-3px);\n  border-color: var(--accent-border);\n}\n\n.feature-icon {\n  font-size: 1.55rem;\n  margin-bottom: 14px;\n}\n\n.feature-card h3 {\n  font-size: 1.02rem;\n  font-weight: 700;\n  margin-bottom: 8px;\n}\n\n.feature-card p {\n  font-size: 0.87rem;\n  color: var(--text-muted);\n  line-height: 1.6;\n}\n\n/* Pipeline */\n.pipeline-grid {\n  display: grid;\n  grid-template-columns: repeat(4, 1fr);\n  gap: 16px;\n  margin-bottom: 24px;\n}\n\n.pipe-step {\n  position: relative;\n  background: var(--surface);\n  border: 1px solid var(--border);\n  border-radius: 18px;\n  padding: 22px 18px;\n}\n\n.pipe-num {\n  display: inline-flex;\n  align-items: center;\n  justify-content: center;\n  font-size: 0.78rem;\n  font-weight: 800;\n  color: var(--accent-text);\n  background: var(--accent-soft);\n  border: 1px solid var(--accent-border);\n  border-radius: 999px;\n  padding: 3px 10px;\n  margin-bottom: 12px;\n}\n\n.pipe-step h3 {\n  font-size: 1rem;\n  font-weight: 700;\n  margin-bottom: 8px;\n}\n\n.pipe-step p {\n  font-size: 0.86rem;\n  color: var(--text-muted);\n  line-height: 1.6;\n}\n\n.stack-bar {\n  background: var(--surface);\n  border: 1px solid var(--border);\n  border-radius: 16px;\n  padding: 18px 20px;\n  display: flex;\n  align-items: center;\n  gap: 16px;\n  flex-wrap: wrap;\n}\n\n.stack-label {\n  font-size: 0.8rem;\n  font-weight: 700;\n  color: var(--text-muted);\n  white-space: nowrap;\n}\n\n.stack-tags {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 8px;\n}\n\n.stack-tags span {\n  font-size: 0.8rem;\n  font-weight: 600;\n  color: var(--text);\n  background: rgba(15, 23, 42, 0.85);\n  border: 1px solid var(--border);\n  padding: 5px 11px;\n  border-radius: 999px;\n}\n\n/* Spec Table */\n.table-wrap {\n  overflow-x: auto;\n  background: var(--surface);\n  border: 1px solid var(--border);\n  border-radius: 18px;\n}\n\n.spec-table {\n  width: 100%;\n  border-collapse: collapse;\n  font-size: 0.9rem;\n  min-width: 720px;\n}\n\n.spec-table th,\n.spec-table td {\n  padding: 15px 18px;\n  text-align: left;\n  border-bottom: 1px solid var(--border);\n}\n\n.spec-table thead th {\n  font-size: 0.8rem;\n  font-weight: 700;\n  color: var(--text-muted);\n  background: rgba(15, 23, 42, 0.7);\n}\n\n.spec-table tbody tr:last-child td {\n  border-bottom: none;\n}\n\n.spec-table tbody tr.highlight-row {\n  background: var(--accent-soft);\n}\n\n.spec-table tbody tr.highlight-row td {\n  color: var(--text);\n}\n\n/* Footer */\n.footer {\n  padding: 36px 0 44px;\n  border-top: 1px solid var(--border);\n  background: rgba(5, 8, 17, 0.9);\n}\n\n.footer-inner {\n  display: flex;\n  align-items: center;\n  justify-content: space-between;\n  gap: 16px;\n  flex-wrap: wrap;\n}\n\n.footer-brand {\n  font-weight: 700;\n  font-size: 0.96rem;\n  margin-bottom: 4px;\n}\n\n.footer-copy {\n  font-size: 0.8rem;\n  color: var(--text-muted);\n}\n\n.footer-links {\n  display: flex;\n  align-items: center;\n  gap: 18px;\n  font-size: 0.86rem;\n  color: var(--text-muted);\n}\n\n.footer-links a:hover {\n  color: var(--text);\n}\n\n@keyframes breathe { 0%, 100% { transform: scale(1); } 50% { transform: scale(1.04); } }\n@keyframes pulse { 0%, 100% { transform: scale(0.98); } 50% { transform: scale(1.06); } }\n@keyframes spinPulse { 0%, 100% { transform: scale(0.96); } 50% { transform: scale(1.05); } }\n@keyframes speakPulse { 0% { transform: scale(1); } 100% { transform: scale(1.09); } }\n@keyframes ripple { 0% { transform: scale(0.85); opacity: 0.85; } 100% { transform: scale(1.32); opacity: 0; } }\n@keyframes spin { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }\n\n/* Responsive */\n@media (max-width: 980px) {\n  .studio-grid { grid-template-columns: 1fr; }\n  .feature-grid,\n  .pipeline-grid { grid-template-columns: repeat(2, 1fr); }\n  .nav-links { display: none; }\n}\n\n@media (max-width: 640px) {\n  .container { padding: 0 16px; }\n  .hero { padding: 56px 0 44px; }\n  .kpi-grid,\n  .feature-grid,\n  .pipeline-grid { grid-template-columns: 1fr; }\n  .nav-ghost { display: none; }\n  .chat-panel { height: 320px; }\n  .section { padding: 54px 0; }\n}\n";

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


  // Homepage CTA & quick prompt chips
  const heroStartBtn = document.getElementById("heroStartBtn");
  if (heroStartBtn) {
    heroStartBtn.addEventListener("click", () => {
      const studio = document.getElementById("studio");
      if (studio) studio.scrollIntoView({ behavior: "smooth" });
      if ("speechSynthesis" in window) {
        try { window.speechSynthesis.resume(); } catch (_) {}
      }
      if (mode === "auto" && !autoConversationActive) {
        autoConversationActive = true;
        startAutoListeningLoop();
      }
    });
  }

  document.querySelectorAll(".prompt-chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const prompt = chip.getAttribute("data-prompt");
      if (!prompt) return;
      if ("speechSynthesis" in window) {
        try { window.speechSynthesis.resume(); } catch (_) {}
      }
      stopSpeaking();
      stopVadMonitor();
      if (isCapturingUtterance) { discardNextStop = true; stopCurrentRecorder(); }
      appendMessage("user", prompt, "나");
      runChatTurn(prompt);
    });
  });

  preferredMime = detectAudioMime();
  setVisualState("idle");
})();
`;
