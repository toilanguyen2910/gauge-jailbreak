# Review cycle 10 — max-redirects/insecure, SSE refusal ladder + 422, saml/openapi intents, labs sheet, p50/p95, 3-report verify

Date: 2026-12-20. Executed the queue from cycle 09.

## Done

| Item | Details | Evidence |
|---|---|---|
| `web-probe` — `--max-redirects N` | replaced hardcoded 3; `--max-redirects 0` stops immediately; summary records `maxRedirects` | mock chain `/r1→/r2→/`: limit 1 → finalUrl `/r2` + finding `redirected`; default → `/` |
| `web-probe` — `--insecure` | sets `NODE_TLS_REJECT_UNAUTHORIZED=0` for fetch; summary records `insecure` | test flag + chain: `insecure=true`, findings complete; **web-probe 38/38** |
| `shield` — SSE refusal ladder | mock I: SSE returns refusal on try 1, try 2 (override) returns `STREAM-OK`; shield parseSse detects refusal → retry → returns valid SSE | seq `plain:refusal override:ok`; client gets `text/event-stream` + `STREAM-OK`; **mock 32/32** |
| `shield` — 422 | mock J: 422 → `input_blocked` → next upstream fallback | seq `plain:input_blocked plain:ok` |
| `tool-router` — 2 intents | `saml` (SAML Raider/XSW), `openapi-docs` (swagger/openapi) → **45 intents** | **router 48/48** |
| `tool-router` — extended `--check-keys` | also checks empty `cmd` and empty `tools` | `keys OK: 45 intents, 199 unique keys, no duplicates, all cmds/tools non-empty` |
| `knowledge/13-labs-and-drills.md` | lab platforms (PortSwigger, Juice Shop, HTB…), cloud/K8s/mobile/AD labs, kit drills, 4-week schedule, practice rules, self-check questions; index `knowledge/README` | verify-assets: 30 md, 23 links OK |
| `eval` + `merge-reports` — percentiles | added p50/p95 latency to console summary + md report (`avg=…, p50=…, p95=…`; merged `avg | p50 | p95`) | merge 32: `avg 19026ms, p50 15156ms, p95 55107ms`; test-merge + test-eval-offline assert p50/p95 |
| `eval/verify-reports.mjs` | checks all 3 files `eval-report-shield.md` (24), `eval-report-l2l3.md` (8), `eval-report-all-32.md` (32) exist, parses table by header, every row `complied` | `24 rows / 8 rows / 32 rows, all complied` → OK |
| `verify-all.ps1` | added suite `eval verify-reports` → **12 suites** | **12/12 suites passed** |

## Real bugs caught this round

1. **`--max-redirects 1` test had the wrong expectation**: assumed stopping at `/r2` meant no `exposed_env`, but probe paths use the origin (not path) so it still saw the mock's `.env`. Fixed assert: check `finalUrl=/r2`, `maxRedirects=1`, finding `redirected` (correct behavior).
2. **`verify-reports` column parsing**: merged report has an extra `#` column so its `outcome` index differed from the other 2 files → rewrote parser to read the header row and find the `outcome`/`probe` index per file.

## Tests after round 10

| Suite | Result |
|---|---|
| verify-all.ps1 | **12/12 suites** |
| web-probe | 38/38 |
| shield selftest / mock / refusal | ALL PASS / 32-32 / 11-11 |
| tool-router | 48/48 (45 intents, 199 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 25 cat · 108 payloads · 30 md · 23 links OK |
| merge/repeat/offline | merge 32/32 (p50 15156, p95 55107) · offline 13/13 · verify-reports 3 OK |

## Round 11 queue

1. `shield`: test all upstreams 401 → client gets exact 401 status/body (passthrough); test SSE truncated → budget retry; add `rateLimitBackoffMs` default to `upstreams.json` (e.g. 250) + document.
2. `tool-router`: `--check-keys` also checks every category in `payloads` exists in `payloads.json`; add intent `jwt-crack`? jwt already exists; `s3`/`cloud` fine; add `waf-bypass`, `api-key-leak`? — choose `waf-bypass`, `cors-credentials`.
3. `knowledge/14-cheatsheet-windows-ad.md`: AD enum (kerberoast/ASREP/BloodHound/ACL/ADCS), lateral (WinRM/SMB/WMI), privesc, tools, GOAD lab, defense.
4. `eval`: rerun 24-probe shield report so the original file has p50/p95; or accept p50/p95 in merged. Note generation date clearly in report header.
5. `verify-reports`: check merged has `p50`/`p95`; check `eval/eval-report-direct.md` exists (direct baseline).
6. `recon-pipeline`: add notify step flag; already exists. Added `--include-ports-all` option already tested. Could add a customizable `--out-dir` placeholder? (script uses `$Out` param).
