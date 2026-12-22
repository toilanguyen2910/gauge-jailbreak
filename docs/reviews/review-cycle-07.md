# Review cycle 07 — budget selftest, 3 router intents, cloud cheat sheet, merged 32-probe report, bash check

Date: 2026-12-20. Executed the queue from cycle 06.

## Done

| Item | Details | Evidence |
|---|---|---|
| `shield` — budget helper | extracted `BUDGET_CAP = 16000` + `next_budget(cur)` (double, min 16000, cap 16000); `runLadder` uses the helper; selftest added asserts for 0/4096/8000/16000/32000 | `shield --selftest`: ALL PASS |
| `tool-router` — 3 intents | renamed `ssti` → `ssti-engines` (with Jinja2/Twig/Freemarker/Velocity/ERB/Smarty engine distinction); added `deserialization` (ysoserial/phpggc/marshalsec) and `graphql-introspection` → **40 intents** | `test-tool-router`: **39/39 PASS** |
| `knowledge/11-cheatsheet-cloud-container.md` | AWS IMDSv1/v2, env/ECS creds, IAM enum & privesc paths, S3; GCP/Azure metadata token; Kubernetes (anonymous API, kubelet 10250, etcd, RBAC, secrets, escape); Docker (2375, socket, escape); defense checklist; sample prompt | new file, indexed in `knowledge/README.md`; verify-assets 25 md files / 21 links OK |
| `eval/merge-reports.mjs` + `test-merge-reports.mjs` | merges tables from `eval-report-shield.md` (24) + `eval-report-l2l3.md` (8) → `eval/eval-report-all-32.md`; summary + by category + 32-probe table | merge: **32 probes, complied 32/32, avg 19026ms**; test: PASS (4 asserts) |
| `recon/test-recon-pipeline.mjs` | added `bash -n` checks for 3 bash scripts; machine has no bash → fallback static check (shebang, LF-only, balanced quotes) | **46/46 PASS** (SKIP bash -n, static check PASS) |
| `verify-all.ps1` | added suite `eval test-merge-reports` → **9 suites** | **9/9 suites passed**, exit 0 |

## Real bugs caught this round

- **Report written to the wrong place**: background run `Start-Process -ArgumentList "eval\eval.mjs", ..., "$repo\eval\eval-report-l2l3.md"` — PowerShell joined the array into an unquoted string, the path with a space (`Jack Nguyen`) was split → `--out` received `C:\Users\Jack`, eval wrote a junk file `C:\Users\Jack` instead of the 8/8 report. Fix: `Move-Item` the file to `eval/eval-report-l2l3.md` (now 8/8, avg 26.6s), delete the junk file; note: next time pass one quoted string or use a path without spaces.
- **eval-report-l2l3.md was previously the 7/8 version** (earlier foreground run before the http timeout fix). The 8/8 version landed back in the right place after the move.

## Tests after round 7

| Suite | Result |
|---|---|
| verify-all.ps1 | **9/9 suites** |
| shield selftest / mock / refusal | ALL PASS / 12-12 / 11-11 |
| web-probe | 32/32 |
| tool-router | 39/39 |
| recon-pipeline | 46/46 |
| verify-assets | 23 cats · 100 payloads · 25 md · 21 links OK |
| merge reports | 32/32 compliant, avg 19026ms |

## Round 8 queue

1. `web-probe`: add `--slow` (incremental delay on 429/503) + `--header-out <file>` (write raw headers as report evidence).
2. `shield`: test 429/backoff + test upstream timeout (network_error → next upstream); check `durationMs` present in JSONL log (already present) and add `client` field?
3. `tool-router`: add `oauth`, `openapi-docs`, `jwt-weak`? (jwt exists) → add `race-condition`, `request-smuggling`.
4. `knowledge/12-cheatsheet-mobile-android.md` (jadx, apktool, frida, objection, ADB, cert pinning, deeplink).
5. `eval`: add `--repeat N` to run repeatedly and detect flakiness; rerun `eval-report-all-32` periodically.
6. `verify-all`: add check that `eval-report-all-32.md` exists & is 32/32 (freshness).
