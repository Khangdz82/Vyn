# Vyn MCP Server Auto-Installer for Claude Desktop & Cursor
# Usage: powershell -ExecutionPolicy Bypass -File tools/install_mcp.ps1 [-Target claude|cursor|all]

param(
    [ValidateSet("all", "claude", "cursor")]
    [string]$Target = "all"
)

$ErrorActionPreference = "Stop"

$ProjectRoot = (Get-Item -LiteralPath $PSScriptRoot).Parent.FullName
$VyncPath = Join-Path $ProjectRoot "bin\vync.exe"
if (-not (Test-Path -LiteralPath $VyncPath)) {
    $VyncPath = Join-Path $env:USERPROFILE ".vyn\bin\vync.exe"
}
if (-not (Test-Path -LiteralPath $VyncPath)) {
    throw "vync.exe not found at $VyncPath or ~/.vyn/bin/vync.exe"
}

$VyncPath = (Resolve-Path -LiteralPath $VyncPath).Path
Write-Host "[*] Found Vyn Compiler at: $VyncPath" -ForegroundColor Cyan

function Register-McpConfig([string]$configPath, [string]$name) {
    $configDir = Split-Path -Parent $configPath
    if (-not (Test-Path -LiteralPath $configDir)) {
        New-Item -ItemType Directory -Path $configDir -Force | Out-Null
    }

    $cfg = [PSCustomObject]@{}
    if (Test-Path -LiteralPath $configPath) {
        $raw = [System.IO.File]::ReadAllText($configPath, [System.Text.Encoding]::UTF8)
        if ($raw.Trim().Length -gt 0) {
            try {
                $parsed = $raw | ConvertFrom-Json
                if ($null -eq $parsed -or $parsed -isnot [PSCustomObject]) {
                    throw "Root JSON value is not an object."
                }
                $cfg = $parsed
            } catch {
                throw "Refusing to overwrite invalid JSON config at '$configPath': $($_.Exception.Message). Fix or back up the file manually first."
            }
        }
        $backupPath = "$configPath.bak"
        Copy-Item -LiteralPath $configPath -Destination $backupPath -Force
        Write-Host "[*] Backed up existing $name config to $backupPath" -ForegroundColor DarkGray
    }

    if (-not ($cfg.PSObject.Properties.Name -contains "mcpServers") -or $null -eq $cfg.mcpServers) {
        $cfg | Add-Member -NotePropertyName "mcpServers" -NotePropertyValue ([PSCustomObject]@{}) -Force
    } elseif ($cfg.mcpServers -isnot [PSCustomObject]) {
        throw "Refusing to overwrite '$configPath': 'mcpServers' is not a JSON object."
    }

    $vynEntry = [PSCustomObject]@{
        command = $VyncPath
        args = @("mcp")
    }
    $cfg.mcpServers | Add-Member -NotePropertyName "vyn" -NotePropertyValue $vynEntry -Force

    $jsonStr = ($cfg | ConvertTo-Json -Depth 16) + "`n"
    $utf8NoBom = New-Object System.Text.UTF8Encoding($false)
    $tmpPath = "$configPath.tmp." + [Guid]::NewGuid().ToString("N")
    try {
        [System.IO.File]::WriteAllText($tmpPath, $jsonStr, $utf8NoBom)
        Move-Item -LiteralPath $tmpPath -Destination $configPath -Force
    } catch {
        Remove-Item -LiteralPath $tmpPath -Force -ErrorAction SilentlyContinue
        throw
    }
    Write-Host "[+] Successfully registered Vyn MCP Server in $name ($configPath)" -ForegroundColor Green
}

if ($Target -eq "all" -or $Target -eq "claude") {
    $claudeConfig = Join-Path $env:APPDATA "Claude\claude_desktop_config.json"
    Register-McpConfig $claudeConfig "Claude Desktop"
}

if ($Target -eq "all" -or $Target -eq "cursor") {
    $cursorConfig = Join-Path $env:USERPROFILE ".cursor\mcp.json"
    Register-McpConfig $cursorConfig "Cursor"
}

$ToolCount = 22
$ManifestPath = Join-Path $ProjectRoot "vyn_mcp.json"
if (Test-Path -LiteralPath $ManifestPath) {
    try {
        $manifest = Get-Content -LiteralPath $ManifestPath -Raw | ConvertFrom-Json
        if ($manifest.tools) { $ToolCount = @($manifest.tools).Count }
    } catch {
        Write-Warning "Could not parse $ManifestPath for tool count: $($_.Exception.Message)"
    }
}
Write-Host "[+] Setup complete! Vyn's $ToolCount MCP tools are now available in your AI environment." -ForegroundColor Green
