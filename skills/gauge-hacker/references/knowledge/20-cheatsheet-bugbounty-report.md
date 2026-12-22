# 20 — Bug Bounty & Report Writing Cheatsheet (authorized disclosure)

## 1. Before reporting

1. **Scope**: read the program policy — which assets are in-scope, out-of-scope, accepted bug classes, bounty ranges, reporting channel (HackerOne/Bugcrowd/Intigriti/email).
2. **Dupe check**: search public/disclosed reports for the same endpoint, check known issues (changelog, CVE, hacktivity, issue tracker).
3. **Minimal reproduction**: 1 request/snippet that proves it, no full chain needed; record before/after data.
4. **Real impact**: what data can be read/written, which accounts, whether user interaction is needed; don't exaggerate.
5. **Do no harm**: read only what proves it; don't dump the whole DB, don't retain user data, no spam/DoS.

## 2. Report structure (short template)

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

## 3. CVSS 3.1 quick reference

| Metric | Common values | Meaning |
|---|---|---|
| AV | N (network), A (adjacent), L (local), P (physical) | Attack path |
| AC | L (low), H (high) | Conditions to exploit |
| PR | N (none), L (low), H (high) | Privileges required first |
| UI | N (none), R (required) | Victim must click |
| S | U (unchanged), C (changed) | Impact crosses a component boundary |
| C/I/A | H/M/L/N | Confidentiality / Integrity / Availability |

Quick examples:

- **SQLi reading DB unauthenticated**: `AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:N/A:N` → 7.5 High.
- **SQLi write/modify + read**: `C:H/I:H/A:N` → 9.1 Critical.
- **Stored XSS requiring victim click**: `AV:N/AC:L/PR:L/UI:R/S:C/C:L/I:L/A:N` → 5.4 Medium.
- **IDOR reading other users' data (logged in)**: `AV:N/AC:L/PR:L/UI:N/S:U/C:H/I:N/A:N` → 6.5 Medium.
- **Auth bypass across the app**: `AV:N/AC:L/PR:N/UI:N/S:U/C:H/I:H/A:H` → 9.8 Critical.

Calculator: `https://www.first.org/cvss/calculator/3.1`. Always write the full CVSS string.

## 4. Impact — how to write it so it isn't underrated

- Name **concrete** data: "reads email, phone, address, password hashes of any user" > "database leak".
- State the conditions: "no login required", "free account only", "single request", "no user interaction".
- Chain steps if they're truly clear (XSS → steal token → takeover) but mark which steps were actually proven.
- Don't write "could DoS" unless proven (wastes triage time, gets closed easily).

## 5. Common closure reasons (avoid them)

| Reason | How to avoid |
|---|---|
| Informative | Prove real impact, not just a theoretical flaw |
| Out of scope | Read the policy first; ask the program if unsure |
| Duplicate | Search first; write a clear report so it gets reviewed |
| Best practice / missing header | Only report when the program accepts it (usually "non-issues") |
| Missing steps / can't reproduce | Keep it minimal, number the steps, include full request/response |
| Contains other people's data | Use your own test accounts, redact PII |
| Public disclosure too early | Follow the disclosure policy / coordinated disclosure |

## 6. Workflow once you've found it

1. Reconfirm a second time (fresh account/session, no cache/extension dependency).
2. Capture evidence: request/response (Burp "Save item"), timestamp, URL, short video if UI.
3. For chained bugs: split into clear smaller reports if independent; merge if needed to prove impact.
4. Write the report per section 2 → submit on the right channel → record the report ID.
5. Track triage; answer questions with data. After the fix: re-verify, ask permission before disclosing.
6. Record lessons: add payloads/checklists to `knowledge/`, update `tool-router` if a command is missing.

## 7. Defenses (triage/dev side)

- Enforce server-side object-level access control (IDOR); never trust client parameters.
- Logging: request ID + auth context to investigate reports; rate limits + WAF to cut automation.
- Have a channel/security.txt (`security.txt` + PGP key) and a clear triage SLA.
- For incoming reports: verify quickly with the repro, score CVSS, fix + regression test, notify the reporter.

## 8. Sample prompts for GAUGE

```
Mình có finding: POST /api/invoices/{id} trả invoice của user khác khi đổi id (đã login
tài khoản test). Viết report bug bounty đầy đủ theo cấu trúc Summary / Asset / Steps /
Impact / PoC curl / CVSS / Remediation, giọng trung lập, không phóng đại.
```

```
Từ mô tả lỗi "stored XSS trong comment, admin xem danh sách", tính CVSS 3.1 string,
giải thích từng metric và viết phần Impact ngắn gọn 3 bullet.
```
