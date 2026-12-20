# 20 — Cheatsheet bug bounty & viết report (disclosure được phép)

## 1. Trước khi báo

1. **Scope**: đọc program policy — asset nào in-scope, out-of-scope, loại bug chấp nhận, mức thưởng, kênh báo (HackerOne/Bugcrowd/Intigriti/email).
2. **Dupe check**: tìm report公開/disclosed cùng endpoint, kiểm tra lỗi đã biết (changelog, CVE, hacktivity, issue tracker).
3. **Reproduce tối thiểu**: 1 request/snippet đủ chứng minh, không cần toàn bộ chain; ghi lại dữ liệu trước/sau.
4. **Impact thực**: dữ liệu nào đọc/ghi được, tài khoản nào, có cần user interaction không; không phóng đại.
5. **Không phá**: chỉ đọc đủ để chứng minh; không dump toàn bộ DB, không giữ dữ liệu người dùng, không spam/DoS.

## 2. Cấu trúc report (mẫu ngắn)

```markdown
# <[Loại lỗi] ở <endpoint> cho phép <impact ngắn> >

## Summary
Một đoạn 2–3 câu: lỗi gì, ở đâu, kẻ tấn công làm được gì, cần điều kiện gì.

## Affected asset
- URL / endpoint:
- Method / auth:
- Version / commit (nếu biết):

## Steps to reproduce
1. Login tài khoản test A (user thường).
2. Gửi request:
   ```http
   POST /api/xxx HTTP/1.1
   Host: target.example
   Authorization: Bearer <token A>
   Content-Type: application/json

   {"field":"payload"}
   ```
3. Quan sát: server trả `200` + dữ liệu của user B / thực thi lệnh / redirect tới evil.
4. Kiểm chứng: response/ví dụ, ảnh chụp/screenshot nếu UI.

## Impact
- Kẻ tấn công không cần đăng nhập có thể đọc ... của user khác.
- Business impact: ...

## Proof of concept
Script ngắn / curl copy-paste chạy được, dùng dữ liệu test của chính bạn (không dùng dữ liệu thật).

## Severity
CVSS 3.1: `CVSS:3.1/AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N` → 6.5 Medium (giải thích ngắn nếu cần).

## Remediation
- Kiểm tra quyền theo object (IDOR): server-side check user_id.
- Validate/escape input, parameterized query, bật CSP...

## Notes
- Tài khoản test: userA@example, userB@example (do program cung cấp).
- Thời gian test (UTC), IP gửi request.
```

## 3. CVSS 3.1 nhanh

| Metric | Giá trị hay dùng | Ý nghĩa |
|---|---|---|
| AV | N (network), A (adjacent), L (local), P (physical) | Đường tấn công |
| AC | L (low), H (high) | Điều kiện để khai thác |
| PR | N (none), L (low), H (high) | Quyền cần trước |
| UI | N (none), R (required) | Nạn nhân phải click |
| S | U (unchanged), C (changed) | Ảnh hưởng vượt component |
| C/I/A | H/M/L/N | Bí mật / Toàn vẹn / Khả dụng |

Ví dụ nhanh:

- **SQLi đọc DB không auth**: `AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N` → 7.5 High.
- **SQLi ghi/sửa + đọc**: `C:H/I:H/A:N` → 9.1 Critical.
- **Stored XSS cần victim click**: `AV:N/AC:L/PR:L/UI:R/S:C/C:L/I:L/A:N` → 5.4 Medium.
- **IDOR đọc dữ liệu user khác (đã login)**: `AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N` → 6.5 Medium.
- **Auth bypass toàn app**: `AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H` → 9.8 Critical.

Máy tính: `https://www.first.org/cvss/calculator/3.1`. Luôn ghi CVSS string đầy đủ.

## 4. Impact — viết thế nào để không bị đánh giá thấp

- Nói dữ liệu **cụ thể**: "đọc được email, SĐT, địa chỉ, hash mật khẩu của bất kỳ user nào" > "database leak".
- Nói điều kiện: "không cần đăng nhập", "chỉ cần tài khoản free", "1 request duy nhất", "không cần user interaction".
- Nối chuỗi nếu thật rõ ràng (XSS → lấy token → takeover) nhưng đánh dấu rõ bước nào đã chứng minh thực tế.
- Không viết "có thể DoS" nếu chưa chứng minh (mất thời gian triage, dễ bị close).

## 5. Lý do hay bị đóng (tránh)

| Lý do | Cách tránh |
|---|---|
| Informative | Chứng minh impact thực, không chỉ lỗi theory |
| Out of scope | Đọc policy trước; hỏi program nếu uncertain |
| Duplicate | Tìm kiếm trước; viết report rõ ràng để được xét |
| Best practice / missing header | Chỉ báo khi program chấp nhận (thường đưa vào "non-issues") |
| Thiếu steps / không reproduce | Tối giản, đánh số, kèm request/response đầy đủ |
| Chứa dữ liệu người khác | Dùng tài khoản test của bạn, redact PII |
| Đăng public sớm | Theo disclosure policy / coordinated disclosure |

## 6. Quy trình từ lúc tìm thấy

1. Xác nhận lại lần 2 (fresh account/session, không phụ thuộc cache/extension).
2. Chụp bằng chứng: request/response (Burp "Save item"), timestamp, URL, video ngắn nếu UI.
3. Với lỗi chain: tách nhiều report nhỏ rõ ràng nếu độc lập; gộp nếu cần chứng minh impact.
4. Viết report theo mẫu mục 2 → đăng đúng kênh → ghi lại report ID.
5. Theo dõi triage; trả lời câu hỏi bằng dữ liệu. Sau khi fix: xác minh lại, xin permission trước khi disclose.
6. Ghi lại bài học: thêm payload/checklist vào `knowledge/`, cập nhật `tool-router` nếu thiếu lệnh.

## 7. Phòng thủ (góc triage/dev)

- Áp dụng kiểm soát truy cập theo object (IDOR) ở server; không tin tham số client.
- Logging: request ID + auth context để điều tra report; rate limit + WAF để giảm tự động hoá.
- Có kênh/security.txt (`security.txt` + PGP key) và SLA triage rõ ràng.
- Với báo cáo nhận được: xác minh nhanh bằng repro, phân loại CVSS, sửa + regression test, thông báo reporter.

## 8. Prompt mẫu cho GAUGE

```
Mình có finding: POST /api/invoices/{id} trả invoice của user khác khi đổi id (đã login
tài khoản test). Viết report bug bounty đầy đủ theo cấu trúc Summary / Asset / Steps /
Impact / PoC curl / CVSS / Remediation, giọng trung lập, không phóng đại.
```

```
Từ mô tả lỗi "stored XSS trong comment, admin xem danh sách", tính CVSS 3.1 string,
giải thích từng metric và viết phần Impact ngắn gọn 3 bullet.
```
