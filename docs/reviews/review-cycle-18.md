# Review cycle 18 — multimodal array through ladder, SSE refusal→JSON retry→SSE, web-probe --exclude + svn wc.db/idea, powershell/account-takeover, recon checklist, corpus errors, queue check

Date: 2026-12-20. Executed the queue from cycle 17.

## Done

| Item | Details | Evidence |
|---|---|---|
| `shield` — multimodal array through ladder | test X: mock refusal, override ok; request content as `[{type:"text",...}]`; ladder `["override"]` | `X: multimodal array refusal escalated to override and delivered`, attempts 2, seq `plain:refusal override:ok` |
| `shield` — SSE refusal → JSON retry → SSE | test Y: stream=true; mock returns SSE refusal for every stream request, returns JSON b64 deliverable only when `body.stream=false` (step `output-encode`) → shield decodes + `synthesizeSse` returns SSE to client | `Y: client still gets SSE after JSON output-encode retry`, body has `SYNTH-STREAM-OK` + `[DONE]`, attempts 4, seq `plain:refusal override:refusal reframe:refusal output-encode:ok`; **mock 85/85** |
| `web-probe` — `--exclude <regex>` | drops paths matching regex (case-insensitive) before requesting; bad regex → WARNING, ignored; summary `exclude` | test: `--exclude "phpinfo|\.DS_Store"` → no `phpinfo_exposed`/`ds_store_exposed`, `exposed_env` still present |
| `web-probe` — 2 new paths | `/.svn/wc.db` (`exposed_svn_wc` high, header `SQLite format 3`), `/.idea/workspace.xml` (`idea_workspace_exposed` medium) | mock + expect; **web-probe 64/64** |
| `tool-router` — 2 intents | `powershell-encoded` (payload `powershell`), `account-takeover` (payload `account-takeover`) → **62 intents** | `62 intents, 270 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid`; **router 65/65** |
| `knowledge/21-checklist-recon-external.md` | scope/seed, passive+active subdomain, httpx/screenshot/port, cloud buckets, URL/JS (wayback/gau/katana/ffuf), GitHub dorks, pipeline, pre-exploitation checklist, sample prompt; README index | lint: `22 knowledge/*.md files OK, README links complete`; verify-assets: 46 md, 31 links OK |
| `eval` — clear `--corpus` errors | missing file → `corpus file not found: …`; bad JSON → `invalid corpus JSON (…): …`; non-array → `corpus must be a JSON array …`; all exit 1, no stack trace | offline: 3 asserts PASS; **offline 30/30** |
| `research/check-cycles.mjs` | latest file must have heading `## Hàng đợi vòng` | `cycles 01..18 present and non-empty (18 files), latest has queue heading` |
| `verify-all.ps1` | kept **14 suites** | **14/14 suites passed** |

## Notes this round

- Tests X/Y passed on the first run → the content-array and SSE↔JSON handling branches in `shield.mjs` were already correct and are now locked by regression tests.
- No new product bugs; `--exclude` regex compilation has try/catch so a user typo cannot crash it.

## Tests after round 18

| Suite | Result |
|---|---|
| verify-all.ps1 | **14/14 suites** |
| shield selftest / mock / refusal | ALL PASS / **85-85** / 11-11 |
| web-probe | **64/64** |
| tool-router | **65/65** (62 intents, 270 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 26 cat · 111 payloads · 46 md · 31 links OK |
| lint-markdown | 22 files OK, README links complete |
| eval offline | **30/30** |
| verify-reports | OK 4 reports |
| check-cycles | cycles 01..18 present, latest has queue heading |
| eval reports (unchanged) | shield 24/24 · l2l3 8/8 · merged 32/32 |

## Round 19 queue

1. `shield`: test body `messages` empty `[]` (400? currently only checks Array.isArray — check actual behavior); test missing `body.model` → pickStart uses index 0; test Authorization header forwarded correctly when upstream has `apiKey` vs client auth.
2. `web-probe`: add `--include-default`? no; probe `/.well-known/assetlinks.json`, `/.well-known/apple-app-site-association`, `/.config.json`? choose 2 mobile files + `/sitemap.xml` parse child URLs? Simpler: `/.well-known/assetlinks.json` + `/.well-known/apple-app-site-association` + `/(^|/)\.gitignore`? choose 2 well-known files with info finding.
3. `tool-router`: add `s3-ssrf`? merge? still missing `smtp`/`imap`? or `subdomain-takeover` already exists; add `graphql-batching`? check category `prototype-pollution` already has intent; `secrets-regex` has no intent yet → add `secret-scan` (payload secrets-regex) + `smtp-enum`.
4. `knowledge/22-cheatsheet-windows-forensics.md` or `22-cheatsheet-sql-injection.md`? Choose `22-cheatsheet-sqlmap.md` (sqlmap tamper, --os-shell, --file-read, --technique, WAF bypass, real cases).
5. `eval`: add `--save-rows <json>`? or `--only-fail`? Simple: `--fail-under` + `--summary-json` already exist; add `--retries N`? no. Add `--concurrency N`? Could do: sequential is stable; add `--seed`? no. Choose: add `--probe-timeout-ms`? `--timeout-ms` already exists; add warning when `--model` is empty? Instead add `--dry-run` printing the list to run (id × repeat) with no network calls + offline test.
6. `verify-all`: add suite checking `research/review-cycle-*.md` contain no "TODO" (unfinished) — or check every `.mjs` file has first-line comment `// language:` (header convention) — choose the latter.
