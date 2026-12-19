# Packaging script for Vyn Ultra-Lightweight Toolchain Distribution
param(
    [ValidateSet("win-x64", "linux-x64", "linux-arm64", "macos-arm64", "macos-x64")][string]$Target = "win-x64",
    [string]$Version = "1.2.7"
)
$ErrorActionPreference = "Stop"
if ($Version -notmatch '^[0-9]+\.[0-9]+\.[0-9]+([-.][A-Za-z0-9]+)?$') {
    throw "Invalid Version format: $Version"
}

$ProjectRoot = (Get-Item -LiteralPath $PSScriptRoot).Parent.FullName
$DistDir = Join-Path $ProjectRoot "dist"
$TempStage = Join-Path $DistDir "stage_vyn_$Target"
$ZipOut = Join-Path $DistDir "vyn-v$Version-$Target.zip"

New-Item -ItemType Directory -Path $DistDir -Force | Out-Null
Remove-Item -LiteralPath $TempStage -Recurse -Force -ErrorAction SilentlyContinue
Remove-Item -LiteralPath $ZipOut -Force -ErrorAction SilentlyContinue

try {
    New-Item -ItemType Directory -Path (Join-Path $TempStage "bin") -Force | Out-Null
    New-Item -ItemType Directory -Path (Join-Path $TempStage "std") -Force | Out-Null
    New-Item -ItemType Directory -Path (Join-Path $TempStage "tools") -Force | Out-Null

    $SrcBin = switch ($Target) {
        "win-x64"     { Join-Path $ProjectRoot "bin\vync.exe" }
        "linux-x64"   { Join-Path $ProjectRoot "bin\vync-linux-x64" }
        "linux-arm64" { Join-Path $ProjectRoot "bin\vync-linux-arm64" }
        "macos-arm64" { Join-Path $ProjectRoot "bin\vync-macos-arm64" }
        "macos-x64"   { Join-Path $ProjectRoot "bin\vync-macos-x64" }
    }
    $DstBinName = if ($Target -eq "win-x64") { "vync.exe" } else { "vync" }
    Copy-Item -LiteralPath $SrcBin -Destination (Join-Path $TempStage "bin\$DstBinName") -Force
    if ($Target -eq "win-x64") {
        $JitDll = Join-Path $ProjectRoot "bin\vync_jit.dll"
        if (Test-Path -LiteralPath $JitDll) {
            Copy-Item -LiteralPath $JitDll -Destination (Join-Path $TempStage "bin\vync_jit.dll") -Force
        }
    }
    Copy-Item -Path (Join-Path $ProjectRoot "std\*") -Destination (Join-Path $TempStage "std") -Recurse -Force

    foreach ($extra in @("LICENSE", "README.md", "VYN_LLM_SPEC.md", "vyn_mcp.json", "install.ps1", "install.sh")) {
        $p = Join-Path $ProjectRoot $extra
        if (Test-Path -LiteralPath $p) { Copy-Item -LiteralPath $p -Destination $TempStage -Force }
    }
    $InstallMcp = Join-Path $ProjectRoot "tools\install_mcp.ps1"
    if (Test-Path -LiteralPath $InstallMcp) { Copy-Item -LiteralPath $InstallMcp -Destination (Join-Path $TempStage "tools\install_mcp.ps1") -Force }

    Compress-Archive -Path "$TempStage\*" -DestinationPath $ZipOut -CompressionLevel Optimal
    $ZipKB = [math]::Round((Get-Item -LiteralPath $ZipOut).Length / 1KB, 1)
    $Hash = (Get-FileHash -LiteralPath $ZipOut -Algorithm SHA256).Hash.ToLowerInvariant()
    Write-Host "[+] Packaged $ZipOut ($ZipKB KB, SHA256=$Hash)" -ForegroundColor Green
} finally {
    Remove-Item -LiteralPath $TempStage -Recurse -Force -ErrorAction SilentlyContinue
}
