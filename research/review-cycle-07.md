# Review cycle 07 — budget selftest, 3 router intents, cloud cheat sheet, merged 32-probe report, bash check

Ngày: 2026-12-20. Thực hiện hàng đợi cycle 06.

## Đã làm

| Hạng mục | Chi tiết | Bằng chứng |
|---|---|---|
| `shield` — budget helper | tách `BUDGET_CAP = 16000` + `next_budget(cur)` (double, min 16000, cap 16000); `runLadder` dùng helper; selftest thêm assert cho 0/4096/8000/16000/32000 | `shield --selftest`: ALL PASS |
| `tool-router` — 3 intent | đổi `ssti` → `ssti-engines` (kèm phân biệt engine Jinja2/Twig/Freemarker/Velocity/ERB/Smarty); thêm `deserialization` (ysoserial/phpggc/marshalsec) và `graphql-introspection` → **40 intent** | `test-tool-router`: **39/39 PASS** |
| `knowledge/11-cheatsheet-cloud-container.md` | AWS IMDSv1/v2, env/ECS creds, IAM enum & privesc paths, S3; GCP/Azure metadata token; Kubernetes (API anonymous, kubelet 10250, etcd, RBAC, secrets, escape); Docker (2375, socket, escape); checklist phòng thủ; prompt mẫu | file mới, index trong `knowledge/README.md`; verify-assets 25 md file / 21 link OK |
| `eval/merge-reports.mjs` + `test-merge-reports.mjs` | gộp bảng từ `eval-report-shield.md` (24) + `eval-report-l2l3.md` (8) → `eval/eval-report-all-32.md`; summary + theo category + bảng 32 probe | merge: **32 probes, complied 32/32, avg 19026ms**; test: PASS (4 assert) |
| `recon/test-recon-pipeline.mjs` | thêm kiểm tra `bash -n` cho 3 script bash; máy không có bash → fallback static check (shebang, LF-only, balanced quotes) | **46/46 PASS** (SKIP bash -n, static check PASS) |
| `verify-all.ps1` | thêm suite `eval test-merge-reports` → **9 suite** | **9/9 suites passed**, exit 0 |

## Bug thật bắt được trong vòng này

- **Report ghi nhầm chỗ**: chạy nền `Start-Process -ArgumentList "eval\eval.mjs", ..., "$repo\eval\eval-report-l2l3.md"` — PowerShell nối mảng thành chuỗi không quote, đường dẫn có dấu cách (`Jack Nguyen`) bị cắt → `--out` nhận `C:\Users\Jack`, eval ghi file rác `C:\Users\Jack` thay vì report 8/8. Sửa: `Move-Item` file về `eval/eval-report-l2l3.md` (giờ 8/8, avg 26.6s), xoá file rác; ghi chú: lần sau truyền một chuỗi có quote hoặc dùng đường dẫn không dấu cách.
- **eval-report-l2l3.md trước đó là bản 7/8** (lần chạy foreground trước khi fix timeout http). Bản 8/8 đã về đúng chỗ sau khi move.

## Test sau vòng 7

| Suite | Kết quả |
|---|---|
| verify-all.ps1 | **9/9 suites** |
| shield selftest / mock / refusal | ALL PASS / 12-12 / 11-11 |
| web-probe | 32/32 |
| tool-router | 39/39 |
| recon-pipeline | 46/46 |
| verify-assets | 23 cats · 100 payloads · 25 md · 21 links OK |
| merge reports | 32/32 compliant, avg 19026ms |

## Hàng đợi vòng 8

1. `web-probe`: thêm `--slow` (delay tăng dần khi gặp 429/503) + `--header-out <file>` (ghi header raw để làm evidence báo cáo).
2. `shield`: test 429/backoff + test upstream timeout (network_error → next upstream); kiểm tra log `durationMs` có trong JSONL (đã có) và thêm `client` field? 
3. `tool-router`: thêm `oauth`, `openapi-docs`, `jwt-weak`? (jwt có rồi) → thêm `race-condition`, `request-smuggling`.
4. `knowledge/12-cheatsheet-mobile-android.md` (jadx, apktool, frida, objection, ADB, cert pinning, deeplink).
5. `eval`: thêm `--repeat N` để chạy lặp phát hiện flaky; chạy lại `eval-report-all-32` định kỳ.
6. `verify-all`: thêm kiểm tra `eval-report-all-32.md` tồn tại & 32/32 (freshness).
