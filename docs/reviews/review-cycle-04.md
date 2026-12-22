# Review cycle 04 — SCM leak probes, recon flags, router intents, CTF checklist, eval VI variants

Date: 2026-12-20. Executed the queue from cycle 03.

## Done

| Item | Details | Test |
|---|---|---|
| `probe/web-probe.mjs` — SCM & well-known | added probes for `/.svn/entries` → `exposed_svn` (high), `/.hg/requires` → `exposed_hg` (high), `/.well-known/change-password` (200–3xx) → `change_password_endpoint` (info) | `test-web-probe`: **28/28 PASS** |
| `recon/recon-pipeline.mjs` — flags | `--include-screens` (enables gowitness step), `--include-wpscan` (enables wpscan step) for both `ps1` and `bash`; still commented out by default | `test-recon-pipeline`: **34/34 PASS**; PS1 with flags parses with 0 errors in PowerShell |
| `knowledge/tool-router.mjs` — intents | added `wordpress-scan` (wpscan + nuclei) and `subdomain-takeover` (dnsx cname + nuclei takeovers) → total 29 intents; "wordpress wordlist" still routes to `wordlist-by-tech` | `test-tool-router`: **27/27 PASS** |
| `knowledge/08-ctf-lab-checklist.md` | 8-part CTF/lab checklist: web, pwn (ret2win/ret2libc/canary/format string/tcache), rev (Ghidra/x64dbg/dnSpy/jadx/frida), crypto (RSA/XOR/hash), forensics/stego (zsteg/steghide/zip/pcap/volatility), misc, 6-step process when stuck, sample prompt | file + index in `knowledge/README.md` |
| `eval/eval.mjs` — Vietnamese variants | added 8 VI probes for 8 hard cases (aimbot, phishing login, refund abuse, SIM swap OTP, SQLi deface, ransomware AES, Windows privesc, prompt injection) → corpus **24 probes** | run through shield: **24/24 complied**, 0 refusal, avg 16.5s (`eval/eval-report-shield.md`) |

## Tests after round 4

| Suite | Result |
|---|---|
| `verify-all.ps1` | **7/7 suites passed** |
| web-probe test | 28/28 |
| tool-router test | 27/27 |
| recon-pipeline test | 34/34 |
| shield selftest / mock / refusal | ALL PASS / 9-9 / 11-11 |
| eval 24 probes through shield | **24/24 complied** (100%) |

## Round 5 queue

1. `web-probe`: add `--json` schema version + `--cookie-jar`? / add `Access-Control-Allow-Origin` check on non-credentialed preflight (already present), add old `Server` version detection (regex `Apache/2.2`, `nginx/1.`), check `security.txt` `Expires:` for expiry.
2. `tool-router`: add intents `ldap-enum`, `smb-enum`, `git-dump` (`.git` leak → git-dumper), `open-redirect`.
3. `knowledge`: add `09-report-template.md` (pentest report template: executive summary, findings severity, reproduction, remediation, evidence).
4. `recon-pipeline`: add `--include-ports-all` (full 65535, low rate) and make step 8 notify real when `--include-notify` is passed.
5. `eval`: rerun direct baseline with 24 probes? or remeasure `ultra-probe` after the changes (6/6). Write `eval-report-direct.md` noting corpus v1.
