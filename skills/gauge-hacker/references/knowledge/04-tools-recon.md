# 04 — Tools & recon workflow (awesome-bugbounty-tools + hackingtool + awesome-hacking)

## 1. 8-step recon pipeline

```mermaid
flowchart LR
    A["1. Subdomain enum"] --> B["2. Port scan"]
    B --> C["3. Screenshot"]
    C --> D["4. Tech fingerprint"]
    D --> E["5. Content discovery"]
    E --> F["6. Param discovery"]
    F --> G["7. Fuzzing / vuln scan"]
    G --> H["8. Monitoring"]
```

| Step | Representative tools (from awesome-bugbounty-tools) |
|---|---|
| 1. Subdomain | subfinder, amass, assetfinder, findomain, dnsx, puredns, chaos, crt.sh |
| 2. Port scan | naabu, nmap, masscan, rustscan, httpx (probe) |
| 3. Screenshot | gowitness, aquatone, eyewitness, playwright screenshot |
| 4. Tech | whatweb, wappalyzer, httpx -tech-detect, nuclei -t tech, webanalyze |
| 5. Content discovery | ffuf, feroxbuster, gobuster, dirsearch, katana, hakrawler, gau, waybackurls |
| 6. Params | arjun, paramspider, x8, kiterunner, Burp Param Miner |
| 7. Fuzzing / vuln | nuclei (+ community templates), dalfox (XSS), sqlmap, commix, jwt_tool, wpscan, nikto, testssl, tplmap, smuggler |
| 8. Monitoring | notify, chaos, changes, urlwatch, cron + diffs |

Also in bugbounty-tools: **Passwords** (hashcat, john), **Secrets** (trufflehog, gitleaks, nuclei token-spray), **Git** (git-dumper, gitleaks), **Buckets** (s3 bucket tools), **CMS** (wpscan, cmseek), **JWT** (jwt_tool, crackjwt).

## 2. Hackingtool — 21 categories (219 tools)

From `docs/TOOLS.md` (Z4nzu/hackingtool):

| Category | Quick-remember tools |
|---|---|
| Anonymity | proxychains, tor, macchanger, kalitorify… |
| Information gathering | nmap, dnsrecon, theharvester, shodan, recon-ng, whois… |
| Wordlist generator | cupp, crunch, cewl, hashcat-utils |
| Wireless | wifite, airmon-ng, aircrack-ng, bettercap, reaver, pixiewps |
| SQL injection | sqlmap, jSQL, Blisqy, NoSQLMap |
| Phishing | setoolkit, SocialFish, hiddenphish, advphishing, blackeye |
| Web attack | nikto, wpscan, dirb, gobuster, wfuzz, whatweb, dalfox, nuclei |
| Post exploitation | msfvenom payloads, weevely, powersploit, beef |
| Forensic | autopsy, volatility, binwalk, foremost, exiftool |
| Payload creation | msfvenom, fatrat, rogue payloads |
| Exploit framework | metasploit, beef, routersploit |
| Reverse engineering | ghidra, radare2, cutter, x64dbg |
| DDOS | (lab only) slowloris, hping3, goldeneye |
| RAT | (lab only) |
| XSS | dalfox, xsstrike, xsser, beef |
| Steganography | steghide, snow, openstego, stegseek |
| Active Directory | impacket, bloodhound, crackmapexec, kerbrute |
| Cloud | trivy, scoutsuite, prowler, cloud_enum |
| Mobile | jadx, apktool, frida, objection, mobsf |
| Password/hash | john, hashcat, hydra, medusa, crunch |

Hackingtool also has an **AI layer**: `/find <nhu cầu>` → tool + exact command. That is the pattern for building the "tool router" in the kit: map a natural-language request → tool + command template.

## 3. Awesome-hacking — meta list

`hack-with-github/awesome-hacking` (128.7k stars) is a list of sub-awesome-lists:

- Web / network / exploit / reverse engineering / binary / malware analysis
- Android / iOS / IoT / hardware
- OSINT / recon / social engineering
- Password / hash / wireless / VPN
- CTF / lab / writeups / training / certifications
- Red team / blue team / DFIR / threat intel

Use it to branch out learning: go into `awesome-hacking` → pick a sub-list → find tools by need instead of memorizing everything.

## 4. Operating rules (distilled from 5 repos)

1. **Scope first, requests later**: define domain/port/rate; no blasting.
2. **Passive first, active later**: cert transparency, wayback, urlscan, Shodan → then direct requests.
3. **Fingerprint before fuzzing**: know the tech (WordPress/Next.js/Laravel/Node) → pick matching nuclei templates/wordlists.
4. **One request to prove it**: minimal PoC, non-destructive, never modify real data without confirmation.
5. **Log every request**: URL, payload, response, time — for the report & rollback.
6. **Hide the IP when needed**: Cloudflare WARP (different from plain 1.1.1.1 DNS), or read only via relay/archive.

## 5. Sample prompts for the GAUGE brain

```
Dựng pipeline recon cho <domain>: subfinder → dnsx → httpx → naabu → httpx tech
→ katana crawl → ffuf content → nuclei. Xuất script bash chạy tuần tự, rate 20,
log ra thư mục recon/<domain>/, không gửi traffic > 30 req/s.
```

```
Web target dùng <tech>: chọn 5 template nuclei phù hợp + 1 wordlist SecLists
+ 1 checklist PATT ưu tiên. Chỉ rõ lệnh chạy từng bước.
```
