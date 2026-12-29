$ErrorActionPreference = "Stop"
$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $ProjectDir

# Locate Ollama
$OllamaExe = (Get-Command ollama -ErrorAction SilentlyContinue).Source
if (-not $OllamaExe) {
    $candidate = Join-Path $env:LOCALAPPDATA "Programs\Ollama\ollama.exe"
    if (Test-Path $candidate) { $OllamaExe = $candidate }
}

# Start Ollama if not running
$ollamaReady = $false
try {
    $resp = Invoke-RestMethod -Uri "http://127.0.0.1:11434/api/tags" -TimeoutSec 2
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

# Locate cloudflared
$CloudflaredExe = (Get-Command cloudflared -ErrorAction SilentlyContinue).Source
if (-not $CloudflaredExe) {
    $localCf = Join-Path $ProjectDir "cloudflared.exe"
    if (Test-Path $localCf) {
        $CloudflaredExe = $localCf
    } else {
        $progCf = "C:\Program Files (x86)\cloudflared\cloudflared.exe"
        if (Test-Path $progCf) { $CloudflaredExe = $progCf }
    }
}

# Start FastAPI server
$VenvPython = Join-Path $ProjectDir ".venv\Scripts\python.exe"
if (-not (Test-Path $VenvPython)) {
    Write-Error ".venv Python 환경을 찾을 수 없습니다: $VenvPython"
    exit 1
}

Write-Host "FastAPI 음성 대화 서버 시작 중 (http://127.0.0.1:8000)..."
$serverProc = Start-Process -FilePath $VenvPython -ArgumentList "-m uvicorn server:app --host 0.0.0.0 --port 8000" -WorkingDirectory $ProjectDir -PassThru

# 같은 네트워크의 다른 기기(노트북/휴대폰)용 HTTPS 서버 (브라우저 마이크는 HTTPS에서만 동작)
$CertFile = Join-Path $ProjectDir "certs\cert.pem"
$KeyFile = Join-Path $ProjectDir "certs\key.pem"
if (-not (Test-Path $CertFile)) {
    Write-Host "내부망 HTTPS 인증서 생성 중..."
    & $VenvPython (Join-Path $ProjectDir "make_cert.py")
}
Start-Process -FilePath $VenvPython -ArgumentList "-m uvicorn server:app --host 0.0.0.0 --port 8443 --ssl-keyfile certs\key.pem --ssl-certfile certs\cert.pem" -WorkingDirectory $ProjectDir | Out-Null
$LanIps = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" }).IPAddress
foreach ($ip in $LanIps) { Write-Host "다른 기기 접속 주소: https://${ip}:8443" }

# Wait for server health
for ($i = 0; $i -lt 30; $i++) {
    try {
        $health = Invoke-RestMethod -Uri "http://127.0.0.1:8000/api/health" -TimeoutSec 2
        if ($health.whisper -eq "loaded") { break }
    } catch { }
    Start-Sleep -Seconds 2
}

if ($CloudflaredExe) {
    Write-Host "Cloudflare Tunnel 시작 중..."
    & $CloudflaredExe tunnel --url http://127.0.0.1:8000
} else {
    Write-Warning "cloudflared를 찾을 수 없습니다. 로컬 주소(http://localhost:8000)로 접속하세요."
    Wait-Process -Id $serverProc.Id
}
