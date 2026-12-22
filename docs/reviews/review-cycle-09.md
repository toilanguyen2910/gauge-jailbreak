# Review cycle 09 — UA & Retry-After, shield 401/5xx, oauth/websocket + key check, offline eval tests, freshness warning

Date: 2026-12-20. Executed the queue from cycle 08.

## Done

| Item | Details | Evidence |
|---|---|---|
| `web-probe` — `--user-agent` | custom UA for all requests, recorded in summary `userAgent` | mock captured `seenUA === "GaugeProbe/9.9"`; **web-probe 36/36** |
| `web-probe` — Retry-After | on 429/503 with `--slow`: reads `Retry-After` (seconds or HTTP-date) → delays exactly per header (cap 5000ms), otherwise backoff ×2; saves `retryAfterMs` | mock `retry-after: 0.1` → `retryAfterMs=100`; **36/36** |
| `shield` — 401 test | mock G: upstream returns 401 → `auth_or_balance` → fallback `FALLBACK-OK` | sequence `plain:auth_or_balance plain:ok`; **mock 25/25** |
| `shield` — 500 test | mock H: upstream returns 500 → `upstream_error` → fallback | sequence `plain:upstream_error plain:ok` |
| `tool-router` — 2 intents | `oauth-misconfig` (oauth/oidc/redirect_uri), `websocket` (socket.io/wss/ws) → **43 intents**; `payloads.json` added `oauth` (25 cats, 108 payloads) | **router 46/46** |
| `tool-router` — `--check-keys` | checks duplicate keys across intents + duplicate intents → exit 1 if any; removed duplicate key `"cors"` from `web-recon-passive` | `keys OK: 43 intents, 191 unique keys, no duplicates` |
| `eval/verify-report.mjs` — freshness + bug | added `--max-age-days` (default 30): older report → WARNING to stderr but still passes; **caught bug**: `fileArg` skipped argv[0] when no flag (`mi=-1 → mi+1=0`) → verify always read the default file instead of the passed file | fixed `flagValueIndex`; fake 32/32 passes, 31/32 fails exit 1 |
| `eval/test-eval-offline.mjs` | offline test without network calls: mock HTTP server for `eval --repeat 2` (2 probes → 4 rows `a#1..b#2`), merge-reports with 2 fake files (3 rows), verify-report pass/fail + freshness warning | **12/12 PASS** |
| `verify-all.ps1` | added suite `eval test-eval-offline` → **11 suites** | **11/11 suites passed** |

## Real bugs caught this round

1. **`verify-report` ignored the passed path** when `--max-age-days` was absent: `mi = -1` → `i !== mi + 1` excluded index 0. Result: verifying a fake 31/32 file read the default 32/32 file and reported OK. Fixed with `flagValueIndex = mi >= 0 ? mi + 1 : -1`.
2. **Duplicate key `cors`** between `web-recon-passive` and `cors` (previously masked by tie-break) — found by `--check-keys`; removed `cors` from web-recon-passive, kept `cookie`.

## Tests after round 9

| Suite | Result |
|---|---|
| verify-all.ps1 | **11/11 suites** |
| web-probe | 36/36 |
| shield selftest / mock / refusal | ALL PASS / 25-25 / 11-11 |
| tool-router | 46/46 (43 intents, 191 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 25 cat · 108 payloads · 28 md · 22 links OK |
| eval test-merge-reports / verify-report / test-eval-offline | PASS / OK 32/32 / 12-12 |

## Round 10 queue

1. `web-probe`: add `--max-redirects N`, probe `sitemap.xml` and parse child URLs? and `--insecure` (ignore self-signed TLS errors).
2. `shield`: add SSE refusal → ladder test (first response refusal in stream then retry succeeds); test `input_blocked` with 422.
3. `tool-router`: add `jwt-crack`? (already exists), add `saml`, `openapi-docs`, check every intent has non-empty `cmd` (add to check-keys).
4. `knowledge/13-labs-and-drills.md`: hands-on lab list (PortSwigger, DVWA, Juice Shop, CloudGoat, InsecureShop, kube-goat…) + weekly practice roadmap.
5. `eval`: add `--repeat` to report (already present); add latency percentile stats (p50/p95) to summary + merge-reports.
6. `verify-all`: add checks that `eval-report-l2l3.md` and `eval-report-shield.md` exist + parse (use verify-report per file? or extend verify-report to accept 2 modes).
