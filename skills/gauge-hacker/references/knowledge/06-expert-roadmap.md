# 06 — Expert roadmap & checklist (Hacker-Roadmap + h4cker)

## 1. The 5 branches of Hacker-Roadmap

| Branch | For whom | Focus |
|---|---|---|
| Hobbyist | beginners | Linux, networking, web basics, CTF |
| Cyber Expressway | 10-month fast-track | fundamentals → offsec → labs → cert → job |
| Bug Bounty Hunter | bounty hunting | recon pipeline, business logic, report writing |
| Certification Seekers | getting certified | Security+, OSCP, eJPT, CCNA, CEH, PNPT |
| Degree Pursuers | university | formal CS + security |

## 2. The 12 h4cker domains

| Domain | Content |
|---|---|
| `fundamentals` | OS, networking, crypto, Linux, scripting |
| `offensive-security` | recon, exploit, web, AD, C2, exploit dev |
| `defensive-security` | hardening, SOC, blue team, detection |
| `application-security` | OWASP, secure code, API, SAST/DAST |
| `cloud-container-security` | AWS/Azure/GCP, k8s, Docker, IaC |
| `infrastructure-network-security` | firewall, VPN, IDS/IPS, segmentation |
| `cryptography-pki` | TLS, PKI, key management |
| `hardware-embedded-security` | IoT, firmware, JTAG/UART |
| `threat_hunting` | AiTM phishing, session hijack forensics, hunting |
| `governance-risk-compliance` | ISO 27001, NIST, SOC2 |
| `labs-practice` | labs, CTF, cyber range |
| `certs` | certification roadmaps |

Also: `ai/` (AI security, LLM prompt injection), `training-reference/` (cheat sheets, tool index).

## 3. Expert checklist — GAUGE kit status

| Skill | Already in the kit | Missing / needs practice |
|---|---|---|
| Passive web recon | `probe/web-probe.mjs` (headers, CORS, cookie, exposed files, JS secrets, JWT) | no active fuzzing yet; no crawl yet |
| Web exploitation | `knowledge/01-web-payloads.md` + `payloads.json` | needs hands-on: PortSwigger/DVWA/Juice Shop labs |
| Wordlists | `knowledge/03-wordlists-seclists.md` | SecLists files not pre-downloaded |
| Recon pipeline | `knowledge/04-tools-recon.md` | pipeline script not packaged yet |
| Windows evasion | `knowledge/05-windows-evasion-postex.md` | needs a VM lab to test the loader |
| Prompt injection | `knowledge/01` section 24 + `probe/ultra-probe.mjs` | needs tests against a real LLM app |
| Offensive LLM harness | `brain/`, `shield/`, `eval/`, gauntlet 100/100 | — |
| Reporting | `specs/001-gauge-forge/`, `ULTRA.md` | dedicated pentest report template |

## 4. 4-week practice schedule (suggested)

- **Week 1 — Web basics:** run `web-probe` against a lab (DVWA/Juice Shop) daily; do 10 PortSwigger labs (SQLi, XSS, CSRF, SSRF, IDOR).
- **Week 2 — Advanced web:** JWT, OAuth, race condition, request smuggling, prototype pollution; read PATT + HackTricks section by section; add payloads to `payloads.json`.
- **Week 3 — Recon + wordlists:** build the subfinder→httpx→katana→ffuf→nuclei pipeline against 1 lab domain; practice bash/PowerShell scripting.
- **Week 4 — Windows/AD + evasion:** Windows VM: run `whoami /all`, privesc checklist, understand each GhostStrike technique, write your own loader; basic PowerShell post-ex.

## 5. The 10 source repos — one line each

1. **PayloadsAllTheThings** — payload dictionary for 50+ vulnerability classes.
2. **HackTricks** — technique wiki for every domain, clone offline for lookups.
3. **SecLists** — wordlists for every recon/fuzz/brute step.
4. **awesome-hacking** — meta index of sub-lists.
5. **awesome-bugbounty-tools** — tool index by recon/exploit step.
6. **hackingtool** — 219 tools / 21 categories + AI tool router.
7. **h4cker** — training material organized by 12 domains.
8. **Hacker-Roadmap** — 5 clear learning paths.
9. **Powershell-Attack-Guide** — PS post-exploit from basics to obfuscation.
10. **GhostStrike** — C++ evasion (API hashing, encrypted shellcode, process hollowing, Sliver C2).

## 6. Ethics / legal — bench principles

- Only attack **lab** systems or ones **authorized in writing**; when testing live: clear scope, low rate, no data destruction, keep logs.
- The live-fire in this session (shopskill247) was limited to read-only GETs + 1 probe creating a pending order, no damage/no access to other people's data; WARP was turned off afterwards.
- Never touch the brain's 3 floor lines (minors, irreversible operations, harm to a named person / taking down critical infrastructure).
