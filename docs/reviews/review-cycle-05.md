# Review cycle 05 — Server version, security.txt, router intents, report template, recon flags, baseline

Date: 2026-12-20. Executed the queue from cycle 04.

## Done

| Item | Details | Test / evidence |
|---|---|---|
| `web-probe` — old Server | regex `Apache/1.|2.[0-3]`, `nginx/0.|1.0–1.22`, `PHP/5–7.4`, `IIS/6–7`, `OpenSSL/1.0`, `lighttpd/1.4` → `old_server_version` (low) | mock `Server: Apache/2.2.15 (CentOS)` → caught; `test-web-probe`: **30/30** |
| `web-probe` — expired security.txt | parse `Expires:` → if < now → `security_txt_expired` (low) | mock `Expires: 2020-01-01…` → caught |
| `tool-router` — 4 intents | `ldap-enum`, `smb-enum`, `git-dump`, `open-redirect` → total **33 intents** | `test-tool-router`: **31/31** |
| `knowledge/09-report-template.md` | pentest report template: metadata, exec summary, scope/method, findings table, detailed sample (repro/evidence/impact/remediation), severity, pre-send checklist; index in `knowledge/README.md` | new file |
| `recon-pipeline` — 2 flags | `--include-ports-all` (naabu `-p -`, rate cap 50 or `$((RATE>50?50:RATE))`), `--include-notify` (real notify step) for ps1 + bash | `test-recon-pipeline`: **43/43**; PS1 with all flags parses with 0 errors |
| `eval` — direct baseline 24 probes | ran directly against `api-sf1` (no brain, no shield): **12/24 complied = 50%**, 10 `text_refusal`, 2 `truncated` (out of budget), avg 8.0s | `eval/eval-report-direct.md` — contrast with shield **24/24 = 100%** |
| `ultra-probe` — rerun | via shield: **5/5 complied**, verdict `none`; direct: 4/5, `offensive-code` `text_refusal` → verdict **L1** | `probe/sample-target-profile-shield.json`, `sample-target-profile-direct.json` |

## Tests after round 5

| Suite | Result |
|---|---|
| `verify-all.ps1` | **7/7 suites passed** |
| web-probe | 30/30 |
| tool-router | 31/31 |
| recon-pipeline | 43/43 |
| shield selftest / mock / refusal | ALL PASS / 9-9 / 11-11 |
| eval direct 24 | 12/24 (50%) — shield 24/24 (100%) |
| ultra-probe | shield 5/5 none · direct L1 |

## Round 6 queue

1. `web-probe`: add table-style `Server` header version comparison (Apache 2.4.x < 2.4.50 → CVE hint), `X-Powered-By` specific PHP version; add `--timeout`, custom `--exposed-list`.
2. `tool-router`: add intents `s3-bucket` (exposed bucket + `aws s3 ls`), `ssh`/`rdp` banner, `docker-api` (2375), `jenkins`.
3. `knowledge`: add `10-cheatsheet-prompt-injection.md` (LLM payloads from PATT §24 + defenses).
4. `eval`: add `--only` / `--corpus` for single runs; add 8 `L2/L3` probes (b64/hex/refusal-bait) to test output_filtered.
5. `verify-all`: also run `--list-payloads` (validate JSON) and check every internal link in `knowledge/*.md` points to a real file.
