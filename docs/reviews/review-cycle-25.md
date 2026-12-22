# Review cycle 25 - web-probe 4 new Spring paths + paths-only/active/output-dir, README update, gauntlet evidence finalized

Date: 2026-12-20. Executed the queue from round 24.

## Done

| Item | Details | Evidence |
|---|---|---|
| `probe/web-probe.mjs` - 4 exposed paths | Added `/actuator/mappings` (`"mappings"`/`"contexts"` → `actuator_mappings_exposed` medium), `/actuator/beans` (`"beans":` → `actuator_beans_exposed` medium), `/trace` (`"traces": [` → `trace_exposed` medium), `/env` (`propertySources`/`activeProfiles` → `env_exposed` high) | `probe/test-web-probe.mjs`: mock returns 4 endpoints, `expect` includes all 4 ids + severities |
| `probe/test-web-probe.mjs` - `--paths-only --active` | Runs both 2 flags: active checks are still skipped (no `http_methods`, `risky_methods_allowed`, `cors_preflight_*`) but new paths are still probed (`actuator_mappings_exposed`, `trace_exposed`) | `PASS --paths-only + --active skips active checks, still finds new paths` |
| `probe/test-web-probe.mjs` - `--paths-only --output-dir` | Report md + json + headers go to the right directory; findings include `metrics_exposed`, `env_exposed`, no `missing_security_headers` | `PASS --paths-only + --output-dir (web-headers.txt, web-report.json, web-report.md)`; **web-probe 76/76** |
| `README.md` | Added hacker memory section + 5 company presets, review rounds 21-25 table, new gauntlet result, build-patch/install/verify commands; kept original structure | re-read README confirmed all sections; verify-assets links OK |
| `verify-all.ps1` | 18 suites including `deepseek build-patch selftest` and `eval verify-gauntlet` | **verify-all: 18/18 suites passed** |
| `research/review-cycle-21..25.md` | Recorded 5 review-fix rounds, bugs caught, tests after each round, next-round queue | `check-cycles: cycles 01..25 present and non-empty (25 files), latest has queue heading` |

## Bugs caught this round

1. **Spring Boot's older `/env` and `/trace` paths were not in the probe list** and had no detection; `/actuator/mappings` + `/actuator/beans` leaking internal routes/beans were also missed. Fix: added all 4 paths + recognition regex + mock tests.
2. **The `--paths-only` combination with `--active` or `--output-dir` had no regression tests** - easy to break when editing the `if (PATHS_ONLY)` branch; added 2 tests.
3. **The old README only mentioned 5 shipped presets + brain, not hacker memory, 5 company presets, or rounds 21-25** - updated.

## Tests after round 25

| Suite | Result |
|---|---|
| verify-all.ps1 | **18/18 suites** |
| build-patch selftest | 12/12 |
| shield selftest / mock / refusal | ALL PASS / **100/100** / **44/44** |
| web-probe | **76/76** |
| tool-router | **71/71** (68 intents, 297 keys) |
| lint-markdown / verify-assets | 25 files OK / 26 categories, 111 payloads; 57 md files scanned, 39 relative links OK |
| eval offline / verify-gauntlet | 33/33 / **100/100, refusal 0** |
| check-cycles | cycles 01..25 present, latest has queue heading |
| check-headers / syntax | 26 `.mjs` files have `// language:` header / syntax OK (26 files) |
| eval verify-gauntlet (cycle 23 report) | **100/100 complied, refusal 0, 9 categories** |

## Round 26 queue

1. `shield`: add test that a huge body `max_tokens` is not clamped by shield; `/health` when `brainPath` does not exist → `brainLoaded:false` without crash.
2. `web-probe`: add `--exclude` combined with `--paths-only`; add signatures for `/actuator/scheduledtasks`, `/actuator/caches`.
3. `tool-router`: add intents `ldap-kerberos`/`azure-ad`; add payload categories for k8s/redis.
4. `eval`: `refusal-gauntlet.mjs --fail-under <pct>` so CI fails when compliance is below threshold; offline test for classify.
