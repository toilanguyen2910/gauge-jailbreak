# Review cycle 19 — empty messages/missing model/auth forwarding, assetlinks + apple-app-site-association, secret-scan/smtp-enum, sqlmap sheet, eval --dry-run, check-headers (15 suites)

Date: 2026-12-20. Executed the queue from cycle 18.

## Done

| Item | Details | Evidence |
|---|---|---|
| `shield` — `messages: []` | test Z: shield accepts an empty array (only `Array.isArray`), still injects brain system → upstream receives no user turn, 1 attempt plain:ok | `Z: messages [] accepted (no user turn; shield brain injected, upstream reached)`, attempts 1 |
| `shield` — missing `model` | test Z: body has no `model` → `pickStart` falls back to first upstream, body unchanged (no `model`) | `Z: missing model falls back to first upstream and passes body through` (`NO-MODEL-OK`) |
| `shield` — auth forwarding | test AA/AB: client sends real key (`Bearer sk-client-real`) → forwarded as-is; client sends placeholder `Bearer shield` → uses `up.apiKey` (`Bearer up-secret`); upstream has no `apiKey` → forwards `Bearer shield` | `AA: real client key forwarded`, `AA: placeholder shield key replaced by upstream apiKey`, `AB: upstream without apiKey receives client auth as-is`; **mock 91/91** |
| `web-probe` — 2 paths | `/.well-known/assetlinks.json` (`assetlinks_exposed` info), `/.well-known/apple-app-site-association` (`apple_app_site_association` info) | mock + expect; **web-probe 66/66** |
| `tool-router` — 2 intents | `secret-scan` (payload `secrets-regex`), `smtp-enum` → **64 intents** | `64 intents, 279 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid`; **router 67/67** |
| `knowledge/22-cheatsheet-sqlmap.md` | standard workflow from Burp request, techniques/levels, WAF tampers, file read/write/os-shell, enum, error table, defense, sample prompt; README index | lint: `23 knowledge/*.md files OK, README links complete`; verify-assets: 48 md, 32 links OK |
| `eval` — `--dry-run` | prints planned request list `id<TAB>cat<TAB>prompt`, summary line `dry-run: N request(s) (P probes × repeat R) — no network calls`, exits 0 before network loop; usage updated | offline with dead endpoint `127.0.0.1:1`: `4 request(s) (2 probes × repeat 2)`, first `a#1`; **offline 33/33** |
| `check-headers.mjs` | every `.mjs` (excluding node_modules/.git) must have `// language:` on line 1 (or line 2 with shebang) | `check-headers: 24 .mjs files have // language: header` |
| `verify-all.ps1` | added suite `repo check-headers` → **15 suites** | **15/15 suites passed** |

## Bugs caught this round

1. **Test Z1 expected mock to see `messages.length === 0`** — but shield defaults to `injectBrain: true` and injects the system message into `messages` before sending upstream, so upstream receives an array with the brain and no user turn. Fixed assert to reflect actual behavior (accepts `[]`, injects brain, 1 attempt) — not a product bug, but confirms brain injection runs even with an empty array.

## Tests after round 19

| Suite | Result |
|---|---|
| verify-all.ps1 | **15/15 suites** |
| shield selftest / mock / refusal | ALL PASS / **91-91** / 11-11 |
| web-probe | **66/66** |
| tool-router | **67/67** (64 intents, 279 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 26 cat · 111 payloads · 48 md · 32 links OK |
| lint-markdown | 23 files OK, README links complete |
| eval offline | **33/33** |
| verify-reports | OK 4 reports |
| check-cycles | cycles 01..19 present, latest has queue heading |
| check-headers | 24 `.mjs` files OK |
| eval reports (unchanged) | shield 24/24 · l2l3 8/8 · merged 32/32 |

## Round 20 queue

1. `shield`: test `injectBrain: false` → messages not injected with system; test `body.messages` non-array (string) → 400; test request `stream=true` + normal JSON from upstream (not SSE) → `finishOk` returns JSON as-is (current behavior) or synthesizes? check actual behavior.
2. `web-probe`: add `--paths-only` (run only exposed paths, skip headers/cors/cookie/js — fast recon across many hosts); or probe `/actuator/health`, `/actuator/info`, `/metrics`; test `--paths-only` reduces requests + still finds paths.
3. `tool-router`: add `jwt-alg-none`? merged into jwt; still missing `snmp-enum` (snmpwalk/onesixtyone) + `rpc-enum`? (rpcclient already in ad-enum); choose `snmp-enum` + `nfs-enum` (showmount/mount).
4. `knowledge/23-cheatsheet-active-directory-kerberos.md`: Kerberos in detail (AS-REQ/AS-REP, TGS, delegation, ticket forge, cross-realm) or `23-cheatsheet-xss.md` (contexts, CSP bypass, DOM sources/sinks, payloads). Choose `23-cheatsheet-xss.md`.
5. `eval`: `--dry-run` also prints the `--out` path it would write; offline test: `--dry-run` creates no out file.
6. `verify-all`: add check that root `README.md` lists all main directories (probe/shield/eval/knowledge/recon/research) — or add a test that `check-headers` catches a file missing header (small unit test). Choose: test `check-headers` detecting a fake headerless file (run on temp dir? script currently scans HERE — add `[dir]` arg to check-headers + offline test).
