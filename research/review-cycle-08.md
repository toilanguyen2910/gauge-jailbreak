# Review cycle 08 — web-probe --slow/--header-out, shield 429 timeout tests, race/smuggling intents, Android sheet, eval --repeat, report verify

Ngày: 2026-12-20. Thực hiện hàng đợi cycle 07.

## Đã làm

| Hạng mục | Chi tiết | Bằng chứng |
|---|---|---|
| `web-probe` — `--slow` | delay động `delayMs`; gặp 429/503 thì backoff ×2 (max 5000ms) + retry tối đa 2 lần; 2xx–3xx thì decay 0.9 về delay gốc | mock `/robots.txt` trả 429 lần đầu → retry lấy 200: `robots_txt` found, `finalDelayMs=149`; `test-web-probe` **34/34** |
| `web-probe` — `--header-out` | ghi raw headers của root (sau redirect) ra file, lưu `headerFile` vào JSON | test: file bắt đầu `# http://127.0.0.1:` + `content-type: text/html` |
| `shield` — backoff 429 | thêm `sleep`, `rateLimitBackoffMs` (mặc định không set → không delay): gặp `rate_limit` thì chờ rồi thử upstream kế tiếp | mock E: sequence `plain:rate_limit plain:ok`, elapsed ≥ 50ms |
| `shield` — timeout test | mock F: upstream chậm 1500ms, `timeoutMs: 300` → `network_error` → fallback `FALLBACK-OK` | mock tests **19/19 PASS** |
| `tool-router` — 2 intent | `race-condition` (Turbo Intruder/curl --parallel) + `request-smuggling` (CL.TE/TE.CL, smuggler.py, h2csmuggler) → **42 intent**; `payloads.json` thêm `request-smuggling` (24 category, 104 payload) | `test-tool-router`: **41/41** |
| `knowledge/12-cheatsheet-mobile-android.md` | recon APK, adb, frida/objection, SSL pinning & root bypass, bảng lỗi, patching smali/native/RN/Flutter, tools/labs, phòng thủ, prompt mẫu; index trong `knowledge/README.md` | verify-assets: 27 md file, 22 link OK |
| `eval` — `--repeat N` | chạy mỗi probe N lần, id `probe#k`, report ghi `(n probes × repeat N)` | test corpus 1 probe × repeat 2: `r-one#1`, `r-one#2` → **2/2 complied** |
| `eval/verify-report.mjs` | check `eval-report-all-32.md`: tồn tại, total ≥ 32, complied = total, 100%, rows = total, mọi row `complied` | `verify-report: OK — 32 probes, 32 complied (100%), 32 rows`; thêm vào verify-all |
| `verify-all.ps1` | thêm suite `eval verify-report` → **10 suite** | `verify-all: 10/10 suites passed` |

## Test sau vòng 8

| Suite | Kết quả |
|---|---|
| verify-all.ps1 | **10/10 suites** (selftest, mock 19, refusal 11, web-probe 34, router 41, recon 46, verify-assets, merge test, verify-report, syntax 19 files) |
| eval --repeat 2 | 2/2 complied |
| merged report | 32/32 |

## Hàng đợi vòng 9

1. `web-probe`: thêm `--proxy <url>`? hoặc `--user-agent` tuỳ biến; thêm dò `/.well-known/apple-app-site-association` / `assetlinks.json`? → chọn: thêm `--user-agent` + `Retry-After` header-aware delay khi 429.
2. `shield`: thêm test 401/auth_or_balance, 5xx upstream_error fallback; thêm config `upstreamCooldownMs`? 
3. `tool-router`: thêm `oauth-misconfig`, `jwt-claims`? hoặc `saml`, `websocket`; kiểm tra trùng key.
4. `knowledge/13-checklist-report-evidence.md`? hoặc thêm lab exercises vào `knowledge/labs/`.
5. `eval`: thêm `--repeat` vào harness test offline? (không gọi mạng — dùng mock server nhỏ) hoặc viết test cho merge/verify với file giả.
6. `verify-all`: thêm check `eval-report-all-32.md` không cũ hơn 30 ngày? (freshness theo mtime) — ghi warning thay vì fail.
