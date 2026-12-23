# Starts the backend for the browser tests (Phase 4).
# Run it from the backend folder:   .\start-test-backend.ps1
# It uses the TEST database and a fake AI service, never your real chats and never the real AI.
# Stop your normal backend first: both use port 8000.

$envFile = Join-Path $PSScriptRoot ".env"
if (-not (Test-Path $envFile)) {
    Write-Error "backend\.env was not found."
    exit 1
}

# Read TEST_DATABASE_URL from backend\.env
$testUrl = $null
foreach ($line in Get-Content $envFile) {
    if ($line -match '^\s*TEST_DATABASE_URL\s*=\s*(.+?)\s*$') { $testUrl = $Matches[1] }
}
if (-not $testUrl) {
    Write-Error "TEST_DATABASE_URL is missing in backend\.env"
    exit 1
}

# Safety: the database name (the part after the last slash) must end in _test
$dbName = ($testUrl -split '\?')[0].Split('/')[-1]
if ($dbName -notmatch '_test$') {
    Write-Error "TEST_DATABASE_URL must point to a database whose name ends in _test (found: $dbName)"
    exit 1
}

# These settings only exist inside this PowerShell window.
$env:DATABASE_URL = $testUrl
$env:OPENROUTER_API_KEY = "test-key"
$env:OPENROUTER_MODEL = "test/model"
$env:OPENROUTER_BASE_URL = "http://127.0.0.1:9999/api/v1"   # the fake AI server (port 9999)
$env:AI_TIMEOUT_SECONDS = "5"

Write-Host "Starting the TEST backend on http://localhost:8000 (database: $dbName, fake AI on port 9999)"
& (Join-Path $PSScriptRoot ".venv\Scripts\fastapi.exe") dev (Join-Path $PSScriptRoot "main.py")
