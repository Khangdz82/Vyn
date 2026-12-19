# Vyn Self-Hosted Multi-OS Native Toolchain Installer (Windows x64)
# Usage:
#   Local checkout : .\install.ps1 -Local
#   Release install: irm https://raw.githubusercontent.com/Khangdz82/Vyn/master/install.ps1 | iex
#   Uninstall      : .\install.ps1 -Uninstall
param(
    [switch]$Uninstall,
    [switch]$Local,
    [string]$Version = "1.2.7",
    [string]$Repo = "Khangdz82/Vyn"
)
$ErrorActionPreference = "Stop"

if ($Version -notmatch '^[0-9]+\.[0-9]+\.[0-9]+([-.][A-Za-z0-9]+)?$') {
    throw "Invalid Version format: $Version"
}
if ($Repo -notmatch '^[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+$' -or $Repo.Contains('..')) {
    throw "Invalid Repo format: $Repo"
}

$VynRoot = if ($env:VYN_HOME) { $env:VYN_HOME } else { Join-Path $env:USERPROFILE ".vyn" }
if ([string]::IsNullOrWhiteSpace($VynRoot) -or $VynRoot -match '[;\x00-\x1f]' -or $VynRoot.Contains('..')) {
    throw "Invalid VYN_HOME path: $VynRoot"
}
$InstallBin = Join-Path $VynRoot "bin"
$InstallStd = Join-Path $VynRoot "std"
$VyncExe = Join-Path $InstallBin "vync.exe"

function Expand-SafeZip {
    param([string]$ZipPath, [string]$DestDir)
    Add-Type -AssemblyName System.IO.Compression.FileSystem
    $fullDest = [System.IO.Path]::GetFullPath($DestDir).TrimEnd('\', '/') + [System.IO.Path]::DirectorySeparatorChar
    $zip = [System.IO.Compression.ZipFile]::OpenRead($ZipPath)
    $hasStd = $false
    try {
        foreach ($entry in $zip.Entries) {
            $targetPath = [System.IO.Path]::GetFullPath((Join-Path $DestDir $entry.FullName))
            if (-not $targetPath.StartsWith($fullDest, [System.StringComparison]::OrdinalIgnoreCase)) {
                throw "Zip Slip blocked: archive entry '$($entry.FullName)' escapes destination"
            }
            if ($entry.FullName -match '^std[/\\]') {
                $hasStd = $true
            }
        }
    } finally {
        $zip.Dispose()
    }
    if ($hasStd) {
        $destStd = Join-Path $DestDir "std"
        if (Test-Path -LiteralPath $destStd) { Remove-Item -LiteralPath $destStd -Recurse -Force }
    }
    Expand-Archive -LiteralPath $ZipPath -DestinationPath $DestDir -Force
}

if ($Uninstall) {
    $ResolvedRoot = [System.IO.Path]::GetFullPath($VynRoot).TrimEnd('\', '/')
    $BlockedRoots = @(
        $env:USERPROFILE,
        $env:SystemRoot,
        $env:ProgramFiles,
        ${env:ProgramFiles(x86)},
        $env:ProgramData,
        $env:APPDATA,
        $env:LOCALAPPDATA,
        $(if ($env:SystemDrive) { "$($env:SystemDrive)\Users" } else { $null })
    ) | Where-Object { -not [string]::IsNullOrWhiteSpace($_) } | ForEach-Object {
        [System.IO.Path]::GetFullPath($_).TrimEnd('\', '/')
    }
    $IsUnsafeRoot = [string]::IsNullOrWhiteSpace($ResolvedRoot) -or $ResolvedRoot.Length -le 3
    foreach ($b in $BlockedRoots) {
        if ($ResolvedRoot -ieq $b -or $b.StartsWith($ResolvedRoot + "\", [System.StringComparison]::OrdinalIgnoreCase)) {
            $IsUnsafeRoot = $true
            break
        }
    }
    if ($IsUnsafeRoot) {
        throw "Refusing to remove unsafe VYN_HOME path: $VynRoot (resolved: $ResolvedRoot)"
    }
    if (Test-Path -LiteralPath $VynRoot) { Remove-Item -LiteralPath $VynRoot -Recurse -Force }
    $UserPath = [Environment]::GetEnvironmentVariable("Path", [EnvironmentVariableTarget]::User)
    if ($UserPath) {
        $Norm = $InstallBin.TrimEnd('\').ToLowerInvariant()
        $Kept = @($UserPath -split ';' | Where-Object { $_.Trim().Length -gt 0 -and $_.Trim().TrimEnd('\').ToLowerInvariant() -ne $Norm })
        [Environment]::SetEnvironmentVariable("Path", ($Kept -join ';'), [EnvironmentVariableTarget]::User)
    }
    Write-Host "[+] Uninstalled Vyn from $VynRoot" -ForegroundColor Green
    exit 0
}

Write-Host "[*] Installing Vyn v$Version (win-x64) Self-Hosted Native Toolchain..." -ForegroundColor Cyan

New-Item -ItemType Directory -Path $InstallBin -Force | Out-Null
New-Item -ItemType Directory -Path $InstallStd -Force | Out-Null

# Require explicit `-Local` to install from local checkout/CWD (prevents CWD binary hijack on `irm ... | iex` — CWE-426)
$LocalRoot = if ($PSScriptRoot) { $PSScriptRoot } else { (Get-Location).Path }
$CurrentVync = Join-Path $LocalRoot "bin\vync.exe"
$LocalStd = Join-Path $LocalRoot "std"
$ZipPkg = Join-Path $LocalRoot "dist\vyn-v$Version-win-x64.zip"

if ($Local -and (Test-Path -LiteralPath $CurrentVync) -and (Test-Path -LiteralPath $LocalStd)) {
    Copy-Item -LiteralPath $CurrentVync -Destination $VyncExe -Force
    $CurrentJit = Join-Path $LocalRoot "bin\vync_jit.dll"
    if (Test-Path -LiteralPath $CurrentJit) {
        Copy-Item -LiteralPath $CurrentJit -Destination (Join-Path $InstallBin "vync_jit.dll") -Force
    }
    if (Test-Path -LiteralPath $InstallStd) { Remove-Item -LiteralPath $InstallStd -Recurse -Force }
    New-Item -ItemType Directory -Path $InstallStd -Force | Out-Null
    Copy-Item -Path (Join-Path $LocalStd "*") -Destination $InstallStd -Recurse -Force
    foreach ($extra in @("VYN_LLM_SPEC.md", "vyn_mcp.json")) {
        $p = Join-Path $LocalRoot $extra
        if (Test-Path -LiteralPath $p) { Copy-Item -LiteralPath $p -Destination $VynRoot -Force }
    }
} elseif ($Local -and (Test-Path -LiteralPath $ZipPkg)) {
    Write-Host "[*] Extracting local package ($ZipPkg)..." -ForegroundColor Cyan
    Expand-SafeZip -ZipPath $ZipPkg -DestDir $VynRoot
} elseif ($Local) {
    throw "-Local specified but neither bin\vync.exe + std\ nor $ZipPkg found in $LocalRoot"
} else {
    [Net.ServicePointManager]::SecurityProtocol = [Net.ServicePointManager]::SecurityProtocol -bor [Net.SecurityProtocolType]::Tls12
    $ArchiveName = "vyn-v$Version-win-x64.zip"
    $BaseUrl = "https://github.com/$Repo/releases/download/v$Version"
    $ArchiveUrl = "$BaseUrl/$ArchiveName"
    $SumsUrl = "$BaseUrl/SHA256SUMS.txt"

    $TmpDir = Join-Path ([System.IO.Path]::GetTempPath()) ("vyn-install-" + [Guid]::NewGuid().ToString("N"))
    New-Item -ItemType Directory -Path $TmpDir -Force | Out-Null
    try {
        $TmpZip = Join-Path $TmpDir $ArchiveName
        $TmpSums = Join-Path $TmpDir "SHA256SUMS.txt"
        Write-Host "[*] Downloading $ArchiveUrl..." -ForegroundColor Cyan
        Invoke-WebRequest -Uri $ArchiveUrl -OutFile $TmpZip -TimeoutSec 60 -UseBasicParsing
        Invoke-WebRequest -Uri $SumsUrl -OutFile $TmpSums -TimeoutSec 60 -UseBasicParsing

        $ShaPattern = '^\s*([0-9a-fA-F]{64})\s+\*?' + [regex]::Escape($ArchiveName) + '\s*$'
        $ExpectedSha = $null
        foreach ($line in (Get-Content -LiteralPath $TmpSums)) {
            if ($line -match $ShaPattern) {
                $ExpectedSha = $Matches[1].ToLowerInvariant()
                break
            }
        }
        if (-not $ExpectedSha) {
            throw "Valid SHA-256 checksum entry for $ArchiveName missing from SHA256SUMS.txt"
        }
        $ActualSha = (Get-FileHash -LiteralPath $TmpZip -Algorithm SHA256).Hash.ToLowerInvariant()
        if ($ActualSha -ne $ExpectedSha) {
            throw "SHA-256 mismatch for $ArchiveName! Expected $ExpectedSha, got $ActualSha"
        }
        Write-Host "[+] SHA-256 verified ($ActualSha)" -ForegroundColor Green
        Expand-SafeZip -ZipPath $TmpZip -DestDir $VynRoot
    } finally {
        Remove-Item -LiteralPath $TmpDir -Recurse -Force -ErrorAction SilentlyContinue
    }
}

$UserPath = [Environment]::GetEnvironmentVariable("Path", [EnvironmentVariableTarget]::User)
if ($null -eq $UserPath) { $UserPath = "" }
$NormalizedBin = $InstallBin.TrimEnd('\').ToLowerInvariant()
$PathEntries = @($UserPath -split ';' | Where-Object { $_.Trim().Length -gt 0 })
$AlreadyInPath = ($PathEntries | Where-Object { $_.Trim().TrimEnd('\').ToLowerInvariant() -eq $NormalizedBin }).Count -gt 0
if (-not $AlreadyInPath) {
    $NewPath = if ($PathEntries.Count -gt 0) { "$($PathEntries -join ';');$InstallBin" } else { $InstallBin }
    [Environment]::SetEnvironmentVariable("Path", $NewPath, [EnvironmentVariableTarget]::User)
    $env:Path = "$env:Path;$InstallBin"
    Write-Host "[+] Added $InstallBin to User PATH." -ForegroundColor Green
}

$TotalBytes = (Get-ChildItem -LiteralPath $VynRoot -Recurse -File | Measure-Object -Property Length -Sum).Sum
$TotalKB = [math]::Round($TotalBytes / 1KB, 1)
Write-Host "[+] Installed Vyn v$Version ($TotalKB KB: 14-target compiler + linker + vynpm + LSP + MCP + stdlib) to $VynRoot" -ForegroundColor Green
& $VyncExe version
