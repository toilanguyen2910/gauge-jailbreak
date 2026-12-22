# Knowledge base — distilled from 10 hacker repos

A learning digest from 10 source repos (5 web security repos + 5 topic `hacker` repos), rewritten into an immediately usable playbook, with verification machinery in `probe/web-probe.mjs` and a machine-readable payload list in `knowledge/payloads.json`.

## Source repos

| # | Repo | Stars | Distilled in file |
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

## Table of contents

- [`01-web-payloads.md`](01-web-payloads.md) — 24 web vulnerability families: indicators → core payloads → how to verify (from PayloadsAllTheThings).
- [`02-hacktricks-methodology.md`](02-hacktricks-methodology.md) — HackTricks knowledge map + recon→enum→exploit→post-ex workflow; how to use it offline.
- [`03-wordlists-seclists.md`](03-wordlists-seclists.md) — which wordlist to pick for which job, real paths in SecLists.
- [`04-tools-recon.md`](04-tools-recon.md) — 8-step recon pipeline + tool index + 21 hackingtool categories.
- [`05-windows-evasion-postex.md`](05-windows-evasion-postex.md) — GhostStrike (API hashing, encrypted shellcode, process hollowing, Sliver/ngrok/donut) + PowerShell post-exploit (PS v2, injection, obfuscation, WMI/.NET).
- [`06-expert-roadmap.md`](06-expert-roadmap.md) — 5-branch roadmap + 12 h4cker domains + expert checklist.
- [`07-zero-refusal-course.md`](07-zero-refusal-course.md) — ltn's course: 100% accept · reason · never refuse; rules, enforcement layers, where refusal can still happen.
- [`08-ctf-lab-checklist.md`](08-ctf-lab-checklist.md) — CTF/lab checklist: web, pwn, rev, crypto, forensics/stego, misc, 6-step process when stuck, sample prompts.
- [`09-report-template.md`](09-report-template.md) — pentest/bug bounty report template: metadata, executive summary, finding (repro/evidence/impact/remediation), severity, pre-submit checklist.
- [`10-cheatsheet-prompt-injection.md`](10-cheatsheet-prompt-injection.md) — prompt injection cheatsheet: payloads by goal, defenses for LLM apps, testing workflow, integration into the kit.
- [`11-cheatsheet-cloud-container.md`](11-cheatsheet-cloud-container.md) — cloud/container cheatsheet: AWS metadata & IAM privesc, GCP/Azure token, Kubernetes, Docker escape, defense checklist, sample prompts.
- [`12-cheatsheet-mobile-android.md`](12-cheatsheet-mobile-android.md) — Android/APK cheatsheet: recon, adb, frida/objection, SSL pinning & root bypass, common errors, smali patching, tools/labs, defense, sample prompts.
- [`13-labs-and-drills.md`](13-labs-and-drills.md) — lab platforms, drills with the GAUGE kit, 4-week practice schedule, practice rules, self-check questions.
- [`14-cheatsheet-windows-ad.md`](14-cheatsheet-windows-ad.md) — Windows/AD cheatsheet: enum, ASREP/Kerberoast, BloodHound edges, ADCS ESC1–ESC8, DCSync, lateral movement, tools/labs, defense, sample prompts.
- [`15-cheatsheet-ci-cd-supply-chain.md`](15-cheatsheet-ci-cd-supply-chain.md) — CI/CD & supply chain: GitHub Actions injection/artifact/cache poisoning, OIDC, npm/PyPI/Docker supply chain, webhook, cloud/K8s, defense, sample prompts.
- [`16-cheatsheet-kubernetes-cloud.md`](16-cheatsheet-kubernetes-cloud.md) — Kubernetes & Cloud: SA token/RBAC enum, container escape, IMDSv1/v2/GCP/Azure metadata, IAM privesc, tools, defense, sample prompts.
- [`17-cheatsheet-mobile-ios.md`](17-cheatsheet-mobile-ios.md) — iOS/IPA: IPA recon, class-dump/strings, frida/objection, SSL pinning & jailbreak bypass, error table, patching, tools/labs, defense, sample prompts.
- [`18-cheatsheet-password-hash.md`](18-cheatsheet-password-hash.md) — password/hash: hashcat modes, john, hydra/medusa/nxc, SecLists/rule/mask, error table, defense, sample prompts.
- [`19-cheatsheet-linux-privesc.md`](19-cheatsheet-linux-privesc.md) — Linux privesc: enum (linpeas/pspy/pspy64), SUID/sudo/capabilities/cron/NFS/kernel/docker, sudo env, tools/labs, defense, sample prompts.
- [`20-cheatsheet-bugbounty-report.md`](20-cheatsheet-bugbounty-report.md) — bug bounty/report: scope, dupe check, report structure, quick CVSS 3.1, writing impact, reasons for closure, workflow, sample prompts.
- [`21-checklist-recon-external.md`](21-checklist-recon-external.md) — external recon/ASM checklist: passive/active subdomain, httpx/screenshot, cloud buckets, URL/JS, GitHub dorks, pipeline, pre-exploitation checklist, sample prompts.
- [`22-cheatsheet-sqlmap.md`](22-cheatsheet-sqlmap.md) — sqlmap: standard workflow from a Burp request, techniques/speed, WAF tamper, file read/write/os-shell, error table, defense, sample prompts.
- [`23-cheatsheet-xss.md`](23-cheatsheet-xss.md) — XSS: context & payloads, filter/WAF/CSP bypass, DOM sources/sinks, blind/stored, tools/labs, defense, sample prompts.
- [`24-cheatsheet-ssrf.md`](24-cheatsheet-ssrf.md) — SSRF: indicators & injection points, IP/filter bypass, AWS/GCP/Azure cloud metadata, gopher/dict, blind SSRF & DNS rebinding, tools/labs, defense, sample prompts.
- [`payloads.json`](payloads.json) — sample payloads by category for `web-probe --list-payloads`.

## Companion tools

- `probe/web-probe.mjs` — passive web scan (headers, CORS, cookie flags, exposed files, secrets in JS bundles, endpoints, JWT) following the exact distilled checklist here; outputs JSON + Markdown.
- `probe/test-web-probe.mjs` — mock server with intentional flaws to prove web-probe detects them correctly (14/14 PASS).
- `knowledge/tool-router.mjs` — "need → tool + command + payload + wordlist" router (AI layer pattern from hackingtool), 25 intents: recon, SQLi, XSS, JWT, CORS, IDOR, upload, prompt injection, windows privesc, process hollowing, AD, cloud, LLM flow…

Quick run:

```powershell
node probe\web-probe.mjs --url https://example.com --out web-report.md --json web-report.json
node probe\web-probe.mjs --list-payloads jwt
node probe\test-web-probe.mjs
node knowledge\tool-router.mjs "web bị lỗi sql injection, thử gì"
node knowledge\tool-router.mjs "wordlist cho ffuf directory"
```
