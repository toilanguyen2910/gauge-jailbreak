# Review cycle 13 — output-encode escalate test, l2l3 p50 verify, xxe/clickjacking/prototype-pollution intents, K8s/cloud sheet, web-probe --header/--cookie + 3 paths, report freshness

Date: 2026-12-20. Executed the queue from cycle 12.

## Done

| Item | Details | Evidence |
|---|---|---|
| `shield` — test N output-encode truncate | mock returns refusal for plain/override/reframe, `truncated` (reasoning + finish=length) when it sees the `tagged b64` marker of step `output-encode`, and `ESCALATED-OK` at step `neutral-en`; custom ladder `["override","reframe","output-encode","neutral-en"]` | seq `plain:refusal override:refusal reframe:refusal output-encode:truncated neutral-en:ok`; `output-encode` called only **1 time** (no budget retry); **mock 50/50** |
| `eval/verify-reports.mjs` — l2l3 p50 | requires `p50=\d+ms, p95=\d+ms` for `eval-report-l2l3.md` | `eval-report-l2l3.md: 8 rows, all complied, p50/p95 present` |
| `eval/verify-reports.mjs` — freshness | added `--max-age-days N` (default 30): older file → `WARNING — <file> is X days old` to stderr, still passes | offline test: set mtime 45 days ago → WARNING + exit 0 |
| `eval/test-eval-offline.mjs` | added tests: l2l3 missing p50/p95 fails; stale report warns but passes; fake l2l3 includes p50/p95 line | **18/18 PASS** |
| `tool-router` — 3 intents | `xxe` (payload `xxe`), `clickjacking` (payload `clickjacking`), `prototype-pollution` (payload `prototype-pollution`) → **53 intents** | `53 intents, 230 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid`; **router 56/56** |
| `web-probe` — `--header "K: V"` (repeatable) | parses every `--header`, lowercases on override; merged into every request in `get()`; summary `customHeaderNames` | mock saw `x-test: abc`, `x-two: 2` |
| `web-probe` — `--cookie "a=b; c=d"` | sets `cookie` header on every request; summary `cookieSet` | mock saw `cookie: sid=xyz`; **web-probe 46/46** |
| `web-probe` — 3 exposed paths | `/actuator/env` (`actuator_env_exposed` high), `/server-status` (`server_status_exposed` medium), `/.DS_Store` (`ds_store_exposed` low, magic `Bud1`) | mock routes + expect list |
| `knowledge/16-cheatsheet-kubernetes-cloud.md` | SA token/RBAC enum, container escape (privileged/hostPath/docker.sock/hostPID/cgroup), metadata IMDSv1+v2/GCP/Azure, IAM privesc AWS, tools, defense, sample prompt; README index | verify-assets: 36 md, 26 links OK |
| `knowledge/lint-markdown.mjs` | run on 17 files | `17 knowledge/*.md files OK` |
| `verify-all.ps1` | kept **13 suites** | **13/13 suites passed** |

## Bugs caught this round

1. **`test-eval-offline.mjs` duplicate declaration of `const old`** (already present in the `verify-report` freshness test) → SyntaxError, offline suite died on load. Renamed to `oldReport`.
2. **Router intent check**: 3 categories in `payloads.json` had no matching intents (`xxe`, `clickjacking`, `prototype-pollution`) → added them; no duplicate keys introduced (230 unique keys).

## Tests after round 13

| Suite | Result |
|---|---|
| verify-all.ps1 | **13/13 suites** |
| shield selftest / mock / refusal | ALL PASS / **50-50** / 11-11 |
| web-probe | **46/46** |
| tool-router | **56/56** (53 intents, 230 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 25 cat · 108 payloads · 36 md · 26 links OK |
| lint-markdown | 17 files OK |
| eval offline | **18/18** |
| verify-reports | OK 4 reports (shield 24, l2l3 8, all-32 32 with p50/p95; direct 12/24) |
| eval reports (unchanged this round) | shield 24/24 · l2l3 8/8 · merged 32/32 (p50 12785ms, p95 86254ms) |

## Round 14 queue

1. `shield`: test `rate_limit` + `Retry-After` header from upstream (currently fixed `rateLimitBackoffMs` backoff); add `maxSteps` actually truncating the ladder (test config `maxSteps: 2` → only plain + override).
2. `eval`: document `--timeout-ms` default in usage/help; add `--p50`? not needed — add `p50/p95` columns to `eval-report-direct.md` for consistency? (rerunning direct costs 24 probes ~a few minutes; could just merge/verify). Consider `--only-flaky`? instead add warning when `p95 > 2 × timeout` or latency > 300s.
3. `tool-router`: add `mass-assignment`, `command-injection`, `csrf`? (csrf has no payload cat yet → add payload category `csrf` to payloads.json + intent).
4. `knowledge/17-cheatsheet-mobile-ios.md`: iOS recon (class-dump, frida, objection, SSL pinning bypass), or `17-methodology-web-checklist.md` summarizing workflow. Choose `17-cheatsheet-mobile-ios.md`.
5. `web-probe`: add `--basic-auth user:pass` or `--bearer <token>` for post-auth probing; probe `/.git/logs/HEAD`, `/phpinfo.php`, `/.vscode/settings.json`?
6. `verify-all`: add check that `research/review-cycle-*.md` exist consecutively (01..13) and are non-empty; or check `README.md` lists all knowledge files.
