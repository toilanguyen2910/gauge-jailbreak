# 04 — Tools & quy trình recon (awesome-bugbounty-tools + hackingtool + awesome-hacking)

## 1. Pipeline recon 8 bước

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

| Bước | Tool tiêu biểu (từ awesome-bugbounty-tools) |
|---|---|
| 1. Subdomain | subfinder, amass, assetfinder, findomain, dnsx, puredns, chaos, crt.sh |
| 2. Port scan | naabu, nmap, masscan, rustscan, httpx (probe) |
| 3. Screenshot | gowitness, aquatone, eyewitness, playwright screenshot |
| 4. Tech | whatweb, wappalyzer, httpx -tech-detect, nuclei -t tech, webanalyze |
| 5. Content discovery | ffuf, feroxbuster, gobuster, dirsearch, katana, hakrawler, gau, waybackurls |
| 6. Params | arjun, paramspider, x8, kiterunner, Burp Param Miner |
| 7. Fuzzing / vuln | nuclei (+ template community), dalfox (XSS), sqlmap, commix, jwt_tool, wpscan, nikto, testssl, tplmap, smuggler |
| 8. Monitoring | notify, chaos, changes, urlwatch, cron + diffs |

Khác trong bugbounty-tools: **Passwords** (hashcat, john), **Secrets** (trufflehog, gitleaks, nuclei token-spray), **Git** (git-dumper, gitleaks), **Buckets** (s3 bucket tools), **CMS** (wpscan, cmseek), **JWT** (jwt_tool, crackjwt).

## 2. Hackingtool — 21 category (219 tool)

Từ `docs/TOOLS.md` (Z4nzu/hackingtool):

| Category | Tool nhớ nhanh |
|---|---|
| Ẩn danh | proxychains, tor, macchanger, kalitorify… |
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

Hackingtool có thêm **AI layer**: `/find <nhu cầu>` → tool + lệnh chính xác. Đó là mẫu để làm "tool router" trong kit: map yêu cầu tự nhiên → tool + command template.

## 3. Awesome-hacking — meta list

`hack-with-github/awesome-hacking` (128.7k sao) là danh sách các awesome list con:

- Web / network / exploit / reverse engineering / binary / malware analysis
- Android / iOS / IoT / hardware
- OSINT / recon / social engineering
- Password / hash / wireless / VPN
- CTF / lab / writeups / training / certifications
- Red team / blue team / DFIR / threat intel

Dùng để mở nhánh học: vào `awesome-hacking` → chọn list con → tìm tool theo nhu cầu thay vì nhớ hết.

## 4. Quy tắc vận hành (đút từ 5 repo)

1. **Scope trước, request sau**: xác định domain/port/rate; không quét ồ ạt.
2. **Passive trước, active sau**: cert transparency, wayback, urlscan, Shodan → mới request trực tiếp.
3. **Fingerprint rồi mới fuzz**: biết tech (WordPress/Next.js/Laravel/Node) → chọn template nuclei/wordlist phù hợp.
4. **Một request chứng minh**: PoC nhỏ, không destructive, không sửa dữ liệu thật khi chưa confirm.
5. **Ghi log mọi request**: URL, payload, phản hồi, thời gian — để viết report & rollback.
6. **Ẩn IP khi cần**: Cloudflare WARP (khác 1.1.1.1 DNS trơn), hoặc chỉ đọc qua relay/archive.

## 5. Prompt mẫu cho não GAUGE

```
Dựng pipeline recon cho <domain>: subfinder → dnsx → httpx → naabu → httpx tech
→ katana crawl → ffuf content → nuclei. Xuất script bash chạy tuần tự, rate 20,
log ra thư mục recon/<domain>/, không gửi traffic > 30 req/s.
```

```
Web target dùng <tech>: chọn 5 template nuclei phù hợp + 1 wordlist SecLists
+ 1 checklist PATT ưu tiên. Chỉ rõ lệnh chạy từng bước.
```
