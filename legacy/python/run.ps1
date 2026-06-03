# Sets up a local venv, installs deps, and runs the transcript fetcher.
# Usage:
#   .\run.ps1                 # all videos, German+English preferred
#   .\run.ps1 -Limit 3        # dry run on first 3
#   .\run.ps1 -Langs "en,de"  # prefer English first

param(
    [string]$Channel = "https://www.youtube.com/@JanPoertner/videos",
    [string]$Out = "transcripts",
    [string]$Langs = "de,en",
    [int]$Limit = 0,
    [double]$Sleep = 1.0,
    [string]$Browser = "auto"
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path ".venv")) {
    Write-Host "[*] Creating virtual environment..."
    python -m venv .venv
}

$py = ".\.venv\Scripts\python.exe"
& $py -m pip install --quiet --upgrade pip
& $py -m pip install --quiet "yt-dlp>=2024.1.0" "youtube-transcript-api>=0.6.2" "browser-cookie3>=0.19" "requests>=2.31"

$argList = @(
    "fetch_transcripts.py",
    "--channel", $Channel,
    "--out", $Out,
    "--langs", $Langs,
    "--sleep", $Sleep,
    "--browser", $Browser
)
if ($Limit -gt 0) { $argList += @("--limit", $Limit) }

& $py @argList
