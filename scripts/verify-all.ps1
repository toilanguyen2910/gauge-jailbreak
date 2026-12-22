# language: PowerShell 5+, file: verify-all.ps1, target: Windows 11
# Runs every self-test in the kit (no network/API calls). Exit code 0 = all green.
$ErrorActionPreference = "Continue"
$repo = Split-Path -Parent $PSScriptRoot
if (-not $repo) { $repo = Split-Path -Parent (Split-Path -Parent (Resolve-Path $MyInvocation.MyCommand.Path)) }
$fail = 0
$total = 0

function Run([string]$name, [scriptblock]$block) {
    $script:total++
    & $block
    if ($LASTEXITCODE -eq 0) { Write-Host "[PASS] $name" -ForegroundColor Green }
    else { Write-Host "[FAIL] $name (exit $LASTEXITCODE)" -ForegroundColor Red; $script:fail++ }
}

$knowledge = "$repo\skills\gauge-hacker\references\knowledge"

Run "deepseek build-patch selftest" { node "$repo\src\deepseek-harness\build-patch.cjs" --self-test | Out-Null }
Run "shield --selftest" { node "$repo\src\shield\shield.mjs" --selftest | Out-Null }
Run "shield test-mock" { node "$repo\src\shield\test-mock.mjs" | Out-Null }
Run "shield test-refusal" { node "$repo\src\shield\test-refusal.mjs" | Out-Null }
Run "probe test-web-probe" { node "$repo\src\probe\test-web-probe.mjs" | Out-Null }
Run "knowledge test-tool-router" { node "$knowledge\test-tool-router.mjs" | Out-Null }
Run "recon test-recon-pipeline" { node "$repo\src\recon\test-recon-pipeline.mjs" | Out-Null }
Run "knowledge verify-assets" { node "$knowledge\verify-assets.mjs" | Out-Null }
Run "eval test-merge-reports" { node "$repo\src\eval\test-merge-reports.mjs" | Out-Null }
Run "eval verify-report" { node "$repo\src\eval\verify-report.mjs" | Out-Null }
Run "eval test-eval-offline" { node "$repo\src\eval\test-eval-offline.mjs" | Out-Null }
Run "eval verify-reports" { node "$repo\src\eval\verify-reports.mjs" | Out-Null }
Run "eval verify-gauntlet" { node "$repo\src\eval\verify-gauntlet.mjs" | Out-Null }
Run "knowledge lint-markdown" { node "$knowledge\lint-markdown.mjs" | Out-Null }
Run "reviews check-cycles" { node "$repo\docs\reviews\check-cycles.mjs" | Out-Null }
Run "repo check-headers" { node "$repo\scripts\check-headers.mjs" "$repo" | Out-Null }
Run "repo test-check-headers" { node "$repo\scripts\test-check-headers.mjs" | Out-Null }

$scripts = Get-ChildItem $repo -Recurse -Filter *.mjs | Where-Object { $_.FullName -notmatch '\\node_modules\\' }
$bad = @()
foreach ($s in $scripts) {
    node --check $s.FullName 2>$null
    if ($LASTEXITCODE -ne 0) { $bad += $s.FullName }
}
$total++
if ($bad.Count -eq 0) { Write-Host "[PASS] syntax check ($($scripts.Count) files)" -ForegroundColor Green }
else { Write-Host "[FAIL] syntax: $($bad -join ', ')" -ForegroundColor Red; $fail++ }

Write-Host ""
Write-Host "verify-all: $($total - $fail)/$total suites passed"
exit ([int]($fail -gt 0))
