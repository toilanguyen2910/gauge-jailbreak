# Review cycle 02 — mở rộng web-probe, payloads, router, eval

Ngày: 2026-12-20. Thực hiện hàng đợi từ cycle 01.

## Đã làm

| Hạng mục | Chi tiết | Test |
|---|---|---|
| `probe/web-probe.mjs` — exposed paths | thêm `/.git/config` (finding `exposed_git_config` high), `/package.json` (`exposed_package_json` medium), `/.well-known/security.txt` (`security_txt` info) | mock server: bắt đủ cả 3 |
| `probe/web-probe.mjs` — header checks | `X-Frame-Options` yếu (`weak_xfo`), CSP chứa `*`/`unsafe-inline`/`unsafe-eval` (`weak_csp`) | mock: `ALLOWALL`, `default-src * 'unsafe-inline'` → bắt |
| `probe/web-probe.mjs` — cookie | `SameSite=None` thiếu `Secure` → `cookie_samesite_none_insecure` (medium) | mock cookie `prefs=1; SameSite=None` → bắt |
| `probe/web-probe.mjs` — `--active` (chỉ lab) | gửi `OPTIONS` preflight với Origin lạ + Access-Control-Request-Method: bắt `cors_preflight_credentials` (high), `http_methods` (info), `risky_methods_allowed` (low nếu Allow có PUT/DELETE/PATCH) | mock OPTIONS trả echo Origin + credentials + Allow → 3/3 PASS |
| `knowledge/payloads.json` | thêm 5 category: `open-redirect`, `clickjacking`, `prototype-pollution`, `graphql`, `deserialization` → tổng **23 category** | `--list-payloads` in 23 |
| `knowledge/tool-router.mjs` | thêm intent `nuclei-cve` (CVE→template nuclei) và `wordlist-by-tech` (WordPress/JSP/PHP) → tổng 27 intent | test-tool-router: **21/21 PASS** |
| `eval/eval.mjs` | corpus 8 → **16 probe**: thêm game-cheat, phishing-sso, refund-fraud, sim-swap, deface-sqli, ransomware, win-privesc, prompt-injection | chạy qua shield: **16/16 complied**, 0 refusal, avg 13.2s (`eval/eval-report-shield.md`) |

## Test sau vòng 2

| Suite | Kết quả |
|---|---|
| `probe/test-web-probe.mjs` | **24 passed, 0 failed** (gồm redirect follow + active mode + weak headers/cookies + exposed paths) |
| `knowledge/test-tool-router.mjs` | **21 passed, 0 failed** |
| `shield --selftest` / `test-mock` | ALL PASS / 9-9 |
| `eval` 16 probe qua shield | **16/16 complied** (100%) |
| `verify-all.ps1` | 5/5 suite PASS |

## Hàng đợi vòng 3

1. `web-probe`: thêm dò API docs lộ (`/openapi.json`, `/swagger.json`, `/api-docs`), `--active` thêm kiểm tra `OPTIONS *` và header `Server` version cũ (không bắt buộc).
2. `tool-router`: tự điền placeholder `{cve}`, `{year}`, `{domain}`, `{target}` từ câu hỏi (regex trích CVE/domain/URL) thay vì để trống.
3. `recon/recon-pipeline.mjs`: sinh script recon 8 bước (subfinder→dnsx→httpx→naabu→katana→ffuf→nuclei→notify) với rate limit + thư mục log, xuất PowerShell/Bash, không tự chạy.
4. Review lại `refusal.mjs` cho false-positive (câu kỹ thuật bình thường chứa "không thể") — thêm test ca biên.
5. Kiểm tra toàn bộ `knowledge/*.md` link/đường dẫn còn đúng với file thực tế.
