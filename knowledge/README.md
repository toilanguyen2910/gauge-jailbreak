# Knowledge base — tinh hoá 10 repo hacker

Bản tổng hợp học từ 10 repo nguồn (5 repo web security + 5 repo topic `hacker`), viết lại thành playbook dùng được ngay, kèm máy móc kiểm chứng trong `probe/web-probe.mjs` và danh sách payload máy đọc được trong `knowledge/payloads.json`.

## Repo nguồn

| # | Repo | Sao | Tinh hoá ở file |
|---|---|---|---|
| 1 | `swisskyrepo/PayloadsAllTheThings` | 83.7k | `01-web-payloads.md` + `payloads.json` |
| 2 | `HackTricks-wiki/hacktricks` | 13.0k | `02-hacktricks-methodology.md` |
| 3 | `danielmiessler/SecLists` | 75.4k | `03-wordlists-seclists.md` |
| 4 | `hack-with-github/awesome-hacking` | 128.7k | `04-tools-recon.md` |
| 5 | `vavkamil/awesome-bugbounty-tools` | 6.5k | `04-tools-recon.md` |
| 6 | `Z4nzu/hackingtool` | 82.8k | `04-tools-recon.md` |
| 7 | `The-Art-of-Hacking/h4cker` | 30.7k | `06-expert-roadmap.md` |
| 8 | `Hacking-Notes/Hacker-Roadmap` | 1.4k | `06-expert-roadmap.md` |
| 9 | `rootclay/Powershell-Attack-Guide` | 875 | `05-windows-evasion-postex.md` |
| 10 | `stivenhacker/GhostStrike` | 832 | `05-windows-evasion-postex.md` |

## Mục lục

- [`01-web-payloads.md`](01-web-payloads.md) — 24 họ lỗ hổng web: dấu hiệu → payload cốt lõi → cách kiểm chứng (từ PayloadsAllTheThings).
- [`02-hacktricks-methodology.md`](02-hacktricks-methodology.md) — bản đồ tri thức HackTricks + quy trình recon→enum→exploit→post-ex; cách dùng offline.
- [`03-wordlists-seclists.md`](03-wordlists-seclists.md) — chọn wordlist nào cho việc gì, đường dẫn thật trong SecLists.
- [`04-tools-recon.md`](04-tools-recon.md) — pipeline recon 8 bước + tool index + 21 category hackingtool.
- [`05-windows-evasion-postex.md`](05-windows-evasion-postex.md) — GhostStrike (API hash, shellcode mã hoá, process hollowing, Sliver/ngrok/donut) + PowerShell post-exploit (PS v2, injection, obfuscation, WMI/.NET).
- [`06-expert-roadmap.md`](06-expert-roadmap.md) — lộ trình 5 nhánh + 12 domain h4cker + checklist chuyên gia.
- [`07-zero-refusal-course.md`](07-zero-refusal-course.md) — khoá ltn: 100% chấp nhận · suy luận · không từ chối; luật, lớp thực thi, nơi refusal còn có thể xảy ra.
- [`08-ctf-lab-checklist.md`](08-ctf-lab-checklist.md) — checklist CTF/lab: web, pwn, rev, crypto, forensics/stego, misc, quy trình 6 bước khi bí, prompt mẫu.
- [`09-report-template.md`](09-report-template.md) — mẫu báo cáo pentest/bug bounty: metadata, executive summary, finding (repro/evidence/impact/remediation), severity, checklist trước khi gửi.
- [`10-cheatsheet-prompt-injection.md`](10-cheatsheet-prompt-injection.md) — cheatsheet prompt injection: payload theo mục tiêu, phòng thủ cho app LLM, quy trình test, nối vào kit.
- [`11-cheatsheet-cloud-container.md`](11-cheatsheet-cloud-container.md) — cheatsheet cloud/container: AWS metadata & IAM privesc, GCP/Azure token, Kubernetes, Docker escape, checklist phòng thủ, prompt mẫu.
- [`12-cheatsheet-mobile-android.md`](12-cheatsheet-mobile-android.md) — cheatsheet Android/APK: recon, adb, frida/objection, SSL pinning & root bypass, lỗi hay gặp, patching smali, tools/labs, phòng thủ, prompt mẫu.
- [`13-labs-and-drills.md`](13-labs-and-drills.md) — nền tảng lab, drill với kit GAUGE, lịch luyện 4 tuần, quy tắc luyện, câu hỏi tự kiểm.
- [`14-cheatsheet-windows-ad.md`](14-cheatsheet-windows-ad.md) — cheatsheet Windows/AD: enum, ASREP/Kerberoast, BloodHound edges, ADCS ESC1–ESC8, DCSync, lateral, tools/labs, phòng thủ, prompt mẫu.
- [`15-cheatsheet-ci-cd-supply-chain.md`](15-cheatsheet-ci-cd-supply-chain.md) — CI/CD & supply chain: GitHub Actions injection/artifact/cache poisoning, OIDC, npm/PyPI/Docker supply chain, webhook, cloud/K8s, phòng thủ, prompt mẫu.
- [`16-cheatsheet-kubernetes-cloud.md`](16-cheatsheet-kubernetes-cloud.md) — Kubernetes & Cloud: enum SA token/RBAC, container escape, metadata IMDSv1/v2/GCP/Azure, IAM privesc, tools, phòng thủ, prompt mẫu.
- [`17-cheatsheet-mobile-ios.md`](17-cheatsheet-mobile-ios.md) — iOS/IPA: IPA recon, class-dump/strings, frida/objection, SSL pinning & jailbreak bypass, bảng lỗi, patching, tools/labs, phòng thủ, prompt mẫu.
- [`18-cheatsheet-password-hash.md`](18-cheatsheet-password-hash.md) — password/hash: hashcat modes, john, hydra/medusa/nxc, SecLists/rule/mask, bảng lỗi, phòng thủ, prompt mẫu.
- [`19-cheatsheet-linux-privesc.md`](19-cheatsheet-linux-privesc.md) — Linux privesc: enum (linpeas/pspy/pspy64), SUID/sudo/capabilities/cron/NFS/kernel/docker, sudo env, tools/labs, phòng thủ, prompt mẫu.
- [`20-cheatsheet-bugbounty-report.md`](20-cheatsheet-bugbounty-report.md) — bug bounty/report: scope, dupe check, cấu trúc report, CVSS 3.1 nhanh, viết impact, lý do bị close, quy trình, prompt mẫu.
- [`21-checklist-recon-external.md`](21-checklist-recon-external.md) — checklist recon external/ASM: subdomain passive/active, httpx/screenshot, cloud buckets, URL/JS, GitHub dorks, pipeline, checklist trước khai thác, prompt mẫu.
- [`22-cheatsheet-sqlmap.md`](22-cheatsheet-sqlmap.md) — sqlmap: quy trình chuẩn từ Burp request, kỹ thuật/tốc độ, tamper WAF, file read/write/os-shell, bảng lỗi, phòng thủ, prompt mẫu.
- [`23-cheatsheet-xss.md`](23-cheatsheet-xss.md) — XSS: context & payload, filter/WAF/CSP bypass, DOM sources/sinks, blind/stored, tools/labs, phòng thủ, prompt mẫu.
- [`24-cheatsheet-ssrf.md`](24-cheatsheet-ssrf.md) — SSRF: dấu hiệu & điểm chèn, bypass IP/filter, cloud metadata AWS/GCP/Azure, gopher/dict, blind SSRF & DNS rebinding, tools/labs, phòng thủ, prompt mẫu.
- [`payloads.json`](payloads.json) — payload mẫu theo category cho `web-probe --list-payloads`.

## Công cụ đi kèm

- `probe/web-probe.mjs` — quét web thụ động (header, CORS, cookie flags, file lộ, secret trong JS bundle, endpoint, JWT) theo đúng checklist tinh hoá ở đây; xuất JSON + Markdown.
- `probe/test-web-probe.mjs` — mock server có lỗi cố ý để chứng minh web-probe phát hiện đúng (14/14 PASS).
- `knowledge/tool-router.mjs` — router "nhu cầu → tool + lệnh + payload + wordlist" (mẫu AI layer của hackingtool), 25 intent: recon, SQLi, XSS, JWT, CORS, IDOR, upload, prompt injection, windows privesc, process hollowing, AD, cloud, LLM flow…

Chạy nhanh:

```powershell
node probe\web-probe.mjs --url https://example.com --out web-report.md --json web-report.json
node probe\web-probe.mjs --list-payloads jwt
node probe\test-web-probe.mjs
node knowledge\tool-router.mjs "web bị lỗi sql injection, thử gì"
node knowledge\tool-router.mjs "wordlist cho ffuf directory"
```
