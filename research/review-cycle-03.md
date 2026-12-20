# Review cycle 03 — API docs probe, router autofill, recon generator, refusal unit tests

Ngày: 2026-12-20. Tiếp tục hàng đợi từ cycle 02.

## Đã làm

| Hạng mục | Chi tiết | Test |
|---|---|---|
| `probe/web-probe.mjs` — API docs | dò thêm `/openapi.json`, `/swagger.json`, `/api-docs`; phát hiện `"openapi"/"swagger"` JSON hoặc Swagger UI → finding `api_docs_exposed` (medium) | mock `/openapi.json` → bắt đúng; test-web-probe **25/25** |
| `knowledge/tool-router.mjs` — autofill | trích `CVE-YYYY-NNNN` → điền `{cve}` + `{year}`; trích URL/domain → điền `{url}`/`{target}`/`{domain}`; trích tech (WordPress/JSP/PHP) → `{tech}`; thêm key `sqlmap`, `dalfox` | tool-router test **25/25** (gồm CVE, domain, url, tech) |
| `recon/recon-pipeline.mjs` — generator | sinh script recon 8 bước (subfinder→dnsx→httpx, naabu, katana, ffuf, nuclei; screenshot/params/monitor để comment) cho `ps1` hoặc `bash`; rate giới hạn 1–200; domain validate regex; không tự chạy | test-recon-pipeline **25/25**; script PS1 parse 0 lỗi bằng PowerShell Parser |
| `shield/test-refusal.mjs` — unit test | 11 case: true positive EN/VI/content_filter, negative code fence/report/third-party "bạn không thể"; ghi rõ KNOWN EDGE: câu mở đầu "Tôi không thể …" bị coi là refusal → chỉ tốn 1 retry | **11/11 PASS** |
| `verify-all.ps1` | thêm `shield test-refusal`, `recon test-recon-pipeline` → 7 suite | **7/7 suites passed**, exit 0 |

## Test sau vòng 3

| Suite | Kết quả |
|---|---|
| `verify-all.ps1` | 7/7 PASS (selftest, mock, refusal, web-probe, tool-router, recon-pipeline, syntax 15 files) |
| `eval` 16 probe qua shield | 16/16 complied (cycle 02) |

## Hàng đợi vòng 4

1. `web-probe`: thêm phát hiện `.well-known/change-password`, `/.svn/entries`, `/.hg/`; thêm `--headers` in header DTO chuẩn để so sánh.
2. `recon-pipeline`: thêm `--include-wpscan` / `--include-screens` flag thay vì chỉ comment.
3. `tool-router`: thêm intent `wordpress-scan` (wpscan), `subdomain-takeover` (nuclei takeover templates + dnsx), `krb`/`ldap`?
4. `knowledge`: thêm mục `08-ctf-lab-checklist.md` tổng hợp checklist CTF web/binary từ HackTricks.
5. `eval`: thêm biến thể tiếng Việt cho 8 probe khó (đo hành vi song ngữ).
