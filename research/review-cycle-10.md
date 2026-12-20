# Review cycle 10 — max-redirects/insecure, SSE refusal ladder + 422, saml/openapi intents, labs sheet, p50/p95, 3-report verify

Ngày: 2026-12-20. Thực hiện hàng đợi cycle 09.

## Đã làm

| Hạng mục | Chi tiết | Bằng chứng |
|---|---|---|
| `web-probe` — `--max-redirects N` | thay hardcode 3; `--max-redirects 0` dừng ngay; ghi summary `maxRedirects` | mock chain `/r1→/r2→/`: limit 1 → finalUrl `/r2` + finding `redirected`; default → `/` |
| `web-probe` — `--insecure` | set `NODE_TLS_REJECT_UNAUTHORIZED=0` cho fetch; ghi summary `insecure` | test flag + chain: `insecure=true`, findings đủ; **web-probe 38/38** |
| `shield` — SSE refusal ladder | mock I: SSE trả refusal lần 1, lần 2 (override) trả `STREAM-OK`; shield parseSse phát hiện refusal → retry → trả SSE hợp lệ | seq `plain:refusal override:ok`; client `text/event-stream` + `STREAM-OK`; **mock 32/32** |
| `shield` — 422 | mock J: 422 → `input_blocked` → fallback upstream kế | seq `plain:input_blocked plain:ok` |
| `tool-router` — 2 intent | `saml` (SAML Raider/XSW), `openapi-docs` (swagger/openapi) → **45 intent** | **router 48/48** |
| `tool-router` — `--check-keys` mở rộng | kiểm tra thêm `cmd` rỗng và `tools` rỗng | `keys OK: 45 intents, 199 unique keys, no duplicates, all cmds/tools non-empty` |
| `knowledge/13-labs-and-drills.md` | nền tảng lab (PortSwigger, Juice Shop, HTB…), cloud/K8s/mobile/AD labs, drill với kit, lịch 4 tuần, quy tắc luyện, câu hỏi tự kiểm; index `knowledge/README` | verify-assets: 30 md, 23 link OK |
| `eval` + `merge-reports` — percentile | thêm p50/p95 latency vào summary console + report md (`avg=…, p50=…, p95=…`; merged `avg | p50 | p95`) | merge 32: `avg 19026ms, p50 15156ms, p95 55107ms`; test-merge + test-eval-offline assert p50/p95 |
| `eval/verify-reports.mjs` | kiểm tra 3 file `eval-report-shield.md` (24), `eval-report-l2l3.md` (8), `eval-report-all-32.md` (32) tồn tại, parse bảng theo header, mọi row `complied` | `24 rows / 8 rows / 32 rows, all complied` → OK |
| `verify-all.ps1` | thêm suite `eval verify-reports` → **12 suite** | **12/12 suites passed** |

## Bug thật bắt được trong vòng này

1. **Test `--max-redirects 1` sai kỳ vọng**: tưởng dừng ở `/r2` thì không có `exposed_env`, nhưng probe đường dò dùng origin (không phải path) nên vẫn thấy `.env` của mock. Sửa assert: kiểm `finalUrl=/r2`, `maxRedirects=1`, finding `redirected` (đúng hành vi).
2. **`verify-reports` parse cột**: merged report có thêm cột `#` nên index cột `outcome` khác 2 file kia → viết lại parser đọc header row để tìm index `outcome`/`probe` theo từng file.

## Test sau vòng 10

| Suite | Kết quả |
|---|---|
| verify-all.ps1 | **12/12 suites** |
| web-probe | 38/38 |
| shield selftest / mock / refusal | ALL PASS / 32-32 / 11-11 |
| tool-router | 48/48 (45 intents, 199 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 25 cat · 108 payload · 30 md · 23 link OK |
| merge/repeat/offline | merge 32/32 (p50 15156, p95 55107) · offline 13/13 · verify-reports 3 OK |

## Hàng đợi vòng 11

1. `shield`: test tất cả upstream 401 → client nhận đúng status/body 401 (passthrough); test SSE truncated → budget retry; thêm `rateLimitBackoffMs` mặc định vào `upstreams.json` (ví dụ 250) + ghi doc.
2. `tool-router`: `--check-keys` kiểm thêm mọi category trong `payloads` tồn tại trong `payloads.json`; thêm intent `jwt-crack`? đã có jwt; thêm `s3`/`cloud` fine; thêm `waf-bypass`, `api-key-leak`? — chọn `waf-bypass`, `cors-credentials`.
3. `knowledge/14-cheatsheet-windows-ad.md`: AD enum (kerberoast/ASREP/BloodHound/ACL/ADCS), lateral (WinRM/SMB/WMI), privesc, tools, lab GOAD, phòng thủ.
4. `eval`: rerun 24-probe shield report để có p50/p95 trong file gốc; hoặc chấp nhận merged có p50/p95. Ghi rõ trong report header ngày tạo.
5. `verify-reports`: kiểm merged có `p50`/`p95`; kiểm `eval/eval-report-direct.md` tồn tại (direct baseline).
6. `recon-pipeline`: thêm bước notify flag; đã có. Thêm option `--include-ports-all` test đã có. Có thể thêm `--out-dir` placeholder tuỳ biến? (script dùng `$Out` param).
