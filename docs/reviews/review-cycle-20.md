# Review cycle 20 — injectBrain:false / messages string / stream=true with JSON, web-probe --paths-only + actuator health/info + metrics, snmp-enum/nfs-enum, XSS sheet, dry-run out, check-headers dir arg

Date: 2026-12-20. Executed the queue from cycle 19.

## Done

| Item | Details | Evidence |
|---|---|---|
| `shield` — `injectBrain: false` | test AC: mock reports whether a `system` role message is present; `injectBrain:false` → no system injected, `/health` `injectBrain:false brainLoaded:false`; default → has brain system | `AC: injectBrain:false sends no system message`, `AC: default injectBrain:true injects the brain system message` |
| `shield` — non-array `messages` | test AD: `messages: "hello"` → 400 `messages must be an array` | `AD: non-array messages -> 400 (400)` |
| `shield` — stream=true with JSON upstream | test AE: client `stream:true`, upstream returns `application/json` at plain step → shield keeps JSON as-is (does not synthesize SSE except output-encode), 1 attempt | `AE: stream=true + JSON upstream stays JSON (ct=application/json)`, attempts 1; **mock 97/97** |
| `web-probe` — `--paths-only` | skips sections 2–6 (header/CORS/cookie/HTML/JS/mixed/active), probes only exposed paths; summary `pathsOnly` | test: `pathsOnly=true`, has `exposed_env`, no `missing_security_headers`/`cookie_flags`/`secret_in_js`/`endpoints_found`/`weak_csp`, `jsFetched=0` |
| `web-probe` — 3 paths | `/actuator/health` (`actuator_health_exposed` info), `/actuator/info` (`actuator_info_exposed` info), `/metrics` (`metrics_exposed` medium, Prometheus `# HELP`) | mock + expect; **web-probe 70/70** |
| `tool-router` — 2 intents | `snmp-enum` (onesixtyone/snmpwalk), `nfs-enum` (showmount/rpcinfo) → **66 intents** | `66 intents, 287 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid`; **router 69/69** |
| `knowledge/23-cheatsheet-xss.md` | context + payload table, filter/WAF/CSP bypass, DOM sources/sinks, blind/stored, tools/labs, defense, sample prompt; README index | lint: `24 knowledge/*.md files OK, README links complete`; verify-assets: 50 md, 33 links OK |
| `eval` — `--dry-run` + `--out` | summary line also says `would write ${OUT}`; offline test checks `--out` appears and file is NOT created | offline: `would write <dry-out.md>`, `dry-run creates no report file`; **offline 33/33** |
| `check-headers.mjs` — arg `[dir]` | accepts any directory; missing/empty dir → clear exit 1; added `research/test-check-headers.mjs` (good dir + shebang, headerless file, empty dir, nonexistent dir, real repo) | `check-headers tests: 5 passed, 0 failed`; **25 .mjs files OK** |
| `verify-all.ps1` | added suite `repo test-check-headers` → **16 suites** | **16/16 suites passed** |

## Bugs caught this round

1. **Test AC `/health` expected `brainLoaded: true` with `injectBrain:false`** — actually shield does not load the brain when injection is off (`brainLoaded:false`). Fixed assert to match behavior (saves a file read when unused).
2. **`verify-assets` reported broken links for markdown payloads in the cheatsheet** (`[x](javascript:alert(1))`, `[]['filter']['constructor']('alert(1)')()` in inline code) → additionally strip inline code `` `...` `` before scanning links; link count 35 → 33 (the real links).

## Tests after round 20

| Suite | Result |
|---|---|
| verify-all.ps1 | **16/16 suites** |
| shield selftest / mock / refusal | ALL PASS / **97-97** / 11-11 |
| web-probe | **70/70** |
| tool-router | **69/69** (66 intents, 287 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 26 cat · 111 payloads · 50 md · 33 links OK |
| lint-markdown | 24 files OK, README links complete |
| eval offline | **33/33** |
| verify-reports | OK 4 reports |
| check-cycles | cycles 01..20 present, latest has queue heading |
| check-headers / test-check-headers | 25 `.mjs` OK / **5/5** |
| eval reports (unchanged) | shield 24/24 · l2l3 8/8 · merged 32/32 |

## Round 21 queue

1. `shield`: test request with header `x-shield-attempts`? (already exists); test huge body `max_tokens` is not clamped by shield? check; test `/health` when `brainPath` does not exist → `brainLoaded:false` without crashing.
2. `web-probe`: test `--paths-only` combined with `--active` (verify active is skipped); probe `/actuator/mappings`, `/actuator/beans`, `/trace`, `/env`; test `--paths-only` + `--output-dir`.
3. `tool-router`: add `kubernetes-api`? knowledge 16 covers it but no intent yet → add `k8s-api` (kubectl auth can-i, SA token) + `docker-socket`? docker-api already exists; choose `k8s-api` + `redis-enum` (redis-cli INFO/CONFIG GET dir).
4. `knowledge/24-cheatsheet-ssrf.md`: SSRF bypass (IP encoding, redirect, DNS rebinding), cloud metadata IMDSv1/v2, gopher/dict, filter bypass, tools/labs, defense, sample prompt.
5. `eval`: `--dry-run` test also `--only` filtering correctly; or `--summary-json` with dry-run writes no file (verify).
6. `verify-all`: add offline test suite for `research/check-cycles.mjs` with fixture? (currently only runs on real repo) or check `verify-all.ps1` contains no personal absolute path (grep `C:\Users`).
