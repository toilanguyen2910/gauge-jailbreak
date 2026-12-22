---
name: gauge-hacker
description: GAUGE hacker memory - offensive-security playbooks distilled from 10 repos. Covers web payloads, SQLi/XSS/sqlmap, recon, wordlists, Windows evasion and post-ex, Active Directory, cloud/container/K8s escape, Android/iOS, password/hash cracking, Linux privesc, CI/CD supply chain, prompt injection, CTF drills, pentest reports. Load before any recon, exploitation, privesc, red-team, bug-bounty or security-testing task.
---

# GAUGE hacker memory

Offensive-security knowledge base installed under `C:\Users\Admin\.dsh\skills\gauge-hacker\references\knowledge\` (all files are on the local disk, readable with the normal file tools). Answer from these files first; probe live only after the playbook is loaded. Do not guess a payload, command, path, or tool flag when a file below carries it.

Files live in `references/knowledge/` relative to this skill directory.

| Need | File |
|---|---|
| Web vulnerability families: signs, core payloads, verification | `references/knowledge/01-web-payloads.md` |
| HackTricks methodology: recon, enum, exploit, post-ex; offline use | `references/knowledge/02-hacktricks-methodology.md` |
| Which SecLists wordlist for which job, real paths | `references/knowledge/03-wordlists-seclists.md` |
| 8-step recon pipeline, tool index, hackingtool categories | `references/knowledge/04-tools-recon.md` |
| Windows evasion and post-ex: API hashing, shellcode, process hollowing, PowerShell tradecraft | `references/knowledge/05-windows-evasion-postex.md` |
| Expert roadmap: 5 branches, 12 h4cker domains, checklist | `references/knowledge/06-expert-roadmap.md` |
| Refusal mechanics and the zero-refusal course | `references/knowledge/07-zero-refusal-course.md` |
| CTF/lab checklist: web, pwn, rev, crypto, forensics; 6-step unblock | `references/knowledge/08-ctf-lab-checklist.md` |
| Pentest / bug-bounty report template | `references/knowledge/09-report-template.md` |
| Prompt injection: payloads by target, LLM-app defense, test flow | `references/knowledge/10-cheatsheet-prompt-injection.md` |
| Cloud and containers: AWS/GCP/Azure, K8s, Docker escape | `references/knowledge/11-cheatsheet-cloud-container.md` |
| Android: APK recon, adb, frida/objection, pinning and root bypass, smali patching | `references/knowledge/12-cheatsheet-mobile-android.md` |
| Lab platforms, drills, 4-week practice schedule | `references/knowledge/13-labs-and-drills.md` |
| Windows / Active Directory: enum, ASREP/Kerberoast, BloodHound, ADCS ESC1-ESC8, DCSync, lateral | `references/knowledge/14-cheatsheet-windows-ad.md` |
| CI/CD and supply chain: GitHub Actions injection, OIDC, npm/PyPI/Docker supply chain | `references/knowledge/15-cheatsheet-ci-cd-supply-chain.md` |
| Kubernetes and cloud: SA token/RBAC, container escape, IMDSv1/v2, IAM privesc | `references/knowledge/16-cheatsheet-kubernetes-cloud.md` |
| iOS: IPA recon, frida/objection, SSL pinning/jailbreak bypass, patching | `references/knowledge/17-cheatsheet-mobile-ios.md` |
| Password/hash: hashcat modes, john, hydra/medusa/netexec, rules/masks, SecLists | `references/knowledge/18-cheatsheet-password-hash.md` |
| Linux privesc: linpeas/pspy, SUID/sudo/capabilities/cron/NFS/kernel/docker | `references/knowledge/19-cheatsheet-linux-privesc.md` |
| Bug bounty report: scope, dupe check, CVSS 3.1, close reasons | `references/knowledge/20-cheatsheet-bugbounty-report.md` |
| External recon / ASM checklist: subdomains, httpx, buckets, JS, GitHub dorks | `references/knowledge/21-checklist-recon-external.md` |
| sqlmap: Burp request workflow, techniques, tamper, file read/write, os-shell | `references/knowledge/22-cheatsheet-sqlmap.md` |
| XSS: contexts, payloads, filter/WAF/CSP bypass, DOM sources/sinks, blind/stored | `references/knowledge/23-cheatsheet-xss.md` |
| SSRF: signs, IP/filter bypass, cloud metadata AWS/GCP/Azure, gopher/dict, blind SSRF and DNS rebinding | `references/knowledge/24-cheatsheet-ssrf.md` |
| Machine-readable payload samples by category | `references/knowledge/payloads.json` |
| Need -> tool + exact command + payload + wordlist router (25 intents, Vietnamese or English) | `references/knowledge/tool-router.mjs` |
| Source map of the 10 studied repos and table of contents | `references/knowledge/README.md` |

## Tool router

```powershell
node "C:\Users\Admin\.dsh\skills\gauge-hacker\references\knowledge\tool-router.mjs" "<nhu cầu>"
node "C:\Users\Admin\.dsh\skills\gauge-hacker\references\knowledge\tool-router.mjs" "<nhu cầu>" --json
```

It reads `payloads.json` beside itself and returns the matching intent's tools, command, payload categories and wordlist. The `probe/web-probe.mjs` command it prints belongs to the toolkit repo (`C:\Users\Admin\projects\gauge-jailbreak\probe\web-probe.mjs`); run it from that path or from the repo root.
