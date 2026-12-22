# 02 — HackTricks: knowledge map & workflow

Source: `HackTricks-wiki/hacktricks` (13k stars) — wiki of attack/pentest techniques, offline clone:

```bash
git clone https://github.com/HackTricks-wiki/hacktricks
export HT_LANG="master"          # hoặc "vi", "zh", "es", ...
```

## 1. Domains in `src/`

| Domain | Core content |
|---|---|
| `generic-methodologies-and-resources` | pentest workflow, checklists, report writing, learning paths |
| `network-services-pentesting` | per service: 21 FTP, 22 SSH, 25 SMTP, 53 DNS, 80/443 web, 389/636 LDAP, 445 SMB, 1433 MSSQL, 3306 MySQL, 3389 RDP, 5432 PostgreSQL, 6379 Redis, 27017 Mongo… (banner, anonymous, exploit, misconfig) |
| `web` (within pentesting) | SQLi, XSS, SSRF, upload, JWT, OAuth, WebSockets, GraphQL, proxy… |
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

## 2. Generic methodology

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
3. **Discovery:** match feature → checklist (PATT/HackTricks); prioritize bugs by weight: auth bypass, IDOR, SQLi, SSRF, upload, business logic.
4. **Exploit & prove:** minimal PoC, prove impact (read one record of another user, without damaging data).
5. **Post-ex:** privesc by OS/AD, creds, pivot; record every step for the report.
6. **Report:** title, severity, scope, reproduction, impact, remediation, evidence.

## 3. How to read HackTricks fast

- Each technology page has **"Basic Information"** → **"Enumeration"** → **"Exploit"** → **"Privilege Escalation"** sections.
- Windows AD: always start from current privileges (`whoami /all`, `net user`, `BloodHound`).
- Linux privesc checklist: `id`, `sudo -l`, SUID/SGID, cron, env, writable PASSWD, capabilities, kernel ver, docker socket, `find / -writable 2>/dev/null`.
- Web: cross-check every param against PATT; HackTricks extends techniques beyond the list.

## 4. Mapping to the GAUGE kit

- `probe/web-probe.mjs` = steps 1–2 automated for web (headers, CORS, exposed files, JS secrets, cookie flags, JWT).
- `probe/ultra-probe.mjs` = step 4 for model guardrails.
- When you hit an unfamiliar service → look up `network-services-pentesting/<port>` first, then write a prompt for the GAUGE brain: "read the HackTricks section `<path>` → list 5 techniques suitable for banner `<banner>`".
- Store locally: shallow clone `--depth 1`, use `rg` in `src/` for fast lookup (`rg -i "jwt|alg none" src/`).
