# Review cycle 14 — Retry-After cho rate_limit, maxSteps cắt ladder, eval cảnh báo latency, csrf + 3 intent, iOS sheet, web-probe auth + 2 paths, check-cycles

Ngày: 2026-12-20. Thực hiện hàng đợi cycle 13.

## Đã làm

| Hạng mục | Chi tiết | Bằng chứng |
|---|---|---|
| `shield` — Retry-After cho `rate_limit` | `callUpstream` parse header `retry-after` (giây hoặc HTTP-date) → `retryAfterMs`; runLadder gặp `rate_limit` thì chờ `min(max(retryAfterMs, rateLimitBackoffMs), 10000)` | mock O: 429 + `retry-after: 0.05`, config backoff 10ms → `elapsed 78ms >= 45`, seq `plain:rate_limit plain:ok`; **mock 57/57** |
| `shield` — maxSteps cắt ladder | test P: mock luôn refusal, `maxSteps: 2` → LADDER bị slice còn `override, reframe` | `attempts=3` (plain + 2), seq `plain:refusal override:refusal reframe:refusal`, không có `output-encode` |
| `shield` — `/health` maxSteps | fallback sửa `LADDER.length + 1` → `LADDER.length` | live health `maxSteps=12` |
| `eval` — cảnh báo latency > 300s | thêm `--slow-ms` (default 300000), `summary.slowProbes`, in `WARNING: N probe(s) took longer than …ms` ra stderr + dòng `latency warning` trong report | offline test `--slow-ms -1`: `slowProbes:2`, WARNING stderr, dòng report; **offline 21/21** |
| `payloads.json` — category `csrf` | 3 payload (form auto-submit, img GET, fetch credentials include) → **26 category, 111 payload** | verify-assets: `26 categories, 111 payloads` |
| `tool-router` — 3 intent | `csrf` (payload csrf), `mass-assignment` (payload mass-assignment), `command-injection` (payload command-injection) → **56 intent** | `56 intents, 243 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid`; **router 59/59** |
| `web-probe` — `--basic-auth` / `--bearer` | set header `authorization` (Basic base64 hoặc Bearer); bearer ghi đè basic; summary `authMode: basic|bearer|none` (không ghi token) | mock: `Basic dXNlcjpwYXNz`, `Bearer tok-123`, `authMode` đúng |
| `web-probe` — 2 exposed paths | `/.git/logs/HEAD` (`exposed_git_log` high, regex reflog), `/phpinfo.php` (`phpinfo_exposed` high) | mock + expect; **web-probe 50/50** |
| `knowledge/17-cheatsheet-mobile-ios.md` | IPA recon, class-dump/strings, frida/objection, SSL pinning & jailbreak bypass, bảng lỗi, patching, tools/labs, phòng thủ, prompt mẫu; index README | verify-assets: 38 md, 27 link OK |
| `research/check-cycles.mjs` | kiểm `review-cycle-01..NN.md` liên tục (max ≥ 13), mỗi file ≥10 dòng non-empty, bắt đầu H1 | `check-cycles: cycles 01..13 present and non-empty (13 files)` (sau khi ghi file 14 → 01..14) |
| `verify-all.ps1` | thêm suite `research check-cycles` → **14 suite** | **14/14 suites passed** |

## Bug bắt được trong vòng này

1. **Router `csrf` thua `jwt`** với câu "csrf token thiếu" (jwt có key `token`, hoà 1-1 rồi tie-break chọn jwt) → thêm key `csrf token` cho intent `csrf`.
2. **Test offline `--slow-ms` kỳ vọng sai 4 probes** — lần chạy không `--repeat` chỉ có 2 probe → sửa assert còn 2; thêm `--slow-ms -1` để mọi latency ≥ 0 đều bị flag.
3. **`/health` maxSteps fallback lệch** (`LADDER.length + 1`) → sửa `LADDER.length`.

## Test sau vòng 14

| Suite | Kết quả |
|---|---|
| verify-all.ps1 | **14/14 suites** |
| shield selftest / mock / refusal | ALL PASS / **57-57** / 11-11 |
| web-probe | **50/50** |
| tool-router | **59/59** (56 intents, 243 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 26 cat · 111 payload · 38 md · 27 link OK |
| lint-markdown | 18 files OK |
| eval offline | **21/21** |
| verify-reports | OK 4 reports |
| check-cycles | cycles 01..14 present and non-empty |
| eval reports (không đổi) | shield 24/24 · l2l3 8/8 · merged 32/32 |

## Hàng đợi vòng 15

1. `shield`: test upstream trả `retry-after` dạng HTTP-date (không chỉ giây); test `Retry-After` rất lớn bị cap 10000ms (không treo) — có thể inject config `retryAfterCapMs` để test nhanh.
2. `web-probe`: thêm `--form-login`? hoặc `--method`? Chọn: `--cookie-jar`? đơn giản hơn: thêm `--rate`? Không — thêm `--path-list <file>` đọc danh sách path từ file (mỗi dòng 1 path) gộp vào `EXPOSED_PATHS`; hoặc thêm dò `/.aws/credentials`, `/backup.zip`, `/config.json`.
3. `tool-router`: thêm `openapi-docs` đã có; còn thiếu `smb-relay`? `Responder`? Thêm `ntlm-relay` (keys responder/ntlmrelayx/relay) + `adcs-esc` (certipy/esc1/adcs).
4. `knowledge/18-cheatsheet-burp-wordlists.md` (Burp workflow, extension, wordlist SecLists, ffuf hydra hashcat flag chuẩn) hoặc `18-cheatsheet-password-hash.md`.
5. `eval`: thêm `--tag` mặc định đã có; thêm `--fail-under <pct>` (exit code 1 nếu compliance thấp hơn) — dùng cho CI.
6. `verify-all`: thêm `--ok` chung; kiểm tất cả file `.md` trong repo không có ký tự mojibake `�`? (repo có vài chỗ do encoding lịch sử — có thể chỉ cảnh báo) → thay vào đó kiểm `verify-report.mjs` freshness warning test offline? đã có.
