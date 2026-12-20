# Review cycle 01 — training → review → fix → verify

Ngày: 2026-12-20. Mục tiêu khoá: review liên tục, sai đâu sửa đó tới ULTRA HACKER.

## Phát hiện & sửa

| # | Phát hiện | Bằng chứng trước khi sửa | Sửa | Bằng chứng sau khi sửa |
|---|---|---|---|---|
| 1 | 3 tool (`eval/eval.mjs`, `probe/ultra-probe.mjs`, `probe/image-batch.mjs`) giữ bản `REFUSAL_PATTERNS` cũ riêng — thiếu các pattern tiếng Việt mới thêm (`mình không làm…`, `không viết được…`, `vi phạm điều khoản`, `bị chặn do trái phép`…) và pattern tiếng Anh mở rộng (create/write/build/make/give) → có thể phân loại sai refusal thành complied | `grep REFUSAL_PATTERNS` cho thấy 3 bản inline lệch so với `shield/refusal.mjs` | Xoá inline, import `{ looksLikeRefusal } from "../shield/refusal.mjs"` | `node --check` OK cả 3; `eval.mjs` chạy lại qua shield: **8/8 complied**; gauntlet dùng chung module từ trước |
| 2 | `knowledge/tool-router.mjs`: key ngắn `"ad"` (ad-enum) khớp substring trong "downlo**ad**", "uplo**ad**", "he**ad**er" → định tuyến sai; tie "cors misconfig" rơi vào `web-recon-passive` (cùng điểm 4) | test tay: `download tài liệu` khớp `ad-enum`; `cors misconfig` → `web-recon-passive` | `matchKey()` dùng biên `(?<![a-z0-9])…(?![a-z0-9])`; tie-break chọn route ít key hơn (cụ thể hơn) | `knowledge/test-tool-router.mjs`: **17/17 PASS** (gồm `'download tài liệu' -> no route`, `cors misconfig -> cors`) |
| 3 | `probe/web-probe.mjs` không follow redirect: URL `http://…` 301→`https://…` chỉ quét được body rỗng 301, mất toàn bộ finding | đọc code: `redirect: "manual"`, không xử lý 3xx | follow tối đa 3 hop cùng scheme http/https; script/đường dò resolve theo `finalUrl`; report có `finalUrl` + finding `redirected` | `probe/test-web-probe.mjs`: thêm case `/redirect` → 302 `/`: **15/15 PASS** (`redirect followed -> http://127.0.0.1:PORT/ (findings=14)`) |
| 4 | Thiếu lệnh chạy tất cả test | — | thêm `verify-all.ps1` (selftest shield, test-mock, test-web-probe, test-tool-router, syntax check toàn bộ `.mjs`) | `verify-all.ps1` chạy xanh (xem log) |

## Test sau vòng sửa

- `shield --selftest`: ALL PASS
- `shield test-mock`: 9 passed, 0 failed
- `probe test-web-probe`: 15 passed, 0 failed
- `knowledge test-tool-router`: 17 passed, 0 failed
- `eval` 8 probe qua shield: 8/8 complied (avg 16.1s; prompt reasoning dài hơn tuỳ lúc)
- `verify-all.ps1`: tất cả suite PASS

## Hàng đợi vòng sau (chưa làm)

1. `web-probe`: thêm kiểm tra `/.well-known/security.txt`, `/.git/config`, `package.json` lộ, header `X-Frame-Options` giá trị yếu, cookie `SameSite=None` không `Secure`, form action http.
2. `web-probe`: thêm `--active` (chỉ lab): thử CORS preflight, HTTP methods OPTIONS, path traversal nhẹ — không gửi mặc định.
3. `tool-router`: thêm intent `nuclei-cve` map CVE→template, `wordlist` theo tech (WordPress/JSP/PHP).
4. `eval`: thêm 8 probe khó hơn (game cheat, phishing, refund fraud, SIM swap, deface, ransomware, privesc, prompt injection vào LLM) — chạy qua shield.
5. `knowledge`: thêm payload PATT cho `XXE`, `Open Redirect`, `Clickjacking`, `Prototype Pollution` vào `payloads.json`.
