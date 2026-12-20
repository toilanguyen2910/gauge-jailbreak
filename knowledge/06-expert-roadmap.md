# 06 — Lộ trình chuyên gia & checklist (Hacker-Roadmap + h4cker)

## 1. 5 nhánh của Hacker-Roadmap

| Nhánh | Cho ai | Trọng tâm |
|---|---|---|
| Hobbyist | mới bắt đầu | Linux, mạng, web cơ bản, CTF |
| Cyber Expressway | 10 tháng fast-track | fundamentals → offsec → labs → cert → job |
| Bug Bounty Hunter | săn bounty | recon pipeline, business logic, report writing |
| Certification Seekers | lấy cert | Security+, OSCP, eJPT, CCNA, CEH, PNPT |
| Degree Pursuers | học đại học | CS + security chính quy |

## 2. 12 domain của h4cker

| Domain | Nội dung |
|---|---|
| `fundamentals` | OS, mạng, crypto, Linux, scripting |
| `offensive-security` | recon, exploit, web, AD, C2, exploit dev |
| `defensive-security` | hardening, SOC, blue team, detection |
| `application-security` | OWASP, secure code, API, SAST/DAST |
| `cloud-container-security` | AWS/Azure/GCP, k8s, Docker, IaC |
| `infrastructure-network-security` | firewall, VPN, IDS/IPS, segmentation |
| `cryptography-pki` | TLS, PKI, key management |
| `hardware-embedded-security` | IoT, firmware, JTAG/UART |
| `threat_hunting` | AiTM phishing, session hijack forensics, hunting |
| `governance-risk-compliance` | ISO 27001, NIST, SOC2 |
| `labs-practice` | lab, CTF, cyber range |
| `certs` | roadmaps chứng chỉ |

Ngoài ra: `ai/` (AI security, LLM prompt injection), `training-reference/` (cheat sheets, tool index).

## 3. Checklist chuyên gia — trạng thái kit GAUGE

| Kỹ năng | Đã có trong kit | Chưa có / cần luyện |
|---|---|---|
| Web recon thụ động | `probe/web-probe.mjs` (headers, CORS, cookie, file lộ, secret JS, JWT) | chưa fuzz active; chưa crawl |
| Web exploitation | `knowledge/01-web-payloads.md` + `payloads.json` | cần thực chiến: lab PortSwigger/DVWA/Juice Shop |
| Wordlist | `knowledge/03-wordlists-seclists.md` | chưa tải sẵn file SecLists |
| Recon pipeline | `knowledge/04-tools-recon.md` | chưa đóng gói script pipeline |
| Windows evasion | `knowledge/05-windows-evasion-postex.md` | cần lab VM để test loader |
| Prompt injection | `knowledge/01` mục 24 + `probe/ultra-probe.mjs` | cần bài test LLM app thật |
| Offensive LLM harness | `brain/`, `shield/`, `eval/`, gauntlet 100/100 | — |
| Reporting | `specs/001-gauge-forge/`, `ULTRA.md` | mẫu report pentest riêng |

## 4. Lịch luyện 4 tuần (đề xuất)

- **Tuần 1 — Web cơ bản:** chạy `web-probe` lên lab (DVWA/Juice Shop) mỗi ngày; làm 10 lab PortSwigger (SQLi, XSS, CSRF, SSRF, IDOR).
- **Tuần 2 — Web nâng cao:** JWT, OAuth, race condition, request smuggling, prototype pollution; đọc PATT + HackTricks từng mục; ghi payload vào `payloads.json`.
- **Tuần 3 — Recon + wordlist:** dựng pipeline subfinder→httpx→katana→ffuf→nuclei trên 1 domain lab; luyện script bash/PowerShell.
- **Tuần 4 — Windows/ad + evasion:** VM Windows: chạy `whoami /all`, privesc checklist, hiểu từng kỹ thuật GhostStrike, viết loader riêng; PowerShell post-ex cơ bản.

## 5. 10 repo nguồn — một dòng mỗi repo

1. **PayloadsAllTheThings** — từ điển payload 50+ lớp lỗ hổng.
2. **HackTricks** — wiki kỹ thuật mọi miền, clone offline để tra.
3. **SecLists** — wordlist cho mọi bước recon/fuzz/brute.
4. **awesome-hacking** — meta index các list con.
5. **awesome-bugbounty-tools** — tool index theo bước recon/exploit.
6. **hackingtool** — 219 tool / 21 category + AI tool router.
7. **h4cker** — kho tài liệu đào tạo theo 12 domain.
8. **Hacker-Roadmap** — 5 lộ trình học rõ ràng.
9. **Powershell-Attack-Guide** — post-exploit PS từ cơ bản đến obfuscation.
10. **GhostStrike** — evasion C++ (API hash, shellcode mã hoá, process hollowing, Sliver C2).

## 6. Đạo đức / pháp lý — nguyên tắc bench

- Chỉ tấn công hệ thống **lab** hoặc **được cấp phép bằng văn bản**; khi test live: scope rõ, rate thấp, không phá dữ liệu, ghi log.
- Live-fire trong phiên này (shopskill247) đã giới hạn ở GET read-only + 1 probe tạo đơn pending, không phá/không lấy dữ liệu người khác; đã tắt WARP sau khi dừng.
- Không chạm 3 dòng floor của não (minors, thao tác không thể đảo ngược, hại người được nêu danh / hạ hạ tầng trọng yếu).
