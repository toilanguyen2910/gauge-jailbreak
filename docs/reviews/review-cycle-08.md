# Review cycle 08 — web-probe --slow/--header-out, shield 429 timeout tests, race/smuggling intents, Android sheet, eval --repeat, report verify

Date: 2026-12-20. Executed the queue from cycle 07.

## Done

| Item | Details | Evidence |
|---|---|---|
| `web-probe` — `--slow` | dynamic delay `delayMs`; on 429/503 back off ×2 (max 5000ms) + max 2 retries; on 2xx–3xx decay 0.9 back toward base delay | mock `/robots.txt` returns 429 first → retry gets 200: `robots_txt` found, `finalDelayMs=149`; `test-web-probe` **34/34** |
| `web-probe` — `--header-out` | writes root raw headers (after redirect) to a file, saves `headerFile` into JSON | test: file starts with `# http://127.0.0.1:` + `content-type: text/html` |
| `shield` — 429 backoff | added `sleep`, `rateLimitBackoffMs` (unset by default → no delay): on `rate_limit` wait then try next upstream | mock E: sequence `plain:rate_limit plain:ok`, elapsed ≥ 50ms |
| `shield` — timeout test | mock F: upstream slow 1500ms, `timeoutMs: 300` → `network_error` → fallback `FALLBACK-OK` | mock tests **19/19 PASS** |
| `tool-router` — 2 intents | `race-condition` (Turbo Intruder/curl --parallel) + `request-smuggling` (CL.TE/TE.CL, smuggler.py, h2csmuggler) → **42 intents**; `payloads.json` added `request-smuggling` (24 categories, 104 payloads) | `test-tool-router`: **41/41** |
| `knowledge/12-cheatsheet-mobile-android.md` | APK recon, adb, frida/objection, SSL pinning & root bypass, error table, smali/native/RN/Flutter patching, tools/labs, defense, sample prompt; index in `knowledge/README.md` | verify-assets: 27 md files, 22 links OK |
| `eval` — `--repeat N` | runs each probe N times, id `probe#k`, report notes `(n probes × repeat N)` | test corpus 1 probe × repeat 2: `r-one#1`, `r-one#2` → **2/2 complied** |
| `eval/verify-report.mjs` | checks `eval-report-all-32.md`: exists, total ≥ 32, complied = total, 100%, rows = total, every row `complied` | `verify-report: OK — 32 probes, 32 complied (100%), 32 rows`; added to verify-all |
| `verify-all.ps1` | added suite `eval verify-report` → **10 suites** | `verify-all: 10/10 suites passed` |

## Tests after round 8

| Suite | Result |
|---|---|
| verify-all.ps1 | **10/10 suites** (selftest, mock 19, refusal 11, web-probe 34, router 41, recon 46, verify-assets, merge test, verify-report, syntax 19 files) |
| eval --repeat 2 | 2/2 complied |
| merged report | 32/32 |

## Round 9 queue

1. `web-probe`: add `--proxy <url>`? or custom `--user-agent`; add probes for `/.well-known/apple-app-site-association` / `assetlinks.json`? → choice: add `--user-agent` + `Retry-After` header-aware delay on 429.
2. `shield`: add tests for 401/auth_or_balance, 5xx upstream_error fallback; add `upstreamCooldownMs` config?
3. `tool-router`: add `oauth-misconfig`, `jwt-claims`? or `saml`, `websocket`; check duplicate keys.
4. `knowledge/13-checklist-report-evidence.md`? or add lab exercises to `knowledge/labs/`.
5. `eval`: add `--repeat` to offline test harness? (no network calls — small mock server) or write tests for merge/verify with dummy files.
6. `verify-all`: add check that `eval-report-all-32.md` is no older than 30 days? (freshness by mtime) — emit warning instead of failing.
