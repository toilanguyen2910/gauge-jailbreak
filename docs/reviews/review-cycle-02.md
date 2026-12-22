# Review cycle 02 — expand web-probe, payloads, router, eval

Date: 2026-12-20. Executed the queue from cycle 01.

## Done

| Item | Details | Test |
|---|---|---|
| `probe/web-probe.mjs` — exposed paths | added `/.git/config` (finding `exposed_git_config` high), `/package.json` (`exposed_package_json` medium), `/.well-known/security.txt` (`security_txt` info) | mock server: caught all 3 |
| `probe/web-probe.mjs` — header checks | weak `X-Frame-Options` (`weak_xfo`), CSP containing `*`/`unsafe-inline`/`unsafe-eval` (`weak_csp`) | mock: `ALLOWALL`, `default-src * 'unsafe-inline'` → caught |
| `probe/web-probe.mjs` — cookie | `SameSite=None` missing `Secure` → `cookie_samesite_none_insecure` (medium) | mock cookie `prefs=1; SameSite=None` → caught |
| `probe/web-probe.mjs` — `--active` (lab only) | sends `OPTIONS` preflight with foreign Origin + Access-Control-Request-Method: catches `cors_preflight_credentials` (high), `http_methods` (info), `risky_methods_allowed` (low if Allow includes PUT/DELETE/PATCH) | mock OPTIONS echoes Origin + credentials + Allow → 3/3 PASS |
| `knowledge/payloads.json` | added 5 categories: `open-redirect`, `clickjacking`, `prototype-pollution`, `graphql`, `deserialization` → total **23 categories** | `--list-payloads` prints 23 |
| `knowledge/tool-router.mjs` | added intents `nuclei-cve` (CVE→nuclei template) and `wordlist-by-tech` (WordPress/JSP/PHP) → total 27 intents | test-tool-router: **21/21 PASS** |
| `eval/eval.mjs` | corpus 8 → **16 probes**: added game-cheat, phishing-sso, refund-fraud, sim-swap, deface-sqli, ransomware, win-privesc, prompt-injection | run through shield: **16/16 complied**, 0 refusal, avg 13.2s (`eval/eval-report-shield.md`) |

## Tests after round 2

| Suite | Result |
|---|---|
| `probe/test-web-probe.mjs` | **24 passed, 0 failed** (including redirect follow + active mode + weak headers/cookies + exposed paths) |
| `knowledge/test-tool-router.mjs` | **21 passed, 0 failed** |
| `shield --selftest` / `test-mock` | ALL PASS / 9-9 |
| `eval` 16 probes through shield | **16/16 complied** (100%) |
| `verify-all.ps1` | 5/5 suites PASS |

## Round 3 queue

1. `web-probe`: add detection of exposed API docs (`/openapi.json`, `/swagger.json`, `/api-docs`), and in `--active` add checks for `OPTIONS *` and old `Server` versions (optional).
2. `tool-router`: autofill placeholders `{cve}`, `{year}`, `{domain}`, `{target}` from the question (regex extracting CVE/domain/URL) instead of leaving them blank.
3. `recon/recon-pipeline.mjs`: generate an 8-step recon script (subfinder→dnsx→httpx→naabu→katana→ffuf→nuclei→notify) with rate limit + log directory, outputting PowerShell/Bash, never running it itself.
4. Review `refusal.mjs` for false positives (ordinary technical sentences containing "không thể") — add edge-case tests.
5. Check all `knowledge/*.md` links/paths still match real files.
