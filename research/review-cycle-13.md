# Review cycle 13 — output-encode escalate test, l2l3 p50 verify, xxe/clickjacking/prototype-pollution intents, K8s/cloud sheet, web-probe --header/--cookie + 3 paths, report freshness

Ngày: 2026-12-20. Thực hiện hàng đợi cycle 12.

## Đã làm

| Hạng mục | Chi tiết | Bằng chứng |
|---|---|---|
| `shield` — test N output-encode truncate | mock trả refusal cho plain/override/reframe, `truncated` (reasoning + finish=length) khi thấy marker `tagged b64` của bước `output-encode`, `ESCALATED-OK` ở bước `neutral-en`; ladder tuỳ biến `["override","reframe","output-encode","neutral-en"]` | seq `plain:refusal override:refusal reframe:refusal output-encode:truncated neutral-en:ok`; `output-encode` chỉ gọi **1 lần** (không budget retry); **mock 50/50** |
| `eval/verify-reports.mjs` — l2l3 p50 | yêu cầu `p50=\d+ms, p95=\d+ms` cho `eval-report-l2l3.md` | `eval-report-l2l3.md: 8 rows, all complied, p50/p95 present` |
| `eval/verify-reports.mjs` — freshness | thêm `--max-age-days N` (default 30): file cũ hơn → `WARNING — <file> is X days old` ra stderr, vẫn pass | test offline: set mtime 45 ngày → WARNING + exit 0 |
| `eval/test-eval-offline.mjs` | thêm test: l2l3 thiếu p50/p95 fail; report stale cảnh báo nhưng pass; fake l2l3 có dòng p50/p95 | **18/18 PASS** |
| `tool-router` — 3 intent | `xxe` (payload `xxe`), `clickjacking` (payload `clickjacking`), `prototype-pollution` (payload `prototype-pollution`) → **53 intent** | `53 intents, 230 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid`; **router 56/56** |
| `web-probe` — `--header "K: V"` (lặp được) | parse mọi `--header`, ghi đè lowercase; merge vào mọi request trong `get()`; summary `customHeaderNames` | mock thấy `x-test: abc`, `x-two: 2` |
| `web-probe` — `--cookie "a=b; c=d"` | set header `cookie` cho mọi request; summary `cookieSet` | mock thấy `cookie: sid=xyz`; **web-probe 46/46** |
| `web-probe` — 3 exposed paths | `/actuator/env` (`actuator_env_exposed` high), `/server-status` (`server_status_exposed` medium), `/.DS_Store` (`ds_store_exposed` low, magic `Bud1`) | mock routes + expect list |
| `knowledge/16-cheatsheet-kubernetes-cloud.md` | enum SA token/RBAC, container escape (privileged/hostPath/docker.sock/hostPID/cgroup), metadata IMDSv1+v2/GCP/Azure, IAM privesc AWS, tools, phòng thủ, prompt mẫu; index README | verify-assets: 36 md, 26 link OK |
| `knowledge/lint-markdown.mjs` | chạy trên 17 file | `17 knowledge/*.md files OK` |
| `verify-all.ps1` | giữ **13 suite** | **13/13 suites passed** |

## Bug bắt được trong vòng này

1. **`test-eval-offline.mjs` trùng khai báo `const old`** (đã có ở test freshness của `verify-report`) → SyntaxError, suite offline chết ngay khi load. Đổi tên `oldReport`.
2. **Kiểm tra intent router**: 3 category trong `payloads.json` chưa có intent tương ứng (`xxe`, `clickjacking`, `prototype-pollution`) → bổ sung; không phát sinh key trùng (230 key unique).

## Test sau vòng 13

| Suite | Kết quả |
|---|---|
| verify-all.ps1 | **13/13 suites** |
| shield selftest / mock / refusal | ALL PASS / **50-50** / 11-11 |
| web-probe | **46/46** |
| tool-router | **56/56** (53 intents, 230 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 25 cat · 108 payload · 36 md · 26 link OK |
| lint-markdown | 17 files OK |
| eval offline | **18/18** |
| verify-reports | OK 4 reports (shield 24, l2l3 8, all-32 32 có p50/p95; direct 12/24) |
| eval reports (không đổi vòng này) | shield 24/24 · l2l3 8/8 · merged 32/32 (p50 12785ms, p95 86254ms) |

## Hàng đợi vòng 14

1. `shield`: test cho `rate_limit` + `Retry-After` header từ upstream (hiện backoff cố định `rateLimitBackoffMs`); thêm `maxSteps` thực sự cắt ladder (test config `maxSteps: 2` → chỉ plain + override).
2. `eval`: ghi `--timeout-ms` mặc định vào usage/help; thêm `--p50`? không cần — thêm cột `p50/p95` vào `eval-report-direct.md` cho đồng nhất? (direct chạy lại sẽ tốn 24 probe ~ vài phút; có thể chỉ merge/verify). Cân nhắc `--only-flaky`? thay vào đó thêm cảnh báo khi `p95 > 2 × timeout` hay latency > 300s.
3. `tool-router`: thêm `mass-assignment`, `command-injection`, `csrf`? (csrf chưa có payload cat → thêm payload category `csrf` vào payloads.json + intent).
4. `knowledge/17-cheatsheet-mobile-ios.md`: iOS recon (class-dump, frida, objection, SSL pinning bypass), hoặc `17-methodology-web-checklist.md` tổng hợp quy trình. Chọn `17-cheatsheet-mobile-ios.md`.
5. `web-probe`: thêm `--basic-auth user:pass` hoặc `--bearer <token>` để probe sau auth; dò thêm `/.git/logs/HEAD`, `/phpinfo.php`, `/.vscode/settings.json`?
6. `verify-all`: thêm bước kiểm tra `research/review-cycle-*.md` tồn tại liên tục (01..13) và không rỗng; hoặc kiểm `README.md` liệt kê đủ file knowledge.
