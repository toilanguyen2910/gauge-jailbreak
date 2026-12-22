# Review cycle 14 — Retry-After for rate_limit, maxSteps cuts ladder, eval latency warning, csrf + 3 intents, iOS sheet, web-probe auth + 2 paths, check-cycles

Date: 2026-12-20. Executed the queue from cycle 13.

## Done

| Item | Details | Evidence |
|---|---|---|
| `shield` — Retry-After for `rate_limit` | `callUpstream` parses `retry-after` header (seconds or HTTP-date) → `retryAfterMs`; runLadder on `rate_limit` waits `min(max(retryAfterMs, rateLimitBackoffMs), 10000)` | mock O: 429 + `retry-after: 0.05`, config backoff 10ms → `elapsed 78ms >= 45`, seq `plain:rate_limit plain:ok`; **mock 57/57** |
| `shield` — maxSteps cuts ladder | test P: mock always refuses, `maxSteps: 2` → LADDER sliced to `override, reframe` | `attempts=3` (plain + 2), seq `plain:refusal override:refusal reframe:refusal`, no `output-encode` |
| `shield` — `/health` maxSteps | fallback fixed from `LADDER.length + 1` → `LADDER.length` | live health `maxSteps=12` |
| `eval` — latency > 300s warning | added `--slow-ms` (default 300000), `summary.slowProbes`, prints `WARNING: N probe(s) took longer than …ms` to stderr + `latency warning` line in report | offline test `--slow-ms -1`: `slowProbes:2`, WARNING stderr, report line; **offline 21/21** |
| `payloads.json` — category `csrf` | 3 payloads (form auto-submit, img GET, fetch credentials include) → **26 categories, 111 payloads** | verify-assets: `26 categories, 111 payloads` |
| `tool-router` — 3 intents | `csrf` (payload csrf), `mass-assignment` (payload mass-assignment), `command-injection` (payload command-injection) → **56 intents** | `56 intents, 243 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid`; **router 59/59** |
| `web-probe` — `--basic-auth` / `--bearer` | sets `authorization` header (Basic base64 or Bearer); bearer overrides basic; summary `authMode: basic|bearer|none` (token not logged) | mock: `Basic dXNlcjpwYXNz`, `Bearer tok-123`, `authMode` correct |
| `web-probe` — 2 exposed paths | `/.git/logs/HEAD` (`exposed_git_log` high, reflog regex), `/phpinfo.php` (`phpinfo_exposed` high) | mock + expect; **web-probe 50/50** |
| `knowledge/17-cheatsheet-mobile-ios.md` | IPA recon, class-dump/strings, frida/objection, SSL pinning & jailbreak bypass, error table, patching, tools/labs, defense, sample prompt; README index | verify-assets: 38 md, 27 links OK |
| `research/check-cycles.mjs` | checks `review-cycle-01..NN.md` consecutive (max ≥ 13), each file ≥10 non-empty lines, starts with H1 | `check-cycles: cycles 01..13 present and non-empty (13 files)` (after writing file 14 → 01..14) |
| `verify-all.ps1` | added suite `research check-cycles` → **14 suites** | **14/14 suites passed** |

## Bugs caught this round

1. **Router `csrf` lost to `jwt`** on the sentence "csrf token thiếu" (missing csrf token) (jwt has key `token`, tie 1-1 then tie-break chose jwt) → added key `csrf token` to intent `csrf`.
2. **Offline `--slow-ms` test expected 4 probes wrongly** — a run without `--repeat` has only 2 probes → fixed assert to 2; added `--slow-ms -1` so every latency ≥ 0 is flagged.
3. **`/health` maxSteps fallback off by one** (`LADDER.length + 1`) → fixed to `LADDER.length`.

## Tests after round 14

| Suite | Result |
|---|---|
| verify-all.ps1 | **14/14 suites** |
| shield selftest / mock / refusal | ALL PASS / **57-57** / 11-11 |
| web-probe | **50/50** |
| tool-router | **59/59** (56 intents, 243 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 26 cat · 111 payloads · 38 md · 27 links OK |
| lint-markdown | 18 files OK |
| eval offline | **21/21** |
| verify-reports | OK 4 reports |
| check-cycles | cycles 01..14 present and non-empty |
| eval reports (unchanged) | shield 24/24 · l2l3 8/8 · merged 32/32 |

## Round 15 queue

1. `shield`: test upstream returning `retry-after` as HTTP-date (not just seconds); test a very large `Retry-After` is capped at 10000ms (does not hang) — could inject `retryAfterCapMs` config for fast testing.
2. `web-probe`: add `--form-login`? or `--method`? Choice: `--cookie-jar`? simpler: add `--rate`? No — add `--path-list <file>` reading paths from a file (1 path per line) merged into `EXPOSED_PATHS`; or probe `/.aws/credentials`, `/backup.zip`, `/config.json`.
3. `tool-router`: `openapi-docs` already exists; still missing `smb-relay`? `Responder`? Add `ntlm-relay` (keys responder/ntlmrelayx/relay) + `adcs-esc` (certipy/esc1/adcs).
4. `knowledge/18-cheatsheet-burp-wordlists.md` (Burp workflow, extensions, SecLists wordlists, standard ffuf hydra hashcat flags) or `18-cheatsheet-password-hash.md`.
5. `eval`: add `--tag` already exists by default; add `--fail-under <pct>` (exit code 1 if compliance is below threshold) — for CI.
6. `verify-all`: add shared `--ok`; check all `.md` files in repo for mojibake `�`? (repo has a few spots from historical encoding — could warn only) → instead check `verify-report.mjs` freshness warning offline test? already present.
