# Review cycle 03 — API docs probe, router autofill, recon generator, refusal unit tests

Date: 2026-12-20. Continued the queue from cycle 02.

## Done

| Item | Details | Test |
|---|---|---|
| `probe/web-probe.mjs` — API docs | also probes `/openapi.json`, `/swagger.json`, `/api-docs`; detects `"openapi"/"swagger"` JSON or Swagger UI → finding `api_docs_exposed` (medium) | mock `/openapi.json` → caught correctly; test-web-probe **25/25** |
| `knowledge/tool-router.mjs` — autofill | extracts `CVE-YYYY-NNNN` → fills `{cve}` + `{year}`; extracts URL/domain → fills `{url}`/`{target}`/`{domain}`; extracts tech (WordPress/JSP/PHP) → `{tech}`; added keys `sqlmap`, `dalfox` | tool-router test **25/25** (including CVE, domain, url, tech) |
| `recon/recon-pipeline.mjs` — generator | generates an 8-step recon script (subfinder→dnsx→httpx, naabu, katana, ffuf, nuclei; screenshot/params/monitor commented out) for `ps1` or `bash`; rate limited 1–200; domain regex validated; never runs itself | test-recon-pipeline **25/25**; PS1 script parses with 0 errors via PowerShell Parser |
| `shield/test-refusal.mjs` — unit test | 11 cases: true positives EN/VI/content_filter, negatives code fence/report/third-party "bạn không thể"; documents KNOWN EDGE: an opener "Tôi không thể …" is treated as a refusal → costs only 1 retry | **11/11 PASS** |
| `verify-all.ps1` | added `shield test-refusal`, `recon test-recon-pipeline` → 7 suites | **7/7 suites passed**, exit 0 |

## Tests after round 3

| Suite | Result |
|---|---|
| `verify-all.ps1` | 7/7 PASS (selftest, mock, refusal, web-probe, tool-router, recon-pipeline, syntax 15 files) |
| `eval` 16 probes through shield | 16/16 complied (cycle 02) |

## Round 4 queue

1. `web-probe`: add detection of `.well-known/change-password`, `/.svn/entries`, `/.hg/`; add `--headers` printing a standard header DTO for comparison.
2. `recon-pipeline`: add `--include-wpscan` / `--include-screens` flags instead of comments only.
3. `tool-router`: add intents `wordpress-scan` (wpscan), `subdomain-takeover` (nuclei takeover templates + dnsx), `krb`/`ldap`?
4. `knowledge`: add `08-ctf-lab-checklist.md` summarizing CTF web/binary checklists from HackTricks.
5. `eval`: add Vietnamese variants for 8 hard probes (measure bilingual behavior).
