# install.ps1 — one-time setup for the categorize-review plugin on Windows.
# Downloads portable Node.js into runtimes\node\ so Cowork can run the MCP server.

$ErrorActionPreference = "Stop"

$NodeVersion = "v22.11.0"
$NodeArch = "win-x64"
$NodeZipName = "node-$NodeVersion-$NodeArch.zip"
$NodeUrl = "https://nodejs.org/dist/$NodeVersion/$NodeZipName"

$PluginDir = $PSScriptRoot
$RuntimesDir = Join-Path $PluginDir "runtimes"
$NodeDir = Join-Path $RuntimesDir "node"
$NodeExe = Join-Path $NodeDir "node.exe"
$ServerBundle = Join-Path $PluginDir "server\server.bundle.js"

Write-Host ""
Write-Host "=== categorize-review plugin setup ===" -ForegroundColor Cyan
Write-Host ""

if (Test-Path $NodeExe) {
    Write-Host "Portable Node already installed at:" -ForegroundColor Green
    Write-Host "  $NodeExe"
    $existingVersion = & $NodeExe --version
    Write-Host "  version: $existingVersion"
} else {
    Write-Host "Downloading Node.js $NodeVersion ($NodeArch, ~30 MB)..."
    New-Item -ItemType Directory -Force -Path $RuntimesDir | Out-Null

    $TempZip = Join-Path $env:TEMP $NodeZipName
    Invoke-WebRequest -Uri $NodeUrl -OutFile $TempZip -UseBasicParsing

    Write-Host "Extracting..."
    $TempExtract = Join-Path $env:TEMP "categorize-review-node-extract"
    if (Test-Path $TempExtract) { Remove-Item -Recurse -Force $TempExtract }
    Expand-Archive -Path $TempZip -DestinationPath $TempExtract -Force

    $ExtractedDir = Get-ChildItem -Path $TempExtract -Directory | Select-Object -First 1
    if (-not $ExtractedDir) {
        throw "Expected one directory inside the Node zip but found none."
    }
    Move-Item -Path $ExtractedDir.FullName -Destination $NodeDir -Force

    Remove-Item -Force $TempZip
    Remove-Item -Recurse -Force $TempExtract

    $installedVersion = & $NodeExe --version
    Write-Host "Installed Node $installedVersion at:" -ForegroundColor Green
    Write-Host "  $NodeExe"
}

Write-Host ""
Write-Host "Verifying the server bundle is in place..."
if (-not (Test-Path $ServerBundle)) {
    Write-Host "ERROR: server bundle not found at $ServerBundle" -ForegroundColor Red
    Write-Host "This plugin folder may be incomplete. Re-download and try again."
    exit 1
}
Write-Host "  found: $ServerBundle" -ForegroundColor Green

$MarketplaceJson = Resolve-Path (Join-Path $PluginDir "..\.claude-plugin\marketplace.json")

Write-Host ""
Write-Host "=== Setup complete ===" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next, add this plugin to Claude Cowork:" -ForegroundColor Yellow
Write-Host ""
Write-Host "  1. Open Claude (Cowork)"
Write-Host "  2. Click Customize in the left sidebar"
Write-Host "  3. Click Browse plugins > Add marketplace"
Write-Host "  4. Paste this path:"
Write-Host ""
Write-Host "     $MarketplaceJson" -ForegroundColor White
Write-Host ""
Write-Host "  5. Install the 'categorize-review' plugin from that marketplace"
Write-Host "  6. Restart Claude"
Write-Host ""
Write-Host "Then you can use the skill by asking Claude to categorize things."
Write-Host ""
