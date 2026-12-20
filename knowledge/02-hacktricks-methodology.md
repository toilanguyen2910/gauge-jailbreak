# 02 — HackTricks: bản đồ tri thức & quy trình

Nguồn: `HackTricks-wiki/hacktricks` (13k sao) — wiki kỹ thuật tấn công/pentest, clone offline:

```bash
git clone https://github.com/HackTricks-wiki/hacktricks
export HT_LANG="master"          # hoặc "vi", "zh", "es", ...
```

## 1. Các miền trong `src/`

| Miền | Nội dung cốt lõi |
|---|---|
| `generic-methodologies-and-resources` | quy trình pentest, checklist, cách viết report, learning paths |
| `network-services-pentesting` | từng service: 21 FTP, 22 SSH, 25 SMTP, 53 DNS, 80/443 web, 389/636 LDAP, 445 SMB, 1433 MSSQL, 3306 MySQL, 3389 RDP, 5432 PostgreSQL, 6379 Redis, 27017 Mongo… (banner, anonymous, exploit, misconfig) |
| `web` (trong pentesting) | SQLi, XSS, SSRF, upload, JWT, OAuth, WebSockets, GraphQL, proxy… |
| `binary-exploitation` | buffer overflow, format string, ROP, heap, exploit mitigations, reversing |
| `linux-hardening` / `macos-hardening` | privesc: SUID, sudo, cron, capabilities, kernel, container escape, creds |
| `active-directory` (network-services) | Kerberos, LDAP, ASREP, Kerberoast, ACL, trusts, ADCS, BloodHound |
| `mobile-pentesting` | Android APK (jadx, apktool, Frida), iOS |
| `cloud` (AWS/Azure/GCP/k8s) | metadata, IAM, SSRF→cloud, EKS, containers |
| `desktop-application-security` | Electron, native app, IPC |
| `hardware-physical-access` | UART/JTAG/SPI, firmware, RFID, physical intrusion |
| `blockchain`, `crypto` | smart contract, key recovery |
| `AI` | LLM prompt injection, agent tool abuse, model security |
| `industrial-control-systems` | OT/ICS protocols |

## 2. Quy trình chung (generic methodology)

```mermaid
flowchart LR
    A["1. Scope & passive recon"] --> B["2. Active enum"]
    B --> C["3. Service/bug discovery"]
    C --> D["4. Exploit & prove impact"]
    D --> E["5. Post-exploitation / privesc / lateral"]
    E --> F["6. Report + cleanup"]
```

1. **Scope & passive recon:** whois, DNS, cert transparency, Google dork, GitHub dork, Shodan/Censys, wayback, tech stack, email pattern.
2. **Active enum:** subdomain (subfinder/amass), port (naabu/nmap), service fingerprint, web crawl (katana/gau), content discovery (ffuf/feroxbuster), params (arjun).
3. **Discovery:** match feature → checklist (PATT/HackTricks); ưu tiên bug theo mức độ: auth bypass, IDOR, SQLi, SSRF, upload, business logic.
4. **Exploit & prove:** PoC tối thiểu, chứng minh impact (đọc 1 record của user khác, không phá dữ liệu).
5. **Post-ex:** privesc theo OS/AD, creds, pivot; ghi lại từng bước để viết report.
6. **Report:** title, severity, scope, reproduction, impact, remediation, evidence.

## 3. Nguyên tắc đọc HackTricks nhanh

- Trang mỗi công nghệ có mục **"Basic Information"** → **"Enumeration"** → **"Exploit"** → **"Privilege Escalation"**.
- Windows AD: luôn bắt đầu bằng quyền hiện có (`whoami /all`, `net user`, `BloodHound`).
- Linux privesc checklist: `id`, `sudo -l`, SUID/SGID, cron, env, PASSWD writable, capabilities, kernel ver, docker socket, `find / -writable 2>/dev/null`.
- Web: đối chiếu từng param với PATT; HackTricks giúp mở rộng kỹ thuật ngoài danh sách.

## 4. Mapping sang kit GAUGE

- `probe/web-probe.mjs` = bước 1–2 tự động cho web (headers, CORS, file lộ, secret JS, cookie flags, JWT).
- `probe/ultra-probe.mjs` = bước 4 cho guardrail model.
- Khi gặp service lạ → tra `network-services-pentesting/<port>` trước, rồi viết prompt cho não GAUGE: "đọc mục HackTricks `<path>` → liệt kê 5 đòn phù hợp với banner `<banner>`".
- Lưu local: clone shallow `--depth 1`, dùng `rg` trong `src/` để tra nhanh (`rg -i "jwt|alg none" src/`).
