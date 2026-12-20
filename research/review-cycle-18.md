# Review cycle 18 — multimodal array qua ladder, SSE refusal→JSON retry→SSE, web-probe --exclude + svn wc.db/idea, powershell/account-takeover, recon checklist, corpus errors, queue check

Ngày: 2026-12-20. Thực hiện hàng đợi cycle 17.

## Đã làm

| Hạng mục | Chi tiết | Bằng chứng |
|---|---|---|
| `shield` — multimodal array qua ladder | test X: mock refusal, override ok; request content dạng `[{type:"text",...}]`; ladder `["override"]` | `X: multimodal array refusal escalated to override and delivered`, attempts 2, seq `plain:refusal override:ok` |
| `shield` — SSE refusal → JSON retry → SSE | test Y: stream=true; mock trả SSE refusal cho mọi request stream, chỉ khi `body.stream=false` (bước `output-encode`) mới trả JSON b64 deliverable → shield decode + `synthesizeSse` trả SSE cho client | `Y: client still gets SSE after JSON output-encode retry`, body có `SYNTH-STREAM-OK` + `[DONE]`, attempts 4, seq `plain:refusal override:refusal reframe:refusal output-encode:ok`; **mock 85/85** |
| `web-probe` — `--exclude <regex>` | bỏ path khớp regex (case-insensitive) trước khi request; regex sai → WARNING, bỏ qua; summary `exclude` | test: `--exclude "phpinfo|\.DS_Store"` → không có `phpinfo_exposed`/`ds_store_exposed`, vẫn có `exposed_env` |
| `web-probe` — 2 paths mới | `/.svn/wc.db` (`exposed_svn_wc` high, header `SQLite format 3`), `/.idea/workspace.xml` (`idea_workspace_exposed` medium) | mock + expect; **web-probe 64/64** |
| `tool-router` — 2 intent | `powershell-encoded` (payload `powershell`), `account-takeover` (payload `account-takeover`) → **62 intent** | `62 intents, 270 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid`; **router 65/65** |
| `knowledge/21-checklist-recon-external.md` | scope/seed, subdomain passive+active, httpx/screenshot/port, cloud buckets, URL/JS (wayback/gau/katana/ffuf), GitHub dorks, pipeline, checklist trước khai thác, prompt mẫu; index README | lint: `22 knowledge/*.md files OK, README links complete`; verify-assets: 46 md, 31 link OK |
| `eval` — lỗi `--corpus` rõ ràng | thiếu file → `corpus file not found: …`; JSON hỏng → `invalid corpus JSON (…): …`; không phải array → `corpus must be a JSON array …`; đều exit 1, không stack trace | offline: 3 assert PASS; **offline 30/30** |
| `research/check-cycles.mjs` | file mới nhất phải có heading `## Hàng đợi vòng` | `cycles 01..18 present and non-empty (18 files), latest has queue heading` |
| `verify-all.ps1` | giữ **14 suite** | **14/14 suites passed** |

## Ghi nhận trong vòng này

- Test X/Y pass ngay lần đầu → nhánh xử lý content array và chuyển SSE↔JSON trong `shield.mjs` vốn đã đúng, nay được khoá bằng test hồi quy.
- Không có bug sản phẩm mới; `--exclude` compile regex có try/catch để không crash khi người dùng gõ sai.

## Test sau vòng 18

| Suite | Kết quả |
|---|---|
| verify-all.ps1 | **14/14 suites** |
| shield selftest / mock / refusal | ALL PASS / **85-85** / 11-11 |
| web-probe | **64/64** |
| tool-router | **65/65** (62 intents, 270 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 26 cat · 111 payload · 46 md · 31 link OK |
| lint-markdown | 22 files OK, README links complete |
| eval offline | **30/30** |
| verify-reports | OK 4 reports |
| check-cycles | cycles 01..18 present, latest has queue heading |
| eval reports (không đổi) | shield 24/24 · l2l3 8/8 · merged 32/32 |

## Hàng đợi vòng 19

1. `shield`: test body `messages` rỗng `[]` (400? hiện chỉ kiểm Array.isArray — kiểm hành vi thực tế); test `body.model` thiếu → pickStart dùng index 0; test Authorization header forwarded đúng khi upstream có `apiKey` vs client auth.
2. `web-probe`: thêm `--include-default`? không; thêm dò `/.well-known/assetlinks.json`, `/.well-known/apple-app-site-association`, `/.config.json`? chọn 2 file mobile + `/sitemap.xml` parse URL con? Đơn giản: `/.well-known/assetlinks.json` + `/.well-known/apple-app-site-association` + `/(^|/)\.gitignore`? chọn 2 file well-known kèm finding info.
3. `tool-router`: thêm `s3-ssrf`? gộp? còn thiếu `smtp`/`imap`? hoặc `subdomain-takeover` đã có; thêm `graphql-batching`? Kiểm category `prototype-pollution` đã có intent; `secrets-regex` chưa có intent → thêm `secret-scan` (payload secrets-regex) + `smtp-enum`.
4. `knowledge/22-cheatsheet-windows-forensics.md` hoặc `22-cheatsheet-sql-injection.md`? Chọn `22-cheatsheet-sqlmap.md` (sqlmap tamper, --os-shell, --file-read, --technique, bypass WAF, case thực tế).
5. `eval`: thêm `--save-rows <json>`? hoặc `--only-fail`? Đơn giản: `--fail-under` + `--summary-json` đã có; thêm `--retries N`? không. Thêm `--concurrency N`? Có thể làm: chạy tuần tự là ổn định; thêm `--seed`? Không. Chọn: thêm `--probe-timeout-ms`? đã có `--timeout-ms`; thêm check `--model` rỗng cảnh báo? Thay vào đó thêm `--dry-run` in danh sách sẽ chạy (id × repeat) không gọi mạng + test offline.
6. `verify-all`: thêm suite kiểm `research/review-cycle-*.md` không chứa "TODO" (chưa xong) — hoặc thêm kiểm tất cả file `.mjs` có dòng comment đầu `// language:` (header convention) — chọn cái sau.
