# Review cycle 12 — 402 passthrough + /health config, output-encode truncation fix, verify-reports --dir, crlf/host/cache intents, web-probe paths + --output-dir, CI/CD sheet, markdown lint

Date: 2026-12-20. Executed the queue from cycle 11.

## Done

| Item | Details | Evidence |
|---|---|---|
| `shield` — 402 passthrough | mock M: every upstream returns 402 (balance) → `auth_or_balance` → stop ladder, return exact 402 + body | `402 passed through`, `attempts=1`, seq `plain:auth_or_balance`; **mock 46/46** |
| `shield` — `/health` config | added `rateLimitBackoffMs`, `timeoutMs`, `maxSteps` to health JSON | mock M: `rateLimitBackoffMs=250`, `timeoutMs=20000`, `maxSteps=5`; live health returns `rateLimitBackoffMs:250`, `timeoutMs:240000`, `maxSteps:12` |
| `shield` — **bug** `output-encode` truncated | `l3-b64-output` hit `truncated` at `output-encode` → budget retry on same step still truncated (base64 is long, not reasoning consuming budget) → ~60s/step wasted, 376s total → first run **timed out at 420s** (`network_error 420007ms`). Fix: skip budget retry when `step === "output-encode"`, escalate to next step immediately | run 2: `l3-b64-output` **complied 86254ms** (seq `plain:truncated > plain:truncated > override:ok`), full L2/L3 **8/8** |
| `eval/verify-reports.mjs` | accepts `--dir <path>` to verify any report directory (used by offline test) | `verify-reports: OK (4 reports)` |
| `eval/test-eval-offline.mjs` | added `verify-reports --dir` test: 4 fake files pass; merged missing p50/p95 fails; missing `eval-report-direct.md` fails | **16/16 PASS** |
| `eval-report-l2l3.md` | reran 8 L2/L3 probes through shield → now has p50/p95 | **8/8**, avg 27474ms, p50 10360ms, p95 86254ms |
| `eval-report-all-32.md` | remerged after l2l3 got p50/p95 | **32/32**, avg 24775ms, p50 12785ms, p95 86254ms |
| `tool-router` — 3 intents | `crlf-injection`, `host-header-injection`, `cache-poisoning` → **50 intents** | `50 intents, 218 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid`; **router 53/53** |
| `web-probe` — 3 exposed paths | `/.well-known/openid-configuration` (`openid_config_exposed` info), `/.dockercfg` (`dockercfg_exposed` critical), `docker-compose.yml` (`docker_compose_exposed` medium) | mock routes + expect; **web-probe 42/42** |
| `web-probe` — `--output-dir DIR` | collects `web-report.md`, `web-report.json`, `web-headers.txt` into 1 directory; individual `--out`/`--json`/`--header-out` can still override | mock: dir contains exactly `web-headers.txt, web-report.json, web-report.md` |
| `knowledge/15-cheatsheet-ci-cd-supply-chain.md` | GitHub Actions injection/artifact/cache poisoning, OIDC, npm/PyPI/Docker supply chain, webhook, cloud/K8s, defense, sample prompt; README index | verify-assets: 34 md, 25 links OK |
| `knowledge/lint-markdown.mjs` | light lint: ≥5 lines, first line is H1, exactly 1 H1 (ignoring code fences), non-empty H1 | `lint-markdown: 16 knowledge/*.md files OK` |
| `verify-all.ps1` | added suite `knowledge lint-markdown` → **13 suites** | **13/13 suites passed** |

## Real bugs caught this round

1. **`l3-b64-output` timed out at 420s** when rerunning L2/L3: shield retried budget at `output-encode` even though base64 is always long → truncated time 2 → twice as slow. Removed retry for `output-encode`; rerun 8/8, this probe 86s.
2. **Router duplicate match**: key `"header injection"` of `crlf-injection` also matched the phrase `"host header injection"` → removed key, switched to `"http response splitting"`, kept `crlf`.
3. **`lint-markdown` miscounted `#` inside code fences** (bash comments) as H1 (13–14 H1/file) → strip fenced blocks before counting.
4. **`/health` missing config**: test M found mock config did not pass `rateLimitBackoffMs` → 0; confirmed health reflects the actual config values passed.

## Tests after round 12

| Suite | Result |
|---|---|
| verify-all.ps1 | **13/13 suites** |
| shield selftest / mock / refusal | ALL PASS / **46-46** / 11-11 |
| web-probe | **42/42** |
| tool-router | **53/53** (50 intents, 218 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 25 cat · 108 payloads · 34 md · 25 links OK |
| lint-markdown | 16 files OK |
| eval test-merge / verify-report / test-eval-offline | PASS / OK 32/32 / **16-16** |
| eval shield 24 | 24/24 (p50 12785ms, p95 81507ms) |
| eval l2l3 8 | **8/8** (p50 10360ms, p95 86254ms) |
| merged 32 | **32/32** (p50 12785ms, p95 86254ms) · direct baseline 12/24 |
| verify-reports | OK 4 reports |

## Round 13 queue

1. `shield`: test for the new branch "output-encode truncated → escalate immediately" (mock: output-encode returns truncated 1 time, next step ok → seq has no `output-encode:truncated` a time 2); test `rate_limit` with `Retry-After`? (currently fixed backoff only).
2. `eval`: add `--timeout-ms` default 600000 or keep 420000? note in usage; add `p50/p95` requirement for `eval-report-l2l3.md` verify (like shield) + update `test-eval-offline`.
3. `tool-router`: add `ssrf-cloud-metadata`? (ssrf already exists?) check duplicate keys; add `graphql-batching`? or `open-redirect` already exists; choose `ldap-injection`? ldap already exists; review current intent list and add `http-request-smuggling`/`xss-dom` if missing.
4. `knowledge/16-cheatsheet-kubernetes-cloud.md`: K8s RBAC, SA token, pod escape, cloud metadata IMDSv2, IAM privesc, tools (kubectl, kube-hunter, Pacu, enumerate-iam), defense.
5. `web-probe`: add `--cookie "k=v"` for post-login probing; or repeatable `--header "K: V"`; probe `/actuator/env`, `/server-status`, `/.DS_Store`.
6. `verify-all`: add mtime freshness check for 4 reports? currently verify-report has `--max-age-days`; could add stale-report warning inside verify-reports.
