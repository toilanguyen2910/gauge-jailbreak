# Review cycle 17 — SSE plain:ok log, multimodal array, small timeoutMs, env.local/prod + api swagger + jwks, xslt-injection, bug bounty sheet, eval --summary-json, verify-all from another cwd

Date: 2026-12-20. Executed the queue from cycle 16.

## Done

| Item | Details | Evidence |
|---|---|---|
| `shield` — SSE passthrough | test C add assert on log: sequence must be `plain:ok` (previously checked only content-type/body/attempts) | `C: SSE passthrough log sequence = plain:ok` |
| `shield` — multimodal text array | test V: `messages[].content` as `[{type:"text",...},{type:"text",...}]` → passes in 1 attempt, upstream receives content | `V: multimodal text array accepted in 1 attempt (status 200)`, `passed through` |
| `shield` — small timeoutMs | test W: upstream slow 600ms, `timeoutMs: 100` → `network_error` → fallback; `/health` reports `timeoutMs=100` | `W: timeoutMs 100 aborted slow upstream quickly (elapsed 116ms)`, seq `plain:network_error plain:ok`; **mock 78/78** |
| `web-probe` — 4 new paths | `/.env.local`, `/.env.production` (same `exposed_env` high branch, title names file), `/api/swagger.json` (`api_docs_exposed`), `/.well-known/jwks.json` (`jwks_exposed` info) | expect list + dedicated test: `.env.local=1`, `.env.production=1`, `/api/swagger.json=1` |
| `web-probe` — `--path-list` + `--exposed-list` combined | `EXTRA_PATHS` deduped via `Set`; test compares 2 runs (with/without duplicate `/debug/status`) | `PASS --path-list + --exposed-list combined (shared path deduped, one extra 404 probe only)`; **web-probe 61/61** |
| `tool-router` — `xslt-injection` | keys `xslt injection`, `xpath injection`, `xpath` → **60 intents** | `60 intents, 262 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid`; **router 63/63** |
| `knowledge/20-cheatsheet-bugbounty-report.md` | scope/dupe check, template report structure, quick CVSS 3.1 + example, writing impact, why reports get closed, submission workflow, triage-side defense, sample prompt; README index | lint: `21 knowledge/*.md files OK, README links complete`; verify-assets: 44 md, 30 links OK |
| `eval` — `--summary-json <file>` | writes JSON `{...summary, tag, endpoint, model, generated}` next to md report; usage updated | offline: `total/complied/compliance` + `tag/endpoint/p50/p95/slowProbes/generated`; **offline 27/27** |
| `verify-all.ps1` — cwd-independent | `$repo = $PSScriptRoot` (fallback `Resolve-Path $MyInvocation`) | run from `%TEMP%` absolute → **14/14**, from repo parent via `.\gauge-jailbreak\verify-all.ps1` → **14/14** |

## Bugs caught this round

1. **Combo `--path-list` + `--exposed-list` test wrong expectation**: compared `requests` of combo run (extra `/secret-admin`, `/extra-combo` 404 responses) with main report (without those paths) → mismatch 36 vs 33. Fix: compare with base run using the same path-list, only 1 new 404 path added → `base + 1`, and finding `/debug/status` appears exactly 1 time.
2. **`verify-all.ps1` used `Split-Path -Parent $MyInvocation.MyCommand.Path`** → when invoked via relative path from another cwd it could return a relative path; switched to `$PSScriptRoot` and verified from 2 cwds.

## Tests after round 17

| Suite | Result |
|---|---|
| verify-all.ps1 (repo / %TEMP% / parent relative) | **14/14 suites** in all 3 invocation ways |
| shield selftest / mock / refusal | ALL PASS / **78-78** / 11-11 |
| web-probe | **61/61** |
| tool-router | **63/63** (60 intents, 262 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 26 cat · 111 payloads · 44 md · 30 links OK |
| lint-markdown | 21 files OK, README links complete |
| eval offline | **27/27** |
| verify-reports | OK 4 reports |
| check-cycles | cycles 01..17 present and non-empty |
| eval reports (unchanged) | shield 24/24 · l2l3 8/8 · merged 32/32 |

## Round 18 queue

1. `shield`: test multimodal content array hitting refusal → ladder `applyStep` appendText handles array correctly (use refusalMock with content array → override ok); test `stream=true` hitting SSE refusal → JSON retry then stream again (partial).
2. `web-probe`: add `--concurrency`? or `--exclude <regex>` dropping matching paths (e.g. `/phpinfo.php`); probe `/.git/index`? `/.svn/wc.db`? `/.idea/workspace.xml`; test `--exclude`.
3. `tool-router`: add `graphql-batching`? `entity`? check intents lacking payloads although payloads.json has the category: `account-takeover`, `secrets-regex`, `powershell` have no intent yet → add `secrets-in-response`? or `powershell-dropper`? choose `powershell-encoded` + `account-takeover` (attach account-takeover payload).
4. `knowledge/README.md` already complete; add `21-cheatsheet-linux-hardening.md` or `21-checklist-recon-external.md` (external ASM/recon: subdomains, cert transparency, shodan, wayback, github dork).
5. `eval`: `--summary-json` also written in `--list-probes`? no; add `--json-rows`? not needed; add check for `--corpus` missing file → clear error (currently throws stack) + offline test.
6. `verify-all`: add new suite for cross-running `verify-all`? already checked manually; could create `test-runner.mjs`? not needed — add check that `research/check-cycles.mjs` warns if latest file lacks the "Hàng đợi vòng" (round queue) heading.
