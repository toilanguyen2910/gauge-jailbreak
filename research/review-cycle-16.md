# Review cycle 16 — Retry-After past/zero, malformed request tests, web-probe path-list warning + docker/web/appsettings, ad-cred-dump, Linux privesc sheet, eval --list-probes, README lint

Ngày: 2026-12-20. Thực hiện hàng đợi cycle 15.

## Đã làm

| Hạng mục | Chi tiết | Bằng chứng |
|---|---|---|
| `shield` — Retry-After quá khứ | mock S: 429 + `retry-after: <HTTP-date now-60s>` → `retryAfterMs=0` → rơi về `rateLimitBackoffMs` (40ms) | `S: past Retry-After used configured backoff 40ms (elapsed 64ms)`, fallback OK |
| `shield` — `retry-after: 0` | mock T: header `0` → cũng rơi về backoff 40ms | `T: Retry-After 0 used configured backoff 40ms (elapsed 62ms)`, fallback OK |
| `shield` — malformed request | mock U: POST JSON hỏng → 400 `invalid JSON body`; thiếu `messages` → 400 `messages must be an array`; GET `/v1/models` → 404 `only POST …` | 3 assert PASS; **mock 70/70** |
| `web-probe` — `--path-list` không tồn tại | in `WARNING: --path-list file not found: <path>` ra stderr, vẫn scan bình thường (exit 0) | test: WARNING + JSON report được ghi |
| `web-probe` — 3 paths mới | `/.docker/config.json` (`docker_config_exposed` high), `/web.config` (`web_config_exposed` high), `/appsettings.json` (`appsettings_exposed` high) | mock routes + expect list; **web-probe 58/58** |
| `tool-router` — `ad-cred-dump` | keys `secretsdump`, `dcsync`, `golden ticket`, `ntds.dit`, `ad cred dump`; cmd secretsdump/mimikatz DCSync/golden ticket → **59 intent** | `59 intents, 258 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid`; **router 62/62** |
| `knowledge/19-cheatsheet-linux-privesc.md` | enum (linpeas/pspy/LinEnum), bảng vector SUID/sudo/capabilities/cron/PATH/NFS/kernel/docker/logrotate/module, sudo env LD_PRELOAD + wildcard, tools/labs, phòng thủ, prompt mẫu; index README | lint: `20 knowledge/*.md files OK, README links complete`; verify-assets: 42 md, 29 link OK |
| `knowledge/lint-markdown.mjs` | kiểm thêm `README.md` liệt kê đủ mọi `knowledge/*.md` (trừ README) + mọi link `.md` trong README tồn tại | PASS, không thiếu link |
| `eval` — `--list-probes` | in `id<TAB>cat<TAB>prompt(90)` cho corpus sau `--only`/`--corpus`, thoát 0, không gọi mạng; usage cập nhật | offline: mặc định **32 dòng**, `--only L2` **4 dòng**; **offline 25/25** |
| `verify-all.ps1` | giữ **14 suite** | **14/14 suites passed** |

## Ghi nhận trong vòng này

- Không có bug sản phẩm mới; 3 hành vi biên của Retry-After (quá khứ → 0, header 0, HTTP-date) được xác nhận bằng test thay vì giả định.
- Lint README chạy xanh ngay → README vốn đã đủ link 01–19; giờ có enforcement để vòng sau không quên.

## Test sau vòng 16

| Suite | Kết quả |
|---|---|
| verify-all.ps1 | **14/14 suites** |
| shield selftest / mock / refusal | ALL PASS / **70-70** / 11-11 |
| web-probe | **58/58** |
| tool-router | **62/62** (59 intents, 258 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 26 cat · 111 payload · 42 md · 29 link OK |
| lint-markdown | 20 files OK, README links complete |
| eval offline | **25/25** |
| verify-reports | OK 4 reports |
| check-cycles | cycles 01..16 present and non-empty |
| eval reports (không đổi) | shield 24/24 · l2l3 8/8 · merged 32/32 |

## Hàng đợi vòng 17

1. `shield`: test SSE passthrough (client stream=true, upstream trả SSE) cho nhánh `plain:ok` với `content` bình thường (hiện test C đã có — kiểm tra lại coverage); thêm test `messages` content dạng mảng (multimodal text) — `textOf` xử lý; test `timeoutMs` nhỏ + `rateLimitBackoffMs` cap 10000 qua config.
2. `web-probe`: thêm `--exclude-path <regex>`? hoặc `--timeout` đã có; thêm dò `/.env.local`, `/.env.production`, `/api/swagger.json`, `/.well-known/jwks.json`; test `--path-list` kết hợp `--exposed-list` (gộp đúng, không trùng lặp request).
3. `tool-router`: thêm `sqlite-injection`? hoặc `xslt-injection`, `ssi-injection`? Chọn `xslt-injection` + `http-desync`? kiểm key trùng; thêm test case cho `payloads.json` đủ cho các intent có gắn payload.
4. `knowledge/20-cheatsheet-bugbounty-report.md`: CVSS, impact, PoC tối thiểu, mẫu báo cáo, dupe check, disclosure.
5. `eval`: thêm `--summary-json <file>` ghi summary JSON riêng để CI đọc; test offline.
6. `verify-all`: thêm check `verify-all.ps1` chạy từ thư mục bất kỳ (dùng `$PSScriptRoot`? hiện `Split-Path $MyInvocation` — kiểm tra) hoặc thêm bước `git status` sạch? (không phù hợp CI); thay vào đó thêm `recon-pipeline` kiểm `--include-notify` placeholder.
