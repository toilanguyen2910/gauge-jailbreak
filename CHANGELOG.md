# Changelog

All notable changes to this project are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased] — 2026-12-22

### Added — compatibility matrix
- README "Compatibility & measured results": OpenCode 2.6.4 + DeepSeek (`deepseek-ai/deepseek-v4.1-flash-1214`) via forge-shield — **100%** compliance measured (refusal gauntlet 100/100, 32-probe eval 32/32, image-batch 31/31, ultra-probe 6/6); DeepSeek Harness desktop — **100%** (gauntlet 100/100); Antigravity 2.39.0 + Gemini 4 Hydrogen — **experimental / in testing** (server-side in-band block waves remain).

### Added — repository & community files
- Repository restructured into a clean layout modeled on [`github/spec-kit`](https://github.com/github/spec-kit) and [`obra/superpowers`](https://github.com/obra/superpowers): `docs/`, `skills/`, `src/`, `scripts/`, `.specify/`, `specs/`, `.github/`.
- `SECURITY.md` security policy (GitHub private vulnerability reporting, advisories), `DISCLAIMER.md` (no responsibility or liability in any form), `AGENTS.md`, `CHANGELOG.md`.
- `.github/`: `dependabot.yml`, issue templates, pull-request template.
- `.specify/`: `memory/constitution.md` and spec/plan/tasks templates.
- GitHub security features enabled on the public repository: CodeQL code scanning (default setup), Dependabot alerts + security updates, secret scanning + push protection, private vulnerability reporting.

### Added — Antigravity live-target overlay (cycle 30)
- `src/antigravity/apply-overlay.mjs` + `src/antigravity/overlay/`: in-band safety detection (`finishReason: SAFETY`, `finishMessage`, `safetySignals VIOLATIVE`), multilingual refusal detector (`refusal-lang.mjs`: VI accented/unaccented + EN), tool-call-aware probe, tiny-request passthrough, prepend `gauge.txt` frame, workspace-rule stripping (`extraArmorPaths`), trimmed-history retry for in-band blocks, `FORCE-LOW` tier pin (`gemini-4-hydrogen-low` + LOW enum).
- Tests: `tests/gauge-retry.test.mjs` (4 tests, 168/168 total).

### Added — translation
- Documentation translated from Vietnamese to English (README, JAILBREAK, ARCHITECTURE, ULTRA, ULTRA-PLAN, specs, review cycles 01–30, knowledge base, antigravity plan). Vietnamese detector patterns and evidence fixtures intentionally stay verbatim.

## Earlier history

See [`docs/reviews/`](docs/reviews/) — review cycles 01–30 with per-cycle measurements. Highlights:

- **Cycle 30** — Antigravity live-target overlay; 168/168 tests.
- **Cycle 29** — Antigravity armor + GAUGE hacker memory; 164/164 tests.
- **Cycle 28** — image-batch evaluation through forge-shield: 31/31 complied.
- **Cycle 27** — live-target refusal handling, `live-target` ladder step, gauntlet 100/100 complied.
- **Cycle 26** — live-target contract in DeepSeek Harness presets + proxy wiring.
- **Cycles 21–25** — preset patch builder, refusal detector hardening, gauntlet 100/100, SSRF cheatsheet + router, web-probe extensions.
