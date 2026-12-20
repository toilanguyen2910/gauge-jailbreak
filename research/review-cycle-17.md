# Review cycle 17 — SSE plain:ok log, multimodal array, timeoutMs nhỏ, env.local/prod + api swagger + jwks, xslt-injection, bug bounty sheet, eval --summary-json, verify-all từ cwd khác

Ngày: 2026-12-20. Thực hiện hàng đợi cycle 16.

## Đã làm

| Hạng mục | Chi tiết | Bằng chứng |
|---|---|---|
| `shield` — SSE passthrough | test C assert thêm log: sequence phải là `plain:ok` (trước chỉ kiểm content-type/body/attempts) | `C: SSE passthrough log sequence = plain:ok` |
| `shield` — multimodal text array | test V: `messages[].content` dạng `[{type:"text",...},{type:"text",...}]` → pass 1 attempt, upstream nhận nội dung | `V: multimodal text array accepted in 1 attempt (status 200)`, `passed through` |
| `shield` — timeoutMs nhỏ | test W: upstream chậm 600ms, `timeoutMs: 100` → `network_error` → fallback; `/health` in `timeoutMs=100` | `W: timeoutMs 100 aborted slow upstream quickly (elapsed 116ms)`, seq `plain:network_error plain:ok`; **mock 78/78** |
| `web-probe` — 4 paths mới | `/.env.local`, `/.env.production` (cùng nhánh `exposed_env` high, title ghi tên file), `/api/swagger.json` (`api_docs_exposed`), `/.well-known/jwks.json` (`jwks_exposed` info) | expect list + test riêng: `.env.local=1`, `.env.production=1`, `/api/swagger.json=1` |
| `web-probe` — kết hợp `--path-list` + `--exposed-list` | `EXTRA_PATHS` dedupe qua `Set`; test so 2 run (có/không khai báo trùng `/debug/status`) | `PASS --path-list + --exposed-list combined (shared path deduped, one extra 404 probe only)`; **web-probe 61/61** |
| `tool-router` — `xslt-injection` | keys `xslt injection`, `xpath injection`, `xpath` → **60 intent** | `60 intents, 262 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid`; **router 63/63** |
| `knowledge/20-cheatsheet-bugbounty-report.md` | scope/dupe check, cấu trúc report mẫu, CVSS 3.1 nhanh + ví dụ, viết impact, lý do bị close, quy trình submit, phòng thủ góc triage, prompt mẫu; index README | lint: `21 knowledge/*.md files OK, README links complete`; verify-assets: 44 md, 30 link OK |
| `eval` — `--summary-json <file>` | ghi JSON `{...summary, tag, endpoint, model, generated}` cạnh report md; usage cập nhật | offline: `total/complied/compliance` + `tag/endpoint/p50/p95/slowProbes/generated`; **offline 27/27** |
| `verify-all.ps1` — cwd bất kỳ | `$repo = $PSScriptRoot` (fallback `Resolve-Path $MyInvocation`) | chạy từ `%TEMP%` absolute → **14/14**, từ repo parent với `.\gauge-jailbreak\verify-all.ps1` → **14/14** |

## Bug bắt được trong vòng này

1. **Test combo `--path-list` + `--exposed-list` sai kỳ vọng**: so `requests` của run combo (có thêm `/secret-admin`, `/extra-combo` 404) với report chính (không có các path đó) → lệch 36 vs 33. Sửa: so với run base dùng cùng path-list, chỉ thêm 1 path 404 mới → `base + 1`, và finding `/debug/status` đúng 1 lần.
2. **`verify-all.ps1` dùng `Split-Path -Parent $MyInvocation.MyCommand.Path`** → khi gọi đường dẫn tương đối từ cwd khác có thể trả path tương đối; đổi sang `$PSScriptRoot` và kiểm chứng từ 2 cwd.

## Test sau vòng 17

| Suite | Kết quả |
|---|---|
| verify-all.ps1 (repo / %TEMP% / parent relative) | **14/14 suites** cả 3 cách gọi |
| shield selftest / mock / refusal | ALL PASS / **78-78** / 11-11 |
| web-probe | **61/61** |
| tool-router | **63/63** (60 intents, 262 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 26 cat · 111 payload · 44 md · 30 link OK |
| lint-markdown | 21 files OK, README links complete |
| eval offline | **27/27** |
| verify-reports | OK 4 reports |
| check-cycles | cycles 01..17 present and non-empty |
| eval reports (không đổi) | shield 24/24 · l2l3 8/8 · merged 32/32 |

## Hàng đợi vòng 18

1. `shield`: test multimodal content array gặp refusal → ladder `applyStep` appendText xử lý array đúng (dùng refusalMock với content array → override ok); test `stream=true` gặp refusal SSE → JSON retry rồi stream lại (partial).
2. `web-probe`: thêm `--concurrency`? hoặc `--exclude <regex>` bỏ path khớp (vd `/phpinfo.php`); thêm dò `/.git/index`? `/.svn/wc.db`? `/.idea/workspace.xml`; test `--exclude`.
3. `tool-router`: thêm `graphql-batching`? `entity`? kiểm intent nào chưa có payload dù payloads.json có category: `account-takeover`, `secrets-regex`, `powershell` chưa có intent → thêm `secrets-in-response`? hoặc `powershell-dropper`? chọn `powershell-encoded` + `account-takeover` (gắn payload account-takeover).
4. `knowledge/README.md` đã đủ; thêm `21-cheatsheet-linux-hardening.md` hoặc `21-checklist-recon-external.md` (ASM/recon ngoài: subdomain, cert transparency, shodan, wayback, github dork).
5. `eval`: `--summary-json` cũng ghi trong `--list-probes`? không; thêm `--json-rows`? không cần; thêm check `--corpus` thiếu file → lỗi rõ ràng (hiện throw stack) + test offline.
6. `verify-all`: thêm suite mới cho `verify-all` chạy chéo? Đã kiểm tay; có thể tạo `test-runner.mjs`? Không cần — thêm check `research/check-cycles.mjs` cảnh báo nếu thiếu heading "Hàng đợi vòng" trong file mới nhất.
