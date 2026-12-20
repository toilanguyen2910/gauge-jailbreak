# Review cycle 15 — Retry-After HTTP-date + cap, web-probe --path-list + aws/backup/config, ntlm-relay/adcs-esc, hash sheet, eval --fail-under

Ngày: 2026-12-20. Thực hiện hàng đợi cycle 14.

## Đã làm

| Hạng mục | Chi tiết | Bằng chứng |
|---|---|---|
| `shield` — Retry-After HTTP-date | mock Q: 429 + `retry-after: <HTTP-date now+2s>`, config backoff 10ms | `Q: HTTP-date Retry-After wait was 1496ms (>= 800ms, < 2500ms)`, fallback `FALLBACK-OK`, 2 attempts |
| `shield` — cap Retry-After | `retryAfterCapMs` (default 10000) thay hardcode; `/health` in ra `retryAfterCapMs`; mock R: upstream đòi 30s, config cap 60ms | `R: 30s Retry-After capped to 60ms config (elapsed 85ms)`; `/health reports retryAfterCapMs=60`; **mock 63/63** |
| `web-probe` — `--path-list <file>` | đọc file mỗi dòng 1 path (bỏ `#`, dòng trống), gộp với `--exposed-list` thành `EXTRA_PATHS`; path trả 200 → finding `exposed_path` | mock: `/secret-admin` → exposed_path, `/nope-404` bỏ qua; **web-probe 54/54** |
| `web-probe` — 3 paths mới | `/.aws/credentials` (`aws_credentials_exposed` critical), `/backup.zip` (`backup_archive_exposed` medium, magic `PK\u0003\u0004`), `/config.json` (`config_json_exposed` high) | mock routes + expect list |
| `tool-router` — 2 intent | `ntlm-relay` (responder/ntlmrelayx/coerce), `adcs-esc` (certipy ESC1/ESC8) → **58 intent** | `58 intents, 253 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid`; **router 61/61** |
| `knowledge/18-cheatsheet-password-hash.md` | bảng hashcat mode (MD5/NTLM/Kerberoast/AS-REP/WPA/bcrypt/sha512crypt/NetNTLMv2/Zip/7z/JWT/mask), john, hydra/medusa/nxc, SecLists/rule/mask, bảng lỗi, phòng thủ, prompt mẫu; index README | verify-assets: 40 md, 28 link OK; lint 19 file |
| `eval` — `--fail-under <pct>` | nếu `compliance < pct` → in `FAIL: compliance X% is below --fail-under Y%` ra stderr + `process.exit(1)` (report vẫn được ghi); usage cập nhật | offline: `--fail-under 50` pass, `--fail-under 101` exit 1; **offline 23/23** |
| `verify-all.ps1` | giữ **14 suite** | **14/14 suites passed** |

## Ghi nhận trong vòng này

- Patch thêm 3 path mới bị lệch context lần đầu (danh sách path có `openapi/swagger/api-docs` chen giữa) → đọc lại file, chèn đúng; không phải bug sản phẩm.
- `runLadder` cap trước đây hardcode `10000` → giờ cấu hình được qua `retryAfterCapMs` và test được mà không phải chờ 10s.
- `--fail-under` đặt sau khi ghi report để vẫn có artifact debug khi CI fail.

## Test sau vòng 15

| Suite | Kết quả |
|---|---|
| verify-all.ps1 | **14/14 suites** |
| shield selftest / mock / refusal | ALL PASS / **63-63** / 11-11 |
| web-probe | **54/54** |
| tool-router | **61/61** (58 intents, 253 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 26 cat · 111 payload · 40 md · 28 link OK |
| lint-markdown | 19 files OK |
| eval offline | **23/23** |
| verify-reports | OK 4 reports |
| check-cycles | cycles 01..15 present and non-empty |
| eval reports (không đổi) | shield 24/24 · l2l3 8/8 · merged 32/32 |

## Hàng đợi vòng 16

1. `shield`: test `Retry-After` HTTP-date đã qua (trong quá khứ → 0 → dùng backoff config); test `retry-after: 0` rơi về `rateLimitBackoffMs`; thêm test `/health` 404/unknown path + `POST` sai JSON trả 400 (đã có code, chưa test).
2. `web-probe`: thêm `--max-bytes`? thêm dò `/.docker/config.json`, `/web.config`, `/appsettings.json`; test `--path-list` với file không tồn tại (hiện silently bỏ — thêm cảnh báo stderr + test).
3. `tool-router`: thêm `ad-enum` đã có; còn thiếu `kerberoast`? `asrep`? thêm intent `kerberoast`? hoặc `ldap-passback`? chọn `secretsdump` (DCSync/SAM/LSA) + `golden-ticket`? gộp thành `ad-cred-dump`.
4. `knowledge/19-cheatsheet-report-bugbounty.md`: quy trình report bug bounty (CVSS, impact, PoC tối thiểu, mẫu báo cáo, dupe check) hoặc `19-cheatsheet-linux-privesc.md`.
5. `eval`: thêm `--fail-under` vào `know`? đã có; thêm `--list-probes` in danh sách id/category/prompt ngắn; test offline.
6. `verify-all`: thêm kiểm `knowledge/README.md` liệt kê đủ mọi file `knowledge/*.md` (trừ README) — script nhỏ hoặc mở rộng lint-markdown.
