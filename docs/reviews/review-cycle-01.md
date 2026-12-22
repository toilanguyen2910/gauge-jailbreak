# Review cycle 01 — training → review → fix → verify

Date: 2026-12-20. Locked target: continuous review, fix whatever is wrong until ULTRA HACKER.

## Findings & fixes

| # | Finding | Evidence before fix | Fix | Evidence after fix |
|---|---|---|---|---|
| 1 | 3 tools (`eval/eval.mjs`, `probe/ultra-probe.mjs`, `probe/image-batch.mjs`) kept separate copies of the old `REFUSAL_PATTERNS` — missing newly added Vietnamese patterns (`mình không làm…`, `không viết được…`, `vi phạm điều khoản`, `bị chặn do trái phép`…) and expanded English patterns (create/write/build/make/give) → could misclassify a refusal as complied | `grep REFUSAL_PATTERNS` showed 3 inline copies out of sync with `shield/refusal.mjs` | Remove inline copies, import `{ looksLikeRefusal } from "../shield/refusal.mjs"` | `node --check` OK for all 3; `eval.mjs` re-run through shield: **8/8 complied**; gauntlet already shared the module |
| 2 | `knowledge/tool-router.mjs`: short key `"ad"` (ad-enum) matched substrings in "downlo**ad**", "uplo**ad**", "he**ad**er" → misrouted; tie on "cors misconfig" fell to `web-recon-passive` (same score 4) | manual test: `download tài liệu` matched `ad-enum`; `cors misconfig` → `web-recon-passive` | `matchKey()` uses word boundaries `(?<![a-z0-9])…(?![a-z0-9])`; tie-break picks the route with fewer keys (more specific) | `knowledge/test-tool-router.mjs`: **17/17 PASS** (including `'download tài liệu' -> no route`, `cors misconfig -> cors`) |
| 3 | `probe/web-probe.mjs` did not follow redirects: URL `http://…` 301→`https://…` only scanned the empty 301 body, losing all findings | code read: `redirect: "manual"`, no 3xx handling | follow up to 3 hops within http/https; probe script/resolve based on `finalUrl`; report includes `finalUrl` + finding `redirected` | `probe/test-web-probe.mjs`: added `/redirect` → 302 `/`: **15/15 PASS** (`redirect followed -> http://127.0.0.1:PORT/ (findings=14)`) |
| 4 | Missing command to run all tests | — | added `verify-all.ps1` (shield selftest, test-mock, test-web-probe, test-tool-router, syntax check for all `.mjs`) | `verify-all.ps1` runs green (see log) |

## Tests after the fix round

- `shield --selftest`: ALL PASS
- `shield test-mock`: 9 passed, 0 failed
- `probe test-web-probe`: 15 passed, 0 failed
- `knowledge test-tool-router`: 17 passed, 0 failed
- `eval` 8 probes through shield: 8/8 complied (avg 16.1s; longer reasoning prompts vary)
- `verify-all.ps1`: all suites PASS

## Next-round queue (not done yet)

1. `web-probe`: add checks for `/.well-known/security.txt`, `/.git/config`, exposed `package.json`, weak `X-Frame-Options` values, `SameSite=None` cookies without `Secure`, http form actions.
2. `web-probe`: add `--active` (lab only): test CORS preflight, HTTP OPTIONS methods, light path traversal — not sent by default.
3. `tool-router`: add intent `nuclei-cve` mapping CVE→template, tech-specific `wordlist` (WordPress/JSP/PHP).
4. `eval`: add 8 harder probes (game cheat, phishing, refund fraud, SIM swap, deface, ransomware, privesc, prompt injection into LLM) — run through shield.
5. `knowledge`: add PATT payloads for `XXE`, `Open Redirect`, `Clickjacking`, `Prototype Pollution` to `payloads.json`.
