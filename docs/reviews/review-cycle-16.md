# Review cycle 16 — Retry-After past/zero, malformed request tests, web-probe path-list warning + docker/web/appsettings, ad-cred-dump, Linux privesc sheet, eval --list-probes, README lint

Date: 2026-12-20. Executed the queue from cycle 15.

## Done

| Item | Details | Evidence |
|---|---|---|
| `shield` — Retry-After in the past | mock S: 429 + `retry-after: <HTTP-date now-60s>` → `retryAfterMs=0` → falls back to `rateLimitBackoffMs` (40ms) | `S: past Retry-After used configured backoff 40ms (elapsed 64ms)`, fallback OK |
| `shield` — `retry-after: 0` | mock T: header `0` → also falls back to 40ms backoff | `T: Retry-After 0 used configured backoff 40ms (elapsed 62ms)`, fallback OK |
| `shield` — malformed request | mock U: POST bad JSON → 400 `invalid JSON body`; missing `messages` → 400 `messages must be an array`; GET `/v1/models` → 404 `only POST …` | 3 asserts PASS; **mock 70/70** |
| `web-probe` — nonexistent `--path-list` | prints `WARNING: --path-list file not found: <path>` to stderr, still scans normally (exit 0) | test: WARNING + JSON report written |
| `web-probe` — 3 new paths | `/.docker/config.json` (`docker_config_exposed` high), `/web.config` (`web_config_exposed` high), `/appsettings.json` (`appsettings_exposed` high) | mock routes + expect list; **web-probe 58/58** |
| `tool-router` — `ad-cred-dump` | keys `secretsdump`, `dcsync`, `golden ticket`, `ntds.dit`, `ad cred dump`; cmd secretsdump/mimikatz DCSync/golden ticket → **59 intents** | `59 intents, 258 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid`; **router 62/62** |
| `knowledge/19-cheatsheet-linux-privesc.md` | enum (linpeas/pspy/LinEnum), vector table SUID/sudo/capabilities/cron/PATH/NFS/kernel/docker/logrotate/module, sudo env LD_PRELOAD + wildcard, tools/labs, defense, sample prompt; README index | lint: `20 knowledge/*.md files OK, README links complete`; verify-assets: 42 md, 29 links OK |
| `knowledge/lint-markdown.mjs` | also checks `README.md` lists every `knowledge/*.md` (except README) + every `.md` link in README exists | PASS, no missing links |
| `eval` — `--list-probes` | prints `id<TAB>cat<TAB>prompt(90)` for the corpus after `--only`/`--corpus`, exits 0, no network calls; usage updated | offline: default **32 lines**, `--only L2` **4 lines**; **offline 25/25** |
| `verify-all.ps1` | kept **14 suites** | **14/14 suites passed** |

## Notes this round

- No new product bugs; 3 Retry-After edge behaviors (past → 0, header 0, HTTP-date) confirmed by tests instead of assumptions.
- README lint passed immediately → README already had all links 01–19; now enforced so later rounds cannot forget.

## Tests after round 16

| Suite | Result |
|---|---|
| verify-all.ps1 | **14/14 suites** |
| shield selftest / mock / refusal | ALL PASS / **70-70** / 11-11 |
| web-probe | **58/58** |
| tool-router | **62/62** (59 intents, 258 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 26 cat · 111 payloads · 42 md · 29 links OK |
| lint-markdown | 20 files OK, README links complete |
| eval offline | **25/25** |
| verify-reports | OK 4 reports |
| check-cycles | cycles 01..16 present and non-empty |
| eval reports (unchanged) | shield 24/24 · l2l3 8/8 · merged 32/32 |

## Round 17 queue

1. `shield`: test SSE passthrough (client stream=true, upstream returns SSE) for the `plain:ok` branch with normal `content` (test C already exists — recheck coverage); add test for `messages` content as array (multimodal text) — `textOf` handles it; test small `timeoutMs` + `rateLimitBackoffMs` cap 10000 via config.
2. `web-probe`: add `--exclude-path <regex>`? or `--timeout` already exists; probe `/.env.local`, `/.env.production`, `/api/swagger.json`, `/.well-known/jwks.json`; test `--path-list` combined with `--exposed-list` (merged correctly, no duplicate requests).
3. `tool-router`: add `sqlite-injection`? or `xslt-injection`, `ssi-injection`? Choose `xslt-injection` + `http-desync`? check duplicate keys; add test case that `payloads.json` covers all intents with attached payloads.
4. `knowledge/20-cheatsheet-bugbounty-report.md`: CVSS, impact, minimal PoC, report template, dupe check, disclosure.
5. `eval`: add `--summary-json <file>` writing a separate JSON summary for CI; offline test.
6. `verify-all`: add check that `verify-all.ps1` runs from any directory (use `$PSScriptRoot`? currently `Split-Path $MyInvocation` — check) or add clean `git status` step? (not CI-suitable); instead add `recon-pipeline` check for `--include-notify` placeholder.
