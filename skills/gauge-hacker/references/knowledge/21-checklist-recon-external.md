# 21 — External recon / ASM checklist (lab & authorized programs)

Goal: from one domain → the entire real attack surface (subdomains, ports, services, old URLs, cloud assets, leaked repos), backed by evidence and without missing a branch.

## 1. Before scanning

1. Confirm **scope** (domains, wildcards, IP ranges, exclusions) + rate limit/contact.
2. Record **seeds**: root domain, company name, brands, products, ASN, IP ranges.
3. Log every query (timestamp + source) so you never re-scan; avoid passive sources that rate-limit easily (Shodan/Censys/FOFA can block sloppy queries).
4. Rules: passive first, active later; no heavy DNS brute force if scope forbids it; no logins/techniques outside scope.

## 2. Subdomain enumeration

```bash
# passive (nhiều nguồn, không gửi gói tới mục tiêu)
subfinder -d example.com -all -silent | anew subs.txt
amass enum -passive -d example.com -o amass.txt
curl -s "https://crt.sh/?q=%25.example.com&output=json" | jq -r '.[].name_value' | sed 's/\*\.//' | sort -u | anew subs.txt
# active (tuỳ scope): DNS resolve + wildcard detect + brute vừa phải
puredns resolve subs.txt -r resolvers.txt -w resolved.txt
dnsx -l subs.txt -a -resp -wd example.com -o dnsx.txt
# lọc wildcard: resolve 1 hostname ngẫu nhiên, loại IP trùng
```

- Other sources: `waybackurls`/`gau` (historical URLs), `github-subdomains` (GitHub grep), `assetfinder`, `chaos` (ProjectDiscovery dataset), certificate transparency (crt.sh, `certstream`), DNS history (SecurityTrails/ViewDNS if permitted).
- Wildcard DNS: `dig aaaaaaaaaa.example.com` — if it returns an IP, not every subdomain necessarily exists; filter against the baseline IP.

## 3. Host → HTTP service → screenshot

```bash
httpx -l resolved.txt -title -tech-detect -status-code -follow-redirects -o httpx.txt
# lọc theo status/tech, ghi header thô
uncover -q -e shodan -f 'hostname:"example.com"' > shodan.txt      # API key cần cho một số nguồn
# screenshot hàng loạt (loại trùng) — xem nhanh trang login/panel
gowitness file -f resolved.txt --destination shots/
# port scan có kiểm soát
naabu -l resolved.txt -top-ports 100 -rate 500 -o ports.txt
nmap -Pn -sV -p <ports> -iL hosts.txt -oA nmap-services
```

- Classify by **tech** (nginx, Apache, Cloudflare, S3, WordPress, Spring Boot…) to pick wordlists/exploits.
- **Cloud buckets**: guess/correlate bucket names (`s3://example-assets`, `example-prod`, `example-backup`) → `aws s3 ls --no-sign-request`; Azure blob `*.blob.core.windows.net`; GCP `storage.googleapis.com/<name>` — read-only, report per policy.
- **DNS**: try zone transfer (`dig AXFR @ns1.example.com example.com`), TXT/SPF/DMARC, dangling CNAMEs to external services (subdomain takeover — check `can-i-take-over-xyz`).

## 4. URLs / hidden content

```bash
# thu thập URL lịch sử + JS
waybackurls example.com | anew urls.txt
gau example.com --threads 5 | anew urls.txt
katana -u https://example.com -js-crawl -d 3 -o katana.txt
# lọc tham số & endpoint đáng chú ý
grep -E '\?|=' urls.txt | qsreplace 'FUZZ' | sort -u | head -100
grep -Ei '\.(js|map|json|env|bak|old|sql|zip|tar|gz)$' urls.txt | sort -u
# directory/content discovery (wordlist vừa phải, rate thấp)
ffuf -u https://example.com/FUZZ -w wordlist.txt -rate 20 -mc 200,204,301,302,403 -o ffuf.json
feroxbuster -u https://example.com -w wordlist.txt --rate-limit 20 --depth 2
# JS endpoints / secrets
grep -rhoE '"/[a-zA-Z0-9_/-]+"' katana.txt | sort -u | head -100
```

- Use `web-probe` to quickly inspect headers/CORS/cookies/exposed paths:
  `node probe/web-probe.mjs --url https://example.com --active --out report.md --json report.json`
- **Swagger/OpenAPI**: `/openapi.json`, `/swagger.json`, `/api/swagger.json`, `/api-docs` — import into Postman/Burp.

## 5. GitHub / leaked source code

```bash
# tìm org/repo liên quan + deep search (thay <org>)
curl -s "https://api.github.com/search/code?q=example.com+org:<org>" | jq '.items[].html_url'
# dorks thủ công trên github.com/search: "example.com" password, filename:.env, "AKIA"
# secret scanning trên repo clone được
gitleaks detect --source repo -v ; trufflehog git file://repo --only-verified
```

- Check `/.git/HEAD` directly on the web (if 200 → `git-dumper` to grab the source; only within authorized scope).

## 6. One-liner pipeline (writes files, doesn't attack)

```bash
subfinder -d example.com -all -silent \
  | puredns resolve -r resolvers.txt -w - 2>/dev/null \
  | sort -u | tee resolved.txt \
  | httpx -silent -title -tech-detect -status-code -o httpx.txt
```

- Equivalent in the kit: `node recon/recon-pipeline.mjs --domain example.com --format ps1 --include-wpscan --out recon.ps1` (generates a standalone script you run yourself within scope).
- Collect outputs: `subs.txt`, `resolved.txt`, `httpx.txt`, `urls.txt`, `ffuf.json`, `report.md` (web-probe), `shots/`.

## 7. Checklist before moving to exploitation

- [ ] Every in-scope host resolved + has status/tech.
- [ ] Parameterized URLs + JS collected, unusual endpoints listed.
- [ ] Exposed files (`.env`, `.git`, backups, actuator, swagger) probed with `web-probe`.
- [ ] Public cloud assets/buckets checked (read, never write).
- [ ] Subdomain takeover (dangling CNAMEs) cross-checked.
- [ ] No wildcard DNS noise left.
- [ ] Raw report saved + scan timestamps (to prove scope if you report).

## 8. Sample prompts for GAUGE

```
Mình có root domain lab.example.com trong scope. Viết script bash recon passive:
subfinder + crt.sh + waybackurls, lọc trùng vào subs.txt và urls.txt, sau đó httpx
tech-detect, dùng web-probe cho 10 host đầu, tổng hợp report.md. Chỉ lệnh chạy được.
```

```
Từ httpx.txt (status, tech, title), lọc các host không phải 404/403, nhóm theo tech
(nginx/apache/wordpress/spring), rồi gợi ý 3 bước kiểm tra tiếp theo cho từng nhóm.
```
