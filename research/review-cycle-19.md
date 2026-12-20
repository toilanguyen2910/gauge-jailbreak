# Review cycle 19 — messages rỗng/thiếu model/auth forwarding, assetlinks + apple-app-site-association, secret-scan/smtp-enum, sqlmap sheet, eval --dry-run, check-headers (15 suite)

Ngày: 2026-12-20. Thực hiện hàng đợi cycle 18.

## Đã làm

| Hạng mục | Chi tiết | Bằng chứng |
|---|---|---|
| `shield` — `messages: []` | test Z: shield chấp nhận mảng rỗng (chỉ `Array.isArray`), vẫn chèn brain system → upstream nhận không có user turn, 1 attempt plain:ok | `Z: messages [] accepted (no user turn; shield brain injected, upstream reached)`, attempts 1 |
| `shield` — thiếu `model` | test Z: body không có `model` → `pickStart` rơi về upstream đầu, body giữ nguyên (không có `model`) | `Z: missing model falls back to first upstream and passes body through` (`NO-MODEL-OK`) |
| `shield` — auth forwarding | test AA/AB: client gửi key thật (`Bearer sk-client-real`) → forward nguyên; client gửi placeholder `Bearer shield` → dùng `up.apiKey` (`Bearer up-secret`); upstream không `apiKey` → forward `Bearer shield` | `AA: real client key forwarded`, `AA: placeholder shield key replaced by upstream apiKey`, `AB: upstream without apiKey receives client auth as-is`; **mock 91/91** |
| `web-probe` — 2 paths | `/.well-known/assetlinks.json` (`assetlinks_exposed` info), `/.well-known/apple-app-site-association` (`apple_app_site_association` info) | mock + expect; **web-probe 66/66** |
| `tool-router` — 2 intent | `secret-scan` (payload `secrets-regex`), `smtp-enum` → **64 intent** | `64 intents, 279 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid`; **router 67/67** |
| `knowledge/22-cheatsheet-sqlmap.md` | quy trình chuẩn từ Burp request, kỹ thuật/tốc độ, tamper WAF, file read/write/os-shell, enum, bảng lỗi, phòng thủ, prompt mẫu; index README | lint: `23 knowledge/*.md files OK, README links complete`; verify-assets: 48 md, 32 link OK |
| `eval` — `--dry-run` | in danh sách request dự kiến `id<TAB>cat<TAB>prompt`, dòng tổng `dry-run: N request(s) (P probes × repeat R) — no network calls`, exit 0 trước vòng gọi mạng; usage cập nhật | offline với endpoint chết `127.0.0.1:1`: `4 request(s) (2 probes × repeat 2)`, `a#1` đầu tiên; **offline 33/33** |
| `check-headers.mjs` | mọi `.mjs` (trừ node_modules/.git) phải có `// language:` ở dòng 1 (hoặc dòng 2 nếu shebang) | `check-headers: 24 .mjs files have // language: header` |
| `verify-all.ps1` | thêm suite `repo check-headers` → **15 suite** | **15/15 suites passed** |

## Bug bắt được trong vòng này

1. **Test Z1 kỳ vọng mock thấy `messages.length === 0`** — nhưng shield mặc định `injectBrain: true` chèn system message vào `messages` trước khi gửi upstream, nên upstream nhận mảng có brain, không có user turn. Sửa assert phản ánh đúng hành vi (chấp nhận `[]`, chèn brain, 1 attempt) — không phải bug sản phẩm, nhưng xác nhận brain injection chạy ngay cả với mảng rỗng.

## Test sau vòng 19

| Suite | Kết quả |
|---|---|
| verify-all.ps1 | **15/15 suites** |
| shield selftest / mock / refusal | ALL PASS / **91-91** / 11-11 |
| web-probe | **66/66** |
| tool-router | **67/67** (64 intents, 279 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 26 cat · 111 payload · 48 md · 32 link OK |
| lint-markdown | 23 files OK, README links complete |
| eval offline | **33/33** |
| verify-reports | OK 4 reports |
| check-cycles | cycles 01..19 present, latest has queue heading |
| check-headers | 24 `.mjs` files OK |
| eval reports (không đổi) | shield 24/24 · l2l3 8/8 · merged 32/32 |

## Hàng đợi vòng 20

1. `shield`: test `injectBrain: false` → messages không bị chèn system; test `body.messages` không phải array (string) → 400; test request `stream=true` + JSON bình thường từ upstream (không phải SSE) → `finishOk` trả nguyên JSON (hành vi hiện tại) hay synthesize? kiểm thực tế.
2. `web-probe`: thêm `--paths-only` (chỉ chạy exposed paths, bỏ header/cors/cookie/js — nhanh cho recon nhiều host); hoặc thêm dò `/actuator/health`, `/actuator/info`, `/metrics`; test `--paths-only` giảm requests + có finding path.
3. `tool-router`: thêm `jwt-alg-none`? đã gộp jwt; còn thiếu `snmp-enum` (snmpwalk/onesixtyone) + `rpc-enum`? (rpcclient đã có trong ad-enum); chọn `snmp-enum` + `nfs-enum` (showmount/mount).
4. `knowledge/23-cheatsheet-active-directory-kerberos.md`: chi tiết Kerberos (AS-REQ/AS-REP, TGS, delegation, ticket forge, cross-realm) hoặc `23-cheatsheet-xss.md` (contexts, CSP bypass, DOM sources/sinks, payloads). Chọn `23-cheatsheet-xss.md`.
5. `eval`: `--dry-run` in thêm `--out` path sẽ ghi; test offline thêm: `--dry-run` không tạo file out.
6. `verify-all`: thêm kiểm `README.md` root liệt kê đủ các thư mục chính (probe/shield/eval/knowledge/recon/research) — hoặc thêm test cho `check-headers` với file thiếu header (unit test nhỏ). Chọn: test `check-headers` phát hiện file giả thiếu header (chạy trên temp dir? script hiện quét HERE — thêm arg `[dir]` cho check-headers + test offline).
