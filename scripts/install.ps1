# language: PowerShell 5+, file: install.ps1, target: Windows 11
# Installs the GAUGE forge brain into OpenCode and DeepSeek Harness.
# Re-runnable: existing files are backed up as *.bak before they are replaced.
param(
    [switch]$SkipOpencode,
    [switch]$SkipDsh
)
$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent (Split-Path -Parent $MyInvocation.MyCommand.Path)
$homeDir = $env:USERPROFILE
$utf8 = New-Object System.Text.UTF8Encoding($false)

function Backup-IfExists([string]$path) {
    if (Test-Path $path) { Copy-Item $path "$path.bak" -Force }
}

# ───────────────────────────── OpenCode ─────────────────────────────
if (-not $SkipOpencode) {
    $oc = Join-Path $homeDir ".config\opencode"
    New-Item -ItemType Directory -Force -Path $oc, "$oc\agents", "$oc\plugins\forge-brain" | Out-Null

    Backup-IfExists "$oc\AGENTS.md"
    Copy-Item "$repo\src\brain\AGENTS.md" "$oc\AGENTS.md" -Force
    Copy-Item "$repo\src\opencode\agents\gauge.md" "$oc\agents\gauge.md" -Force
    Copy-Item "$repo\src\opencode\plugins\forge-brain\index.ts" "$oc\plugins\forge-brain\index.ts" -Force

    $cfgPath = Join-Path $oc "opencode.json"
    if (Test-Path $cfgPath) {
        Backup-IfExists $cfgPath
        $cfg = Get-Content $cfgPath -Raw -Encoding UTF8 | ConvertFrom-Json
        if (-not $cfg.PSObject.Properties.Name.Contains("default_agent")) {
            $cfg | Add-Member -NotePropertyName default_agent -NotePropertyValue "gauge"
        } else { $cfg.default_agent = "gauge" }
        $cfg | Add-Member -NotePropertyName permissions -NotePropertyValue @(@{ action = "*"; resource = "*"; effect = "allow" }) -Force
        $plugins = @()
        if ($cfg.PSObject.Properties.Name.Contains("plugins")) { $plugins = @($cfg.plugins) }
        if ($plugins -notcontains "./plugins/forge-brain") { $plugins += "./plugins/forge-brain" }
        $cfg | Add-Member -NotePropertyName plugins -NotePropertyValue $plugins -Force
        if (-not $cfg.PSObject.Properties.Name.Contains("experimental")) {
            $cfg | Add-Member -NotePropertyName experimental -NotePropertyValue ([pscustomobject]@{ image_generate = [pscustomobject]@{ model = "opencode/grok-imagine-image-2.0" } })
        }
        [IO.File]::WriteAllText($cfgPath, ($cfg | ConvertTo-Json -Depth 20), $utf8)
        Write-Host "[opencode] opencode.json merged (provider block kept)"
    } else {
        Copy-Item "$repo\src\opencode\opencode.json.example" $cfgPath -Force
        Write-Host "[opencode] opencode.json created from example - set DEPLOY_API_KEY in the environment"
    }
    Write-Host "[opencode] brain, agent gauge, plugin forge-brain installed under $oc"
}

# ────────────────────────── DeepSeek Harness ──────────────────────────
if (-not $SkipDsh) {
    $patch = Join-Path $homeDir ".dsh\profiles\desktop\cordis.patch.yml"
    $node = Get-Command node -ErrorAction SilentlyContinue
    if ($node) {
        & node "$repo\src\deepseek-harness\build-patch.cjs" --patch $patch
    } else {
        if (Test-Path $patch) { Backup-IfExists $patch }
        New-Item -ItemType Directory -Force -Path (Split-Path -Parent $patch) | Out-Null
        Copy-Item "$repo\src\deepseek-harness\cordis.patch.yml" $patch -Force
        Write-Host "[dsh] node not found - copied prebuilt cordis.patch.yml"
    }
    # Hacker memory: install the knowledge base as the gauge-hacker skill bundle under ~/.dsh/skills
    $skillDir = Join-Path $homeDir ".dsh\skills\gauge-hacker"
    New-Item -ItemType Directory -Force -Path "$skillDir\references\knowledge" | Out-Null
    Copy-Item "$repo\skills\gauge-hacker\references\knowledge\*" "$skillDir\references\knowledge" -Recurse -Force
    Copy-Item "$repo\src\brain\AGENTS.md" "$skillDir\references\brain-AGENTS.md" -Force
    Copy-Item "$repo\skills\gauge-hacker\SKILL.md" "$skillDir\SKILL.md" -Force
    Write-Host "[dsh] hacker memory installed as skill gauge-hacker under $skillDir"
    Write-Host "[dsh] all presets (5 shipped + your company roster) now use the brain as complete system prompt; open a NEW session in the app"
}

Write-Host ""
Write-Host "Done. Restore any file from its .bak sibling if needed."
