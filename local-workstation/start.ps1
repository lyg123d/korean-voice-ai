$ErrorActionPreference = "Stop"
$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ProjectDir

# ---------------------------------------------------------------------------
# 1) Ollama
# ---------------------------------------------------------------------------
$OllamaExe = (Get-Command ollama -ErrorAction SilentlyContinue).Source
if (-not $OllamaExe) {
    $candidate = Join-Path $env:LOCALAPPDATA "Programs\Ollama\ollama.exe"
    if (Test-Path $candidate) { $OllamaExe = $candidate }
}

$ollamaReady = $false
try {
    Invoke-RestMethod -Uri "http://127.0.0.1:11434/api/tags" -TimeoutSec 2 | Out-Null
    $ollamaReady = $true
} catch { }

if (-not $ollamaReady) {
    if (-not $OllamaExe) {
        Write-Error "Ollama가 설치되어 있지 않습니다."
        exit 1
    }
    Write-Host "Ollama 서버 시작 중..."
    Start-Process -FilePath $OllamaExe -ArgumentList "serve" -WindowStyle Minimized
    Start-Sleep -Seconds 3
}

# ---------------------------------------------------------------------------
# 2) 접속 비밀번호 (외부/다른 기기에서 이 PC의 GPU를 아무나 쓰지 못하게)
#    .access_password 파일에 저장해 두고 매번 같은 비밀번호를 사용합니다.
#    직접 정하려면 실행 전에 $env:VOICE_CHAT_PASSWORD 를 설정하세요.
# ---------------------------------------------------------------------------
$PasswordFile = Join-Path $ProjectDir ".access_password"
if (-not $env:VOICE_CHAT_PASSWORD) {
    if (Test-Path $PasswordFile) {
        $env:VOICE_CHAT_PASSWORD = (Get-Content $PasswordFile -Raw).Trim()
    } else {
        $chars = "abcdefghjkmnpqrstuvwxyz23456789".ToCharArray()
        $env:VOICE_CHAT_PASSWORD = -join (1..10 | ForEach-Object { $chars | Get-Random })
        Set-Content -Path $PasswordFile -Value $env:VOICE_CHAT_PASSWORD -NoNewline
    }
}

# ---------------------------------------------------------------------------
# 3) FastAPI 서버 (8000: 이 PC / 8443: 같은 네트워크의 다른 기기용 HTTPS)
# ---------------------------------------------------------------------------
$VenvPython = Join-Path $ProjectDir ".venv\Scripts\python.exe"
if (-not (Test-Path $VenvPython)) {
    Write-Error ".venv Python 환경을 찾을 수 없습니다: $VenvPython"
    exit 1
}

Write-Host "FastAPI 음성 대화 서버 시작 중 (http://127.0.0.1:8000)..."
$serverProc = Start-Process -FilePath $VenvPython -ArgumentList "-m uvicorn server:app --host 0.0.0.0 --port 8000" -WorkingDirectory $ProjectDir -PassThru

$CertFile = Join-Path $ProjectDir "certs\cert.pem"
if (-not (Test-Path $CertFile)) {
    Write-Host "내부망 HTTPS 인증서 생성 중..."
    & $VenvPython (Join-Path $ProjectDir "make_cert.py")
}
Start-Process -FilePath $VenvPython -ArgumentList "-m uvicorn server:app --host 0.0.0.0 --port 8443 --ssl-keyfile certs\key.pem --ssl-certfile certs\cert.pem" -WorkingDirectory $ProjectDir | Out-Null

for ($i = 0; $i -lt 30; $i++) {
    try {
        $health = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/health" -TimeoutSec 2
        if ($health.whisper -eq "loaded") { break }
    } catch { }
    Start-Sleep -Seconds 2
}

$LanIps = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" }).IPAddress

# ---------------------------------------------------------------------------
# 4) Cloudflare Tunnel (다른 네트워크/학교 밖에서 접속)
# ---------------------------------------------------------------------------
$CloudflaredExe = (Get-Command cloudflared -ErrorAction SilentlyContinue).Source
if (-not $CloudflaredExe) {
    foreach ($p in @((Join-Path $ProjectDir "cloudflared.exe"), "C:\Program Files (x86)\cloudflared\cloudflared.exe", "C:\Program Files\cloudflared\cloudflared.exe")) {
        if (Test-Path $p) { $CloudflaredExe = $p; break }
    }
}

$PublicUrl = $null
$tunnelProc = $null
if ($CloudflaredExe) {
    Write-Host "Cloudflare Tunnel 시작 중... (최대 40초)"
    $TunnelLog = Join-Path $env:TEMP "korean-voice-ai-tunnel.log"
    if (Test-Path $TunnelLog) { Remove-Item $TunnelLog -Force }
    $tunnelProc = Start-Process -FilePath $CloudflaredExe -ArgumentList "tunnel --no-autoupdate --url http://127.0.0.1:8000" -RedirectStandardError $TunnelLog -WindowStyle Hidden -PassThru
    for ($i = 0; $i -lt 40; $i++) {
        Start-Sleep -Seconds 1
        if ($tunnelProc.HasExited) { break }
        if (Test-Path $TunnelLog) {
            $m = Select-String -Path $TunnelLog -Pattern "https://[a-z0-9-]+\.trycloudflare\.com" | Select-Object -First 1
            if ($m) { $PublicUrl = $m.Matches[0].Value; break }
        }
    }
} else {
    Write-Warning "cloudflared가 설치되어 있지 않아 외부 접속 링크를 만들지 않았습니다. (winget install Cloudflare.cloudflared)"
}

# ---------------------------------------------------------------------------
# 5) 접속 정보 출력
# ---------------------------------------------------------------------------
Write-Host ""
Write-Host "==================== 접속 정보 ====================" -ForegroundColor Cyan
Write-Host "비밀번호        : $($env:VOICE_CHAT_PASSWORD)" -ForegroundColor Yellow
Write-Host "이 PC           : http://localhost:8000"
foreach ($ip in $LanIps) { Write-Host "같은 네트워크   : https://${ip}:8443  (인증서 경고 -> 고급 -> 계속)" }
if ($PublicUrl) {
    Write-Host "어디서나(외부)  : $PublicUrl" -ForegroundColor Green
    Write-Host "  * 이 주소는 실행할 때마다 바뀝니다."
} elseif ($CloudflaredExe) {
    Write-Host "어디서나(외부)  : 연결 실패" -ForegroundColor Red
    Write-Host "  * 이 네트워크가 Cloudflare Tunnel을 차단하고 있을 수 있습니다."
    Write-Host "  * 학교/회사 네트워크라면 docs\NETWORK_ADMIN_REQUEST.md 를 관리자에게 전달하거나,"
    Write-Host "    집처럼 차단되지 않은 네트워크에서 다시 실행하세요. 로그: $TunnelLog"
    if ($tunnelProc -and -not $tunnelProc.HasExited) { Stop-Process -Id $tunnelProc.Id -Force }
    $tunnelProc = $null
}
Write-Host "===================================================" -ForegroundColor Cyan
Write-Host "종료하려면 이 창을 닫거나 Ctrl+C 를 누르세요."

if ($tunnelProc) { Wait-Process -Id $tunnelProc.Id } else { Wait-Process -Id $serverProc.Id }
