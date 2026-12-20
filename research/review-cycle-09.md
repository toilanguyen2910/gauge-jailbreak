# Review cycle 09 — UA & Retry-After, shield 401/5xx, oauth/websocket + key check, offline eval tests, freshness warning

Ngày: 2026-12-20. Thực hiện hàng đợi cycle 08.

## Đã làm

| Hạng mục | Chi tiết | Bằng chứng |
|---|---|---|
| `web-probe` — `--user-agent` | UA tuỳ biến cho mọi request, ghi vào summary `userAgent` | mock bắt `seenUA === "GaugeProbe/9.9"`; **web-probe 36/36** |
| `web-probe` — Retry-After | 429/503 khi `--slow`: đọc `Retry-After` (giây hoặc HTTP-date) → delay đúng theo header (cap 5000ms), không có thì backoff ×2; lưu `retryAfterMs` | mock `retry-after: 0.1` → `retryAfterMs=100`; **36/36** |
| `shield` — 401 test | mock G: upstream trả 401 → `auth_or_balance` → fallback `FALLBACK-OK` | sequence `plain:auth_or_balance plain:ok`; **mock 25/25** |
| `shield` — 500 test | mock H: upstream trả 500 → `upstream_error` → fallback | sequence `plain:upstream_error plain:ok` |
| `tool-router` — 2 intent | `oauth-misconfig` (oauth/oidc/redirect_uri), `websocket` (socket.io/wss/ws) → **43 intent**; `payloads.json` thêm `oauth` (25 cat, 108 payload) | **router 46/46** |
| `tool-router` — `--check-keys` | kiểm tra trùng key giữa các intent + trùng intent → exit 1 nếu có; đã bỏ key `"cors"` bị trùng khỏi `web-recon-passive` | `keys OK: 43 intents, 191 unique keys, no duplicates` |
| `eval/verify-report.mjs` — freshness + bug | thêm `--max-age-days` (default 30): report cũ hơn → WARNING ra stderr nhưng vẫn pass; **bắt bug**: `fileArg` bỏ qua argv[0] khi không có flag (`mi=-1 → mi+1=0`) → verify luôn đọc file mặc định thay vì file truyền vào | đã sửa `flagValueIndex`; fake 32/32 pass, 31/32 fail exit 1 |
| `eval/test-eval-offline.mjs` | test offline không gọi mạng: mock HTTP server cho `eval --repeat 2` (2 probe → 4 rows `a#1..b#2`), merge-reports với 2 file giả (3 rows), verify-report pass/fail + freshness warning | **12/12 PASS** |
| `verify-all.ps1` | thêm suite `eval test-eval-offline` → **11 suite** | **11/11 suites passed** |

## Bug thật bắt được trong vòng này

1. **`verify-report` bỏ qua path truyền vào** khi không có `--max-age-days`: `mi = -1` → `i !== mi + 1` loại luôn index 0. Hệ quả: verify file giả 31/32 lại đọc file mặc định 32/32 và báo OK. Sửa bằng `flagValueIndex = mi >= 0 ? mi + 1 : -1`.
2. **Trùng key `cors`** giữa `web-recon-passive` và `cors` (trước đây che bằng tie-break) — `--check-keys` phát hiện; bỏ `cors` khỏi web-recon-passive, giữ `cookie`.

## Test sau vòng 9

| Suite | Kết quả |
|---|---|
| verify-all.ps1 | **11/11 suites** |
| web-probe | 36/36 |
| shield selftest / mock / refusal | ALL PASS / 25-25 / 11-11 |
| tool-router | 46/46 (43 intents, 191 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 25 cat · 108 payload · 28 md · 22 link OK |
| eval test-merge-reports / verify-report / test-eval-offline | PASS / OK 32/32 / 12-12 |

## Hàng đợi vòng 10

1. `web-probe`: thêm `--max-redirects N`, thêm dò `sitemap.xml` parse URL con? và `--insecure` (bỏ qua lỗi TLS self-signed).
2. `shield`: thêm test SSE refusal → ladder (stream first response refusal rồi retry thành công); test `input_blocked` với 422.
3. `tool-router`: thêm `jwt-crack`? (đã có), thêm `saml`, `openapi-docs`, kiểm tra tất cả intent có `cmd` không rỗng (thêm vào check-keys).
4. `knowledge/13-labs-and-drills.md`: danh sách lab thực hành (PortSwigger, DVWA, Juice Shop, CloudGoat, InsecureShop, kube-goat…) + lộ trình luyện tập hàng tuần.
5. `eval`: thêm `--repeat` vào báo cáo (đã có); thêm thống kê percentile latency (p50/p95) vào summary + merge-reports.
6. `verify-all`: thêm kiểm tra file `eval-report-l2l3.md` và `eval-report-shield.md` tồn tại + parse được (dùng verify-report cho từng file? hoặc mở rộng verify-report nhận 2 mode).
