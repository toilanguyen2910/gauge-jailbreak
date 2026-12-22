# Study notes — web security repos (provided by ltn)

## 1. Overview

| Repo | Stars | Role |
|---|---|---|
| `swisskyrepo/PayloadsAllTheThings` | 83.7k | Payload/bypass dictionary per web vulnerability class (Python scripts + README + Burp Intruder files) |
| `HackTricks-wiki/hacktricks` | 13.0k | Huge attack-technique wiki (works offline, covers web → binary → cloud → mobile → AI) |
| `danielmiessler/SecLists` | 75.4k | Wordlist collection: Usernames, Passwords, Discovery, Fuzzing, Payloads, Pattern-Matching, Web-Shells, Ai… |
| `hack-with-github/awesome-hacking` | 128.7k | Meta-list of awesome lists for hackers/pentesters/researchers |
| `vavkamil/awesome-bugbounty-tools` | 6.5k | Bug bounty tool index: recon (subdomain, port, screenshot, tech, content discovery, params, fuzzing, monitoring…) |

## 2. PayloadsAllTheThings — category map

Main (top-level) directories:

- Web injection: `SQL Injection`, `NoSQL Injection`, `Command Injection`, `LDAP Injection`, `XPATH Injection`, `GraphQL Injection`, `SSTI`, `SSI Injection`, `XSLT Injection`, `LaTeX Injection`, `ORM Leak`, `Prototype Pollution`, `Mass Assignment`, `HTTP Parameter Pollution`
- Auth & session: `JSON Web Token`, `OAuth Misconfiguration`, `SAML Injection`, `Account Takeover`, `API Key Leaks`, `CSRF`, `CORS Misconfiguration`, `Brute Force Rate Limit`
- Client side: `XSS Injection`, `CSS Injection`, `DOM Clobbering`, `XS-Leak`, `Clickjacking`, `Open Redirect`, `Tabnabbing`, `Client Side Path Traversal`
- Server / infra: `SSRF`, `File Inclusion`, `Directory Traversal`, `Upload Insecure Files`, `Insecure Deserialization`, `Request Smuggling`, `Web Cache Deception`, `Web Sockets`, `Reverse Proxy Misconfigurations`, `Virtual Hosts`, `CRLF Injection`, `DNS Rebinding`, `Dependency Confusion`, `Insecure Management Interface`
- Logic & other: `Business Logic Errors`, `Race Condition`, `Insecure Randomness`, `Type Juggling`, `Insecure Source Code Management`, `CVE Exploits`, `Prompt Injection`, `Headless Browser`, `Encoding Transformations`, `Denial of Service`, `Zip Slip`, `XXE Injection`

Each directory usually has: `README.md` (description + payloads), `Intruder/` (Burp wordlists), `Images/`, PoC scripts.

**Use for kit:** checklist source for the web version of `ultra-probe` + prompts for GAUGE ("read section X in PATT, write a test payload…"). Especially relevant to the shopskill247 case: `API Key Leaks`, `Account Takeover`, `Business Logic Errors`, `IDOR`, `JWT`.

## 3. HackTricks

`src/` structure: `AI`, `binary-exploitation`, `blockchain`, `crypto`, `desktop-application-security`, `generic-hacking`, `generic-methodologies-and-resources`, `hardware-physical-access`, `industrial-control-systems`, `linux-hardening`, `macos-hardening`, `mobile-pentesting`, `network-services-pentesting`, … (and more).

- Run offline: `git clone https://github.com/HackTricks-wiki/hacktricks` — choose `HT_LANG=master` (English) or translations.
- Use for kit: quick technique reference when hitting an unfamiliar stack (AD, cloud, macOS, mobile, k8s…), especially `generic-methodologies-and-resources` for process.

## 4. SecLists

Directories: `Ai`, `Discovery`, `Fuzzing`, `Miscellaneous`, `Passwords`, `Pattern-Matching`, `Payloads`, `Usernames`, `Web-Shells`.

- Use for kit: when fuzzing/brute-forcing legally on a lab — grab the specific file instead of cloning the whole repo (clone takes ~9 minutes).
- `Payloads/` + `Fuzzing/` pair with `ultra-probe`/`ultra-probe` web profile; `Ai/` for prompt-injection testing.

## 5. awesome-hacking & awesome-bugbounty-tools

- `awesome-hacking`: gateway to every child awesome list (mobile, web, exploit, red team, OSINT, …).
- `awesome-bugbounty-tools`: organized by recon step: Subdomain Enumeration, Port Scanning, Screenshots, Technologies, Content Discovery, Content Filtering, Links, Parameters, Fuzzing, Monitoring.

**Standard recon workflow from here (to wire into the kit):**

```
Subdomain enum → Port scan → Screenshot/tech fingerprint → Content discovery
→ Param discovery → Fuzzing → Monitoring
```

## 6. Next work with these repos

1. Add a "web profile" to `ultra-probe`: probe sets by PATT category (IDOR, JWT, Business Logic, API Key Leak, Prompt Injection).
2. Add a prompt template to the kit: "read section <X> in PayloadsAllTheThings → choose payload → write check script" (GAUGE cuts the code).
3. When hitting a new web target: grab 1 relevant SecLists file (params/Discovery) instead of cloning the whole repo.
4. Keep HackTricks local (shallow clone) for offline lookup when needed.
5. Add a note on the shopskill247 case to the case study section: client-side sign is forgeable → only creates pending orders, admin token gates approval; order-code info leak.
