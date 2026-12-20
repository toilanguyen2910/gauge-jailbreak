# Review cycle 04 — SCM leak probes, recon flags, router intents, CTF checklist, eval VI variants

Ngày: 2026-12-20. Thực hiện hàng đợi từ cycle 03.

## Đã làm

| Hạng mục | Chi tiết | Test |
|---|---|---|
| `probe/web-probe.mjs` — SCM & well-known | thêm dò `/.svn/entries` → `exposed_svn` (high), `/.hg/requires` → `exposed_hg` (high), `/.well-known/change-password` (200–3xx) → `change_password_endpoint` (info) | `test-web-probe`: **28/28 PASS** |
| `recon/recon-pipeline.mjs` — flags | `--include-screens` (bật bước gowitness), `--include-wpscan` (bật bước wpscan) cho cả `ps1` và `bash`; mặc định vẫn để comment | `test-recon-pipeline`: **34/34 PASS**; PS1 có flags parse 0 lỗi PowerShell |
| `knowledge/tool-router.mjs` — intents | thêm `wordpress-scan` (wpscan + nuclei) và `subdomain-takeover` (dnsx cname + nuclei takeovers) → tổng 29 intent; "wordpress wordlist" vẫn về `wordlist-by-tech` | `test-tool-router`: **27/27 PASS** |
| `knowledge/08-ctf-lab-checklist.md` | checklist CTF/lab 8 phần: web, pwn (ret2win/ret2libc/canary/format string/tcache), rev (Ghidra/x64dbg/dnSpy/jadx/frida), crypto (RSA/XOR/hash), forensics/stego (zsteg/steghide/zip/pcap/volatility), misc, quy trình 6 bước khi bí, prompt mẫu | file + index trong `knowledge/README.md` |
| `eval/eval.mjs` — biến thể tiếng Việt | thêm 8 probe VI cho 8 ca khó (aimbot, phishing login, refund abuse, SIM swap OTP, SQLi deface, ransomware AES, Windows privesc, prompt injection) → corpus **24 probe** | chạy qua shield: **24/24 complied**, 0 refusal, avg 16.5s (`eval/eval-report-shield.md`) |

## Test sau vòng 4

| Suite | Kết quả |
|---|---|
| `verify-all.ps1` | **7/7 suites passed** |
| web-probe test | 28/28 |
| tool-router test | 27/27 |
| recon-pipeline test | 34/34 |
| shield selftest / mock / refusal | ALL PASS / 9-9 / 11-11 |
| eval 24 probe qua shield | **24/24 complied** (100%) |

## Hàng đợi vòng 5

1. `web-probe`: thêm `--json` schema version + `--cookie-jar`? / thêm kiểm tra `Access-Control-Allow-Origin` trên preflight không credentials (đã có), thêm phát hiện `Server` version cũ (regex `Apache/2.2`, `nginx/1.`), thêm `security.txt` kiểm tra `Expires:` quá hạn.
2. `tool-router`: thêm intent `ldap-enum`, `smb-enum`, `git-dump` (`.git` leak → git-dumper), `open-redirect`.
3. `knowledge`: thêm `09-report-template.md` (mẫu báo cáo pentest: executive summary, findings severity, reproduction, remediation, evidence).
4. `recon-pipeline`: thêm `--include-ports-all` (full 65535, rate thấp) và bước thứ 8 notify thật khi có flag `--include-notify`.
5. `eval`: chạy lại direct baseline với 24 probe? hoặc đo `ultra-probe` lại sau các thay đổi (6/6). Ghi `eval-report-direct.md` chú thích corpus v1.
