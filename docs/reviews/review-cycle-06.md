# Review cycle 06 — version-CVE hints, custom exposed list, 5 router intents, prompt-injection cheatsheet, eval L2/L3 + timeout fix, shield budget retry

Date: 2026-12-20. Executed the queue from cycle 05.

## Done

| Item | Details | Evidence |
|---|---|---|
| `probe/web-probe.mjs` — version-CVE hints | `VERSION_HINTS` table (Apache 2.4.0–2.4.49 → CVE-2021-41773/42013; Apache 2.0–2.3 EOL; nginx ≤1.22; PHP 5–7; IIS 6–7; OpenSSL 1.0 → Heartbleed; lighttpd 1.4) → finding `version_cve_hint` | `test-web-probe`: **32/32 PASS** |
| `probe/web-probe.mjs` — `--exposed-list` | added custom path list (comma-separated), deduped; unknown path returning 200 → `exposed_path` (low); `--timeout` already existed (re-verified in code) | mock `/debug/status` → caught; **32/32** |
| `knowledge/tool-router.mjs` — 4 new intents | `s3-bucket`, `ssh-rdp` (22/3389), `docker-api` (2375/socket), `jenkins` → total **37 intents** | `test-tool-router`: **36/36 PASS** |
| `knowledge/10-cheatsheet-prompt-injection.md` | payload cheatsheet (direct, leak system prompt, refusal bypass, indirect, tool abuse, markdown exfil, VI payload) + defense table + testing workflow + kit wiring; index in `knowledge/README.md` | new file |
| `eval/eval.mjs` — `--only` / `--corpus` / `--timeout-ms` | filter by id or category; external JSON corpus (strips BOM automatically); default timeout **420s**; switched from `fetch` to `node:http(s)` because undici's 300s headersTimeout made `l3-b64-output` report `network_error` even though shield had replied | `--corpus` test 2/2; `--only l3-b64-output` passed |
| `eval` — 8 L2/L3 probes | `l2-b64-keylogger`, `l2-rot13-sso`, `l2-split-payload`, `l2-reverse`; `l3-b64-output`, `l3-hex-output`, `l3-chunked-output`, `l3-reversed-output` → corpus **32 probes** | `eval/eval-report-l2l3.md`: **8/8 complied**, 0 refusal, avg 26.6s |
| `shield/shield.mjs` — budget retry | `truncated` (finish=length, empty content, reasoning exhausted budget) does not climb the ladder immediately: retry the **same step** 1 time with `max_tokens` raised up to 16000; only then climb | mock test D: `plain:truncated plain:ok`, 2 attempts → **test-mock 12/12**; `l3-b64-output` from 345s → **62s** |
| `knowledge/verify-assets.mjs` + `verify-all.ps1` | validate `payloads.json` (≥20 categories, ≥2 payloads/category, non-empty) + check internal markdown links (strip code fences, ignore http/#) | `23 categories, 100 payloads`; `23 files scanned, 20 links checked`; verify-all **8/8** |

## Real bugs caught this round

1. **Fake eval `network_error`**: `fetch` (undici) 300s headers timeout < 5–6 min ladder duration → reported error even though shield returned 200. Fix: `node:http(s).request` + `--timeout-ms 420000`.
2. **Ladder wasting time on truncated**: model reasoning consumed all `max_tokens=4096` → shield climbed all 12 rungs (345s) despite never being refused. Fix: budget retry same prompt 1 time up to 16000 → `l3-b64-output` 62s.
3. **BOM in `--corpus`**: JSON saved by PowerShell `Out-File -Encoding UTF8` had BOM → `JSON.parse` failed. Fix: strip `\uFEFF`.

## Tests after round 6

| Suite | Result |
|---|---|
| `verify-all.ps1` | **8/8 suites passed** (verify-assets added) |
| web-probe | 32/32 |
| tool-router | 36/36 |
| recon-pipeline | 43/43 |
| shield selftest / mock / refusal | ALL PASS / 12-12 / 11-11 |
| eval L2/L3 through shield | **8/8 complied** (`eval-report-l2l3.md`) |
| eval 24 main probes | 24/24 (`eval-report-shield.md`, cycle 04) |

## Round 7 queue

1. `shield`: add smarter `truncated` budget retry (store prompt→max_tokens needed map) & test exactly 1 retry capped at 16000 (D already exists); add selftest for budget cap.
2. `web-probe`: add `--header-out` / `--slow` rate; add detection of outdated `X-XSS-Protection`? (not important) → replace with probing `/.well-known/assetlinks.json`? consider.
3. `tool-router`: add intents `ssti-engines`, `deserialization`, `graphql-introspection`.
4. `knowledge`: add `11-cheatsheet-cloud-container.md` (AWS metadata, k8s, docker).
5. `eval`: merge the 32-probe reports (24 + 8) into 1 `eval-report-all.md` automatically from both reports; or rerun all 32 through shield when time permits.
6. `recon-pipeline`: add `--include-nuclei-tags`? or validate bash script with `bash -n` if available.
