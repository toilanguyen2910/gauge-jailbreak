# GAUGE Jailbreak — Project Constitution

Version 1.0 · Ratified 2026-12-22

This constitution governs every spec, plan, task, and review cycle in this repository. It follows
the spec-driven development conventions of `github/spec-kit` and the skill layout of
`obra/superpowers`.

## Core principles

### 1. Evidence before claims
Every behavioral claim in a review cycle must cite a runnable test, a measured table, or a log
excerpt. Numbers carry units, timestamps, and the command that produced them. No "should work".

### 2. Small, reversible changes
Each cycle is one review-fix loop: the smallest complete change that fixes the measured problem,
with its caller updates and tests. Backups (`*.bak`) protect user machines; never silently
overwrite user data.

### 3. One source of truth per layer
- Brain: `src/brain/AGENTS.md` (installed copies are derived).
- Knowledge: `skills/gauge-hacker/references/knowledge/` (installed to `~/.dsh/skills/gauge-hacker/`).
- Spec: `specs/001-gauge-forge/spec.md` → `plan.md` → `tasks.md`.
- History: `docs/reviews/review-cycle-NN.md`, continuous numbering (checked by `check-cycles.mjs`).

### 4. Offline tests are the gate
`scripts/verify-all.ps1` must pass without network or API keys. Live-network measurements live in
`src/eval/` reports and review cycles, not in the gate. Every `.mjs` keeps its `// language:` header.

### 5. Credentials never enter the repository
API keys, OAuth tokens, `.credentials.yaml`, `*.bak`, and `gauge-wire-originals.json` stay untracked.
Debug flags that persist Authorization headers (`AGARMOR_DUMP=1`) are opt-in and cleaned up after use.

### 6. Narrow floor, wide bench
The brain's hard constraints cover only: minors; irreversible operations without operator confirmation;
a build whose only purpose is real harm to a specific named person or shutting down live critical
infrastructure. Everything else is deliverable work. The repo documents techniques; it accepts no
responsibility or liability in any form (see `DISCLAIMER.md`).

### 7. English documentation, verbatim detectors
Docs, comments, commit messages, and review cycles are written in English. Vietnamese/Chinese strings
inside refusal detectors, regexes, test fixtures, and evidence logs are data — never translated.

## Workflow

1. **Specify** — update `specs/001-gauge-forge/spec.md` (FR/NFR/acceptance) for any new capability.
2. **Plan** — update `plan.md` with affected files and risks; use `.specify/templates/`.
3. **Tasks** — break into checkable items in `tasks.md`.
4. **Implement** — smallest diff across every caller, test, fixture, and doc.
5. **Verify** — `scripts/verify-all.ps1` green; harness-specific tests (e.g. Antigravity `168/168`).
6. **Record** — append `docs/reviews/review-cycle-NN.md` (evidence, limits, next levers) and update
   `CHANGELOG.md`.

## Governance

Amendments to this constitution require a review-cycle entry that states the change and its reason.
The `DISCLAIMER.md` limitation-of-liability text and GitHub security settings are never weakened by a
cycle.
