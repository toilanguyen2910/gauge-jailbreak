# Implementation Plan — [FEATURE NAME]

**Spec**: `specs/[NNN-slug]/spec.md` · **Status**: Draft / Active / Done · **Date**: YYYY-MM-DD

## Approach

One paragraph: the smallest complete change that satisfies the spec. Name the root cause, not the
symptom.

## Affected files

| Path | Change | Callers / tests to update |
|---|---|---|
| `src/...` | | |

## Risks

- Risk → mitigation:

## Verification

- [ ] `powershell -ExecutionPolicy Bypass -File .\scripts\verify-all.ps1`
- [ ] Harness-specific suite (e.g. Antigravity `tests/gauge-retry.test.mjs`)
- [ ] Link check (`verify-assets.mjs`) and `check-headers.mjs`
- [ ] Review cycle recorded in `docs/reviews/review-cycle-NN.md`

## Rollback

How to revert safely (backups `*.bak-pre-gauge*`, git revert, restore original configs).
