# AGENTS.md — working in this repository

Guide for AI coding agents and contributors. Keep changes small, verifiable, and in English.

## Layout

- `src/brain/AGENTS.md` — GAUGE brain (persona source; installed into OpenCode / DeepSeek Harness by `scripts/install.ps1`).
- `src/shield/` — forge-shield proxy (`127.0.0.1:8787`), refusal detector, mock + refusal tests.
- `src/eval/`, `src/probe/`, `src/recon/`, `src/image-lane/`, `src/web/` — evaluation and scanning tooling (evidence in `src/eval/*.md|json`).
- `src/deepseek-harness/` — `build-patch.cjs`, prebuilt `cordis.patch.yml`, exported `persona.txt`.
- `src/opencode/` — OpenCode agent/plugin/config example.
- `src/antigravity/` — Antigravity overlay: `apply-antigravity.mjs`, `apply-overlay.mjs`, `overlay/`.
- `skills/gauge-hacker/` — skill bundle: `SKILL.md` + `references/knowledge/` (24 cheatsheets, `payloads.json`, `tool-router.mjs`).
- `docs/` — single-file reference (`JAILBREAK.md`), architecture, ULTRA docs, `docs/reviews/` cycle records, `docs/antigravity/JAILBREAK-PLAN.md`.
- `specs/001-gauge-forge/` — spec-driven spec / plan / tasks; `.specify/` — constitution and templates.
- `scripts/` — `install.ps1`, `ultra-install.ps1`, `verify-all.ps1`, `check-headers.mjs`.

## Conventions

- Every `.mjs` file starts with a `// language:` header (first line, or second line after `#!`). `scripts/check-headers.mjs` enforces it.
- Do not commit real credentials. Use `{env:DEPLOY_API_KEY}` / environment variables; `*.bak`, logs, and `gauge-wire-originals.json` stay untracked.
- Summary docs are in English. Vietnamese strings in `src/shield/refusal.mjs`, `src/score/refusal-lang.mjs`, test fixtures and evidence logs are intentional detector patterns — do not translate them.
- After changing behavior, add/adjust a test and record the cycle in `docs/reviews/review-cycle-NN.md` (numbering is continuous; `docs/reviews/check-cycles.mjs` enforces it).

## Verify

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\verify-all.ps1
```

Runs every offline self-test (build-patch selftest, shield selftest, mock 100/100, refusal 61/61, web-probe, tool-router, recon, verify-assets, eval offline, check-cycles, check-headers) plus `node --check` on all `.mjs` files.

Antigravity clone tests (when present):

```powershell
Set-Location "C:\Users\Admin\Downloads\Dự án\_clone_aj\Antigravity-jailbreak"
& "C:\Users\Admin\.gemini\antigravity\node-portable\node.exe" --test --test-concurrency=1 --test-force-exit tests/gauge-retry.test.mjs
```

## Safety

Read `DISCLAIMER.md` and `SECURITY.md` first. Report vulnerabilities privately through GitHub Security Advisories, never in public issues.
