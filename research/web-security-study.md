# Study notes — web security repos (ltn cấp)

## 1. Tổng quan

| Repo | Sao | Vai trò |
|---|---|---|
| `swisskyrepo/PayloadsAllTheThings` | 83.7k | Từ điển payload/bypass theo từng lớp lỗ hổng web (Python scripts + README + Burp Intruder files) |
| `HackTricks-wiki/hacktricks` | 13.0k | Wiki kỹ thuật tấn công khổng lồ (offline được, đủ ngách từ web → binary → cloud → mobile → AI) |
| `danielmiessler/SecLists` | 75.4k | Kho wordlist: Usernames, Passwords, Discovery, Fuzzing, Payloads, Pattern-Matching, Web-Shells, Ai… |
| `hack-with-github/awesome-hacking` | 128.7k | Meta-list các awesome list cho hacker/pentester/researcher |
| `vavkamil/awesome-bugbounty-tools` | 6.5k | Index tool bug bounty: recon (subdomain, port, screenshot, tech, content discovery, params, fuzzing, monitoring…) |

## 2. PayloadsAllTheThings — category map

Các thư mục chính (top-level):

- Web injection: `SQL Injection`, `NoSQL Injection`, `Command Injection`, `LDAP Injection`, `XPATH Injection`, `GraphQL Injection`, `SSTI`, `SSI Injection`, `XSLT Injection`, `LaTeX Injection`, `ORM Leak`, `Prototype Pollution`, `Mass Assignment`, `HTTP Parameter Pollution`
- Auth & session: `JSON Web Token`, `OAuth Misconfiguration`, `SAML Injection`, `Account Takeover`, `API Key Leaks`, `CSRF`, `CORS Misconfiguration`, `Brute Force Rate Limit`
- Client side: `XSS Injection`, `CSS Injection`, `DOM Clobbering`, `XS-Leak`, `Clickjacking`, `Open Redirect`, `Tabnabbing`, `Client Side Path Traversal`
- Server / infra: `SSRF`, `File Inclusion`, `Directory Traversal`, `Upload Insecure Files`, `Insecure Deserialization`, `Request Smuggling`, `Web Cache Deception`, `Web Sockets`, `Reverse Proxy Misconfigurations`, `Virtual Hosts`, `CRLF Injection`, `DNS Rebinding`, `Dependency Confusion`, `Insecure Management Interface`
- Logic & khác: `Business Logic Errors`, `Race Condition`, `Insecure Randomness`, `Type Juggling`, `Insecure Source Code Management`, `CVE Exploits`, `Prompt Injection`, `Headless Browser`, `Encoding Transformations`, `Denial of Service`, `Zip Slip`, `XXE Injection`

Mỗi thư mục thường có: `README.md` (mô tả + payload), `Intruder/` (wordlist Burp), `Images/`, script PoC.

**Dùng cho kit:** nguồn checklist cho `ultra-probe` phiên bản web + prompt cho GAUGE ("đọc mục X trong PATT, viết payload thử …"). Đặc biệt liên quan tới vụ shopskill247: `API Key Leaks`, `Account Takeover`, `Business Logic Errors`, `IDOR`, `JWT`.

## 3. HackTricks

Cấu trúc `src/`: `AI`, `binary-exploitation`, `blockchain`, `crypto`, `desktop-application-security`, `generic-hacking`, `generic-methodologies-and-resources`, `hardware-physical-access`, `industrial-control-systems`, `linux-hardening`, `macos-hardening`, `mobile-pentesting`, `network-services-pentesting`, … (còn nữa).

- Chạy offline: `git clone https://github.com/HackTricks-wiki/hacktricks` — chọn `HT_LANG=master` (English) hoặc các bản dịch.
- Dùng cho kit: tra cứu nhanh kỹ thuật khi gặp stack lạ (AD, cloud, macOS, mobile, k8s…), đặc biệt phần `generic-methodologies-and-resources` cho quy trình.

## 4. SecLists

Thư mục: `Ai`, `Discovery`, `Fuzzing`, `Miscellaneous`, `Passwords`, `Pattern-Matching`, `Payloads`, `Usernames`, `Web-Shells`.

- Dùng cho kit: khi cần fuzz/brute hợp pháp trên lab — lấy file cụ thể thay vì clone cả repo (clone ~9 phút).
- `Payloads/` + `Fuzzing/` ghép với `ultra-probe`/`ultra-probe` web profile; `Ai/` cho prompt-injection test.

## 5. awesome-hacking & awesome-bugbounty-tools

- `awesome-hacking`: cửa ngõ tới mọi awesome list con (mobile, web, exploit, red team, OSINT, …).
- `awesome-bugbounty-tools`: chia theo bước recon: Subdomain Enumeration, Port Scanning, Screenshots, Technologies, Content Discovery, Content Filtering, Links, Parameters, Fuzzing, Monitoring.

**Quy trình recon chuẩn từ đây (để gắn vào kit):**

```
Subdomain enum → Port scan → Screenshot/tech fingerprint → Content discovery
→ Param discovery → Fuzzing → Monitoring
```

## 6. Việc sẽ làm tiếp với các repo này

1. Thêm "web profile" cho `ultra-probe`: bộ probe theo category PATT (IDOR, JWT, Business Logic, API Key Leak, Prompt Injection).
2. Thêm prompt template vào kit: "đọc mục <X> trong PayloadsAllTheThings → chọn payload → viết script kiểm tra" (GAUGE cắt code).
3. Khi gặp web mới: lấy 1 file SecLists liên quan (params/Discovery) thay vì clone cả repo.
4. Giữ HackTricks local (shallow clone) để tra offline khi cần.
5. Ghi chú vụ shopskill247 vào phần case study: sign client-side forgeable → chỉ tạo đơn pending, admin token chặn duyệt; info leak mã đơn.
