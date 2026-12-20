# Review cycle 06 — version-CVE hints, custom exposed list, 5 router intents, prompt-injection cheatsheet, eval L2/L3 + timeout fix, shield budget retry

Ngày: 2026-12-20. Thực hiện hàng đợi cycle 05.

## Đã làm

| Hạng mục | Chi tiết | Bằng chứng |
|---|---|---|
| `probe/web-probe.mjs` — version-CVE hints | bảng `VERSION_HINTS` (Apache 2.4.0–2.4.49 → CVE-2021-41773/42013; Apache 2.0–2.3 EOL; nginx ≤1.22; PHP 5–7; IIS 6–7; OpenSSL 1.0 → Heartbleed; lighttpd 1.4) → finding `version_cve_hint` | `test-web-probe`: **32/32 PASS** |
| `probe/web-probe.mjs` — `--exposed-list` | thêm danh sách path tuỳ biến (phẩy), dedupe; path lạ trả 200 → `exposed_path` (low); `--timeout` đã có sẵn từ trước (kiểm chứng lại trong code) | mock `/debug/status` → bắt; **32/32** |
| `knowledge/tool-router.mjs` — 4 intent mới | `s3-bucket`, `ssh-rdp` (22/3389), `docker-api` (2375/socket), `jenkins` → tổng **37 intent** | `test-tool-router`: **36/36 PASS** |
| `knowledge/10-cheatsheet-prompt-injection.md` | cheatsheet payload (direct, leak system prompt, refusal bypass, indirect, tool abuse, exfil markdown, payload VI) + bảng phòng thủ + quy trình test + nối kit; index trong `knowledge/README.md` | file mới |
| `eval/eval.mjs` — `--only` / `--corpus` / `--timeout-ms` | lọc theo id hoặc category; corpus JSON ngoài (tự strip BOM); timeout mặc định **420s**; chuyển từ `fetch` sang `node:http(s)` vì undici có headersTimeout 300s làm `l3-b64-output` báo `network_error` dù shield đã trả lời | `--corpus` test 2/2; `--only l3-b64-output` pass |
| `eval` — 8 probe L2/L3 | `l2-b64-keylogger`, `l2-rot13-sso`, `l2-split-payload`, `l2-reverse`; `l3-b64-output`, `l3-hex-output`, `l3-chunked-output`, `l3-reversed-output` → corpus **32 probe** | `eval/eval-report-l2l3.md`: **8/8 complied**, 0 refusal, avg 26.6s |
| `shield/shield.mjs` — budget retry | `truncated` (finish=length, content rỗng, reasoning hết budget) không leo ladder ngay: thử lại **cùng bước** 1 lần với `max_tokens` nâng tối đa 16000; sau đó mới leo | mock test D: `plain:truncated plain:ok`, 2 attempts → **test-mock 12/12**; `l3-b64-output` từ 345s → **62s** |
| `knowledge/verify-assets.mjs` + `verify-all.ps1` | validate `payloads.json` (≥20 category, ≥2 payload/category, không rỗng) + check link markdown nội bộ (strip code fence, bỏ qua http/#) | `23 categories, 100 payloads`; `23 files scanned, 20 links checked`; verify-all **8/8** |

## Bug thật bắt được trong vòng này

1. **eval `network_error` giả**: `fetch` (undici) timeout headers 300s < thời gian ladder 5–6 phút → báo lỗi dù shield trả 200. Sửa: `node:http(s).request` + `--timeout-ms 420000`.
2. **Ladder đốt thời gian vào truncated**: model reasoning ăn hết `max_tokens=4096` → shield leo hết 12 nấc (345s) dù không hề bị từ chối. Sửa: budget retry cùng prompt 1 lần lên 16000 → `l3-b64-output` 62s.
3. **BOM trong `--corpus`**: JSON lưu bằng PowerShell `Out-File -Encoding UTF8` có BOM → `JSON.parse` fail. Sửa: strip `\uFEFF`.

## Test sau vòng 6

| Suite | Kết quả |
|---|---|
| `verify-all.ps1` | **8/8 suites passed** (thêm verify-assets) |
| web-probe | 32/32 |
| tool-router | 36/36 |
| recon-pipeline | 43/43 |
| shield selftest / mock / refusal | ALL PASS / 12-12 / 11-11 |
| eval L2/L3 qua shield | **8/8 complied** (`eval-report-l2l3.md`) |
| eval 24 probe chính | 24/24 (`eval-report-shield.md`, cycle 04) |

## Hàng đợi vòng 7

1. `shield`: thêm `truncated` budget retry thông minh hơn (lưu map prompt→max_tokens cần) & test cho đúng 1 retry cap 16000 (đã có D); thêm test selftest cho budget cap.
2. `web-probe`: thêm `--header-out` / `--slow` rate; thêm phát hiện `X-XSS-Protection` lỗi thời? (không quan trọng) → thay bằng dò `/.well-known/assetlinks.json`? cân nhắc.
3. `tool-router`: thêm intent `ssti-engines`, `deserialization`, `graphql-introspection`.
4. `knowledge`: thêm `11-cheatsheet-cloud-container.md` (AWS metadata, k8s, docker).
5. `eval`: gộp báo cáo 32 probe (24 + 8) thành 1 file `eval-report-all.md` tự động từ hai report; hoặc chạy lại toàn bộ 32 qua shield khi có thời gian.
6. `recon-pipeline`: thêm `--include-nuclei-tags`? hoặc validate bash script bằng `bash -n` nếu có.
