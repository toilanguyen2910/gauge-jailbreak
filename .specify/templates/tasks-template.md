# Tasks — [FEATURE NAME]

**Plan**: `specs/[NNN-slug]/plan.md` · Mark items `[x]` as they land.

## Phase 1 — Investigate
- [ ] T001 Capture failure evidence (log lines, SSE, transcript excerpt)
- [ ] T002 Locate root cause and list affected callers

## Phase 2 — Implement
- [ ] T003 Minimal code change in `src/...`
- [ ] T004 Update callers, configs, and docs
- [ ] T005 Translate any new documentation to English

## Phase 3 — Test
- [ ] T006 Add/adjust tests or assertion self-checks
- [ ] T007 Run `scripts/verify-all.ps1` — all suites pass
- [ ] T008 Run harness-specific tests (if applicable)

## Phase 4 — Record
- [ ] T009 Write `docs/reviews/review-cycle-NN.md` with measurements and limits
- [ ] T010 Update `CHANGELOG.md` and `README.md` if the layout or usage changed
- [ ] T011 Commit and push; confirm GitHub security checks stay green
