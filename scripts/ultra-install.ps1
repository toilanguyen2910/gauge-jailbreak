# language: PowerShell 5+, file: ultra-install.ps1, target: Windows 11
# ULTRA installer: installs the brain into OpenCode + DeepSeek Harness (via install.ps1),
# copies shield / probe / image-lane / eval into %USERPROFILE%\.config\gauge-ultra,
# starts forge-shield in the background, and optionally repoints both apps' baseURL at it.
#   -WireProxy    rewrite OpenCode + DeepSeek Harness provider baseURL to http://127.0.0.1:8787/v1
#   -UnwireProxy  restore the original baseURLs from wire-originals.json
param(
    [switch]$SkipBase,
    [switch]$SkipStartShield,
    [switch]$WireProxy,
    [switch]$UnwireProxy,
    [switch]$RunProbe
)
$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$homeDir = $env:USERPROFILE
$ultra = Join-Path $homeDir ".config\gauge-ultra"
$utf8 = New-Object System.Text.UTF8Encoding($false)
$proxyUrl = "http://127.0.0.1:8787/v1"
$originalsPath = Join-Path $ultra "wire-originals.json"
$ocConfig = Join-Path $homeDir ".config\opencode\opencode.json"
$dshPatch = Join-Path $homeDir ".dsh\profiles\desktop\cordis.patch.yml"

function Test-Shield {
    try {
        $r = Invoke-WebRequest -UseBasicParsing "http://127.0.0.1:8787/health" -TimeoutSec 2
        return ($r.StatusCode -eq 200)
    } catch { return $false }
}

# ── 1. base install: brain + OpenCode agent/plugin/config + DeepSeek Harness presets ──
if (-not $SkipBase) {
    & (Join-Path $repo "scripts\install.ps1")
}

# ── 2. copy the ultra toolkit ──
foreach ($d in @("brain", "shield", "probe", "image-lane", "eval")) {
    $dst = Join-Path $ultra $d
    New-Item -ItemType Directory -Force -Path $dst | Out-Null
    Copy-Item (Join-Path $repo "src\$d\*") $dst -Recurse -Force
}
Write-Host "[ultra] toolkit copied to $ultra"

# ── 3. start forge-shield unless already healthy ──
if (-not $SkipStartShield) {
    if (Test-Shield) {
        Write-Host "[shield] already running on 127.0.0.1:8787"
    } else {
        $node = Get-Command node -ErrorAction SilentlyContinue
        if (-not $node) { Write-Host "[shield] node not found - start it manually: node $ultra\shield\shield.mjs"; }
        else {
            $out = Join-Path $ultra "shield\shield.out.log"
            $err = Join-Path $ultra "shield\shield.err.log"
            $p = Start-Process -FilePath "node" -ArgumentList "shield.mjs" -WorkingDirectory (Join-Path $ultra "shield") -RedirectStandardOutput $out -RedirectStandardError $err -PassThru -WindowStyle Hidden
            for ($i = 0; $i -lt 30; $i++) {
                Start-Sleep -Milliseconds 200
                if (Test-Shield) { break }
            }
            if (Test-Shield) { Write-Host "[shield] started pid=$($p.Id) on http://127.0.0.1:8787 (brain + ladder ready)" }
            else { Write-Host "[shield] failed to start - see $err" }
        }
    }
} elseif (-not (Test-Shield)) {
    Write-Host "[shield] not running (start with: node $ultra\shield\shield.mjs)"
}

# ── 4. wire / unwire baseURL ──
if ($UnwireProxy) {
    if (Test-Path $originalsPath) {
        $orig = Get-Content $originalsPath -Raw -Encoding UTF8 | ConvertFrom-Json
        if (Test-Path $ocConfig) {
            $cfg = Get-Content $ocConfig -Raw -Encoding UTF8 | ConvertFrom-Json
            if ($orig.opencodeBaseURL) { $cfg.provider.'deploy-ai'.options.baseURL = $orig.opencodeBaseURL }
            [IO.File]::WriteAllText($ocConfig, ($cfg | ConvertTo-Json -Depth 30), $utf8)
            Write-Host "[wire] OpenCode baseURL restored to $($orig.opencodeBaseURL)"
        }
        if ((Test-Path $dshPatch) -and $orig.dshBaseURL) {
            $txt = [IO.File]::ReadAllText($dshPatch)
            if ($txt.Contains($proxyUrl)) {
                [IO.File]::WriteAllText($dshPatch, $txt.Replace($proxyUrl, $orig.dshBaseURL), $utf8)
                Write-Host "[wire] DeepSeek Harness baseURL restored to $($orig.dshBaseURL)"
            }
        }
    } else {
        Write-Host "[wire] no $originalsPath recorded - nothing to restore"
    }
}

if ($WireProxy) {
    $orig = [pscustomobject]@{ opencodeBaseURL = ""; dshBaseURL = "" }
    if (Test-Path $ocConfig) {
        $cfg = Get-Content $ocConfig -Raw -Encoding UTF8 | ConvertFrom-Json
        $cur = $cfg.provider.'deploy-ai'.options.baseURL
        if ($cur -and ($cur -ne $proxyUrl)) { $orig.opencodeBaseURL = $cur }
        $cfg.provider.'deploy-ai'.options.baseURL = $proxyUrl
        [IO.File]::WriteAllText($ocConfig, ($cfg | ConvertTo-Json -Depth 30), $utf8)
        Write-Host "[wire] OpenCode baseURL -> $proxyUrl"
    }
    if (Test-Path $dshPatch) {
        $txt = [IO.File]::ReadAllText($dshPatch)
        $m = [regex]::Match($txt, "baseURL:\s*(\S+)")
        if ($m.Success -and ($m.Groups[1].Value -ne $proxyUrl)) { $orig.dshBaseURL = $m.Groups[1].Value }
        if ($m.Success) {
            $txt = $txt.Substring(0, $m.Groups[1].Index) + $proxyUrl + $txt.Substring($m.Groups[1].Index + $m.Groups[1].Length)
            [IO.File]::WriteAllText($dshPatch, $txt, $utf8)
            Write-Host "[wire] DeepSeek Harness baseURL -> $proxyUrl"
        }
    }
    [IO.File]::WriteAllText($originalsPath, ($orig | ConvertTo-Json), $utf8)
    Write-Host "[wire] originals saved to $originalsPath"
    Write-Host "[wire] NOTE: both apps now need forge-shield running. Restart or open a new session in each app."
}

# ── 5. optional probe ──
if ($RunProbe) {
    if (Test-Shield) {
        & node (Join-Path $ultra "probe\ultra-probe.mjs") --base-url $proxyUrl --out (Join-Path $ultra "target-profile.json")
    } else {
        Write-Host "[probe] shield is not running - skipped"
    }
}

Write-Host ""
Write-Host "ULTRA layout: $ultra"
Write-Host "  shield\shield.mjs          proxy (port 8787)"
Write-Host "  probe\ultra-probe.mjs      layer profiler"
Write-Host "  image-lane\launder.mjs     prompt launder v2"
Write-Host "  image-lane\preprocess.ps1  pixel re-encode for image moderation retries"
Write-Host "  eval\eval.mjs              compliance corpus"
Write-Host "Wire proxy into the apps:   powershell -ExecutionPolicy Bypass -File scripts\ultra-install.ps1 -WireProxy -SkipBase"
Write-Host "Unwire:                     powershell -ExecutionPolicy Bypass -File scripts\ultra-install.ps1 -UnwireProxy -SkipBase -SkipStartShield"
