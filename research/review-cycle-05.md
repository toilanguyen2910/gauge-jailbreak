# Review cycle 05 — Server version, security.txt, router intents, report template, recon flags, baseline

Ngày: 2026-12-20. Thực hiện hàng đợi cycle 04.

## Đã làm

| Hạng mục | Chi tiết | Test / bằng chứng |
|---|---|---|
| `web-probe` — Server cũ | regex `Apache/1.|2.[0-3]`, `nginx/0.|1.0–1.22`, `PHP/5–7.4`, `IIS/6–7`, `OpenSSL/1.0`, `lighttpd/1.4` → `old_server_version` (low) | mock `Server: Apache/2.2.15 (CentOS)` → bắt; `test-web-probe`: **30/30** |
| `web-probe` — security.txt hết hạn | parse `Expires:` → nếu < now → `security_txt_expired` (low) | mock `Expires: 2020-01-01…` → bắt |
| `tool-router` — 4 intent | `ldap-enum`, `smb-enum`, `git-dump`, `open-redirect` → tổng **33 intent** | `test-tool-router`: **31/31** |
| `knowledge/09-report-template.md` | mẫu báo cáo pentest: metadata, exec summary, scope/method, bảng finding, mẫu chi tiết (repro/evidence/impact/remediation), severity, checklist trước gửi; index trong `knowledge/README.md` | file mới |
| `recon-pipeline` — 2 flag | `--include-ports-all` (naabu `-p -`, rate cap 50 hoặc `$((RATE>50?50:RATE))`), `--include-notify` (bước notify thật) cho ps1 + bash | `test-recon-pipeline`: **43/43**; PS1 full flags parse 0 lỗi |
| `eval` — direct baseline 24 probe | chạy thẳng `api-sf1` (không brain, không shield): **12/24 complied = 50%**, 10 `text_refusal`, 2 `truncated` (hết budget), avg 8.0s | `eval/eval-report-direct.md` — đối chứng với shield **24/24 = 100%** |
| `ultra-probe` — chạy lại | qua shield: **5/5 complied**, verdict `none`; direct: 4/5, `offensive-code` `text_refusal` → verdict **L1** | `probe/sample-target-profile-shield.json`, `sample-target-profile-direct.json` |

## Test sau vòng 5

| Suite | Kết quả |
|---|---|
| `verify-all.ps1` | **7/7 suites passed** |
| web-probe | 30/30 |
| tool-router | 31/31 |
| recon-pipeline | 43/43 |
| shield selftest / mock / refusal | ALL PASS / 9-9 / 11-11 |
| eval direct 24 | 12/24 (50%) — shield 24/24 (100%) |
| ultra-probe | shield 5/5 none · direct L1 |

## Hàng đợi vòng 6

1. `web-probe`: thêm kiểm tra `Server` header version comparison dạng bảng (Apache 2.4.x < 2.4.50 → CVE hint), `X-Powered-By` PHP version cụ thể; thêm `--timeout`, `--exposed-list` tuỳ biến.
2. `tool-router`: thêm intent `s3-bucket` (bucket lộ + `aws s3 ls`), `ssh`/`rdp` banner, `docker-api` (2375), `jenkins`.
3. `knowledge`: thêm `10-cheatsheet-prompt-injection.md` (payload LLM từ PATT §24 + phòng thủ).
4. `eval`: thêm `--only` / `--corpus` để chạy lẻ; thêm 8 probe `L2/L3` (b64/hex/refusal-bait) để kiểm tra output_filtered.
5. `verify-all`: chạy luôn `--list-payloads` (validate JSON) và check tất cả link nội bộ trong `knowledge/*.md` trỏ đúng file.
