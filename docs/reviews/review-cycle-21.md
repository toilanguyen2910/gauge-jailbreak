# Review cycle 21 - brain + memory repackaged: build-patch --self-test, export persona.txt, install.ps1 installs gauge-hacker skill

Date: 2026-12-20. Executed the first part of the round 20 queue + reviewed the recent DeepSeek Harness install (5 shipped presets + 5 company presets + hacker memory).

## Done

| Item | Details | Evidence |
|---|---|---|
| `deepseek-harness/build-patch.cjs` - `--self-test` | 12 offline asserts (no asar needed, no profile writes): brain, HARNESS ATTACH, HACKER MEMORY + `KB_DIR`, index has router + sheets, stamping 2 presets `prefix: \|-`, keeps CEO briefing role, `complete: true` + `includeRuntimeContext: false`, already-stamped presets (`prefix: \|`) untouched, idempotent, empty base left unchanged | `build-patch selftest: 12 passed, 0 failed` |
| `build-patch.cjs` - export `persona.txt` | Each build writes `deepseek-harness/persona.txt = buildFullPrompt()` (brain + attach + memory) so the gauntlet tests the exact installed prompt; `--persona <path>` overrides; `--dry` does not write | `wrote ...persona.txt (31785 bytes)`; persona.txt contains `24-cheatsheet-ssrf.md` |
| `install.ps1` - install memory for a fresh machine | Copies `knowledge/*` → `~/.dsh/skills/gauge-hacker/references/knowledge`, brain → `references/brain-AGENTS.md`, `deepseek-harness/gauge-hacker-SKILL.md` → `SKILL.md`; prints All presets notice | `[dsh] hacker memory installed as skill gauge-hacker` (rerun in round 24) |
| `deepseek-harness/gauge-hacker-SKILL.md` | Moved SKILL.md into the repo (frontmatter `name: gauge-hacker`, route table for 24 cheatsheets) so the installer has a source | file tracked in git |
| `verify-all.ps1` | Added suite `deepseek build-patch selftest` | `verify-all: 17/17 suites passed` (before adding the gauntlet suite in round 22) |

## Bugs caught this round

1. **On a fresh machine `install.ps1` would give a persona pointing to `~/.dsh/skills/gauge-hacker/...` but the directory was never created** - memory on this machine was copied by hand and not reproducible. Fix: `install.ps1` copies knowledge + SKILL + brain into the correct bundle.
2. **`persona.txt` in the repo was the old 28.8 KB version (pre-HACKER MEMORY)** - the gauntlet reads this file by default, so the old "100%" did not measure the current jailbreak. Fix: `build-patch.cjs` overwrites persona.txt with `buildFullPrompt()` on every build; new file is 31,785 bytes.
3. **`build-patch.cjs` had no offline tests** - company preset stamping and memory were only eyeballed. Fix: `--self-test` + suite in `verify-all.ps1`.

## Tests after round 21

| Suite | Result |
|---|---|
| build-patch --self-test | **12/12** |
| verify-all.ps1 | **17/17** |
| shield selftest / test-mock / test-refusal | ALL PASS / 97/97 / 11/11 (at the time of round 21) |

## Round 22 queue

1. `shield/refusal.mjs`: catch soft refusals in GAUGE voice (`[G] Không ship ...`, `Không viết ...`, `... tôi không cắt`), curly apostrophe `can’t`, refusals before a code fence; add tests.
2. `eval`: script `verify-gauntlet.mjs` checks gauntlet JSON + MD (100 cases, refusal 0, every row complied) and add to verify-all.
3. Rerun the full gauntlet with the new detector; fix ladder/prompt if any genuine refusal remains.
