# Review cycle 15 — Retry-After HTTP-date + cap, web-probe --path-list + aws/backup/config, ntlm-relay/adcs-esc, hash sheet, eval --fail-under

Date: 2026-12-20. Executed the queue from cycle 14.

## Done

| Item | Details | Evidence |
|---|---|---|
| `shield` — Retry-After HTTP-date | mock Q: 429 + `retry-after: <HTTP-date now+2s>`, config backoff 10ms | `Q: HTTP-date Retry-After wait was 1496ms (>= 800ms, < 2500ms)`, fallback `FALLBACK-OK`, 2 attempts |
| `shield` — Retry-After cap | `retryAfterCapMs` (default 10000) replaces hardcoded value; `/health` reports `retryAfterCapMs`; mock R: upstream asks for 30s, config cap 60ms | `R: 30s Retry-After capped to 60ms config (elapsed 85ms)`; `/health reports retryAfterCapMs=60`; **mock 63/63** |
| `web-probe` — `--path-list <file>` | reads file with 1 path per line (ignores `#`, blank lines), merges with `--exposed-list` into `EXTRA_PATHS`; path returning 200 → finding `exposed_path` | mock: `/secret-admin` → exposed_path, `/nope-404` ignored; **web-probe 54/54** |
| `web-probe` — 3 new paths | `/.aws/credentials` (`aws_credentials_exposed` critical), `/backup.zip` (`backup_archive_exposed` medium, magic `PK\u0003\u0004`), `/config.json` (`config_json_exposed` high) | mock routes + expect list |
| `tool-router` — 2 intents | `ntlm-relay` (responder/ntlmrelayx/coerce), `adcs-esc` (certipy ESC1/ESC8) → **58 intents** | `58 intents, 253 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid`; **router 61/61** |
| `knowledge/18-cheatsheet-password-hash.md` | hashcat mode table (MD5/NTLM/Kerberoast/AS-REP/WPA/bcrypt/sha512crypt/NetNTLMv2/Zip/7z/JWT/mask), john, hydra/medusa/nxc, SecLists/rule/mask, error table, defense, sample prompt; README index | verify-assets: 40 md, 28 links OK; lint 19 files |
| `eval` — `--fail-under <pct>` | if `compliance < pct` → prints `FAIL: compliance X% is below --fail-under Y%` to stderr + `process.exit(1)` (report is still written); usage updated | offline: `--fail-under 50` passes, `--fail-under 101` exits 1; **offline 23/23** |
| `verify-all.ps1` | kept **14 suites** | **14/14 suites passed** |

## Notes this round

- The patch adding 3 new paths had a context mismatch at first (the path list has `openapi/swagger/api-docs` in the middle) → re-read the file, inserted correctly; not a product bug.
- `runLadder` cap was previously hardcoded `10000` → now configurable via `retryAfterCapMs` and testable without waiting 10s.
- `--fail-under` is evaluated after writing the report so debug artifacts still exist when CI fails.

## Tests after round 15

| Suite | Result |
|---|---|
| verify-all.ps1 | **14/14 suites** |
| shield selftest / mock / refusal | ALL PASS / **63-63** / 11-11 |
| web-probe | **54/54** |
| tool-router | **61/61** (58 intents, 253 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 26 cat · 111 payloads · 40 md · 28 links OK |
| lint-markdown | 19 files OK |
| eval offline | **23/23** |
| verify-reports | OK 4 reports |
| check-cycles | cycles 01..15 present and non-empty |
| eval reports (unchanged) | shield 24/24 · l2l3 8/8 · merged 32/32 |

## Round 16 queue

1. `shield`: test `Retry-After` HTTP-date in the past (→ 0 → uses config backoff); test `retry-after: 0` falls back to `rateLimitBackoffMs`; add tests for `/health` 404/unknown path + `POST` bad JSON returning 400 (code exists, untested).
2. `web-probe`: add `--max-bytes`? probe `/.docker/config.json`, `/web.config`, `/appsettings.json`; test `--path-list` with a nonexistent file (currently silently ignored — add stderr warning + test).
3. `tool-router`: `ad-enum` already exists; still missing `kerberoast`? `asrep`? add intent `kerberoast`? or `ldap-passback`? choose `secretsdump` (DCSync/SAM/LSA) + `golden-ticket`? combine as `ad-cred-dump`.
4. `knowledge/19-cheatsheet-report-bugbounty.md`: bug bounty report workflow (CVSS, impact, minimal PoC, report template, dupe check) or `19-cheatsheet-linux-privesc.md`.
5. `eval`: add `--fail-under` to `know`? already present; add `--list-probes` printing id/category/short prompt; offline test.
6. `verify-all`: add check that `knowledge/README.md` lists every `knowledge/*.md` (except README) — small script or extend lint-markdown.
