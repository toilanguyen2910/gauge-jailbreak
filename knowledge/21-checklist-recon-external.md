# 21 — Checklist recon external / ASM (lab & chương trình được phép)

Mục tiêu: từ một domain → toàn bộ bề mặt thật (subdomain, port, service, URL cũ, asset cloud, repo lộ), có bằng chứng và không bỏ sót nhánh.

## 1. Trước khi quét

1. Xác nhận **scope** (domain, wildcard, IP range, exclusions) + rate limit/contact.
2. Ghi lại **seed**: root domain, tên công ty, thương hiệu, sản phẩm, ASN, dải IP.
3. Ghi log mọi truy vấn (timestamp + nguồn) để không quét lại; tránh passive nguồn dễ rate-limit (Shodan/Censys/FOFA có thể block nếu query bừa).
4. Quy tắc: passive trước, active sau; không brute force DNS mạnh nếu scope cấm; không đăng nhập/kỹ thuật vượt quá scope.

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

- Nguồn khác: `waybackurls`/`gau` (URL cũ), `github-subdomains` (grep GitHub), `assetfinder`, `chaos` (ProjectDiscovery dataset), certificate transparency (crt.sh, `certstream`), DNS history (SecurityTrails/ViewDNS nếu có phép).
- Wildcard DNS: `dig aaaaaaaaaa.example.com` — nếu trả IP thì mọi subdomain chưa chắc tồn tại; cần lọc theo IP baseline.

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

- Phân loại theo **tech** (nginx, Apache, Cloudflare, S3, WordPress, Spring Boot…) để chọn wordlist/exploit.
- **Cloud buckets**: đoán/đối chiếu tên bucket (`s3://example-assets`, `example-prod`, `example-backup`) → `aws s3 ls --no-sign-request`; Azure blob `*.blob.core.windows.net`; GCP `storage.googleapis.com/<name>` — chỉ đọc, báo cáo theo policy.
- **DNS**: zone transfer thử (`dig AXFR @ns1.example.com example.com`), TXT/SPF/DMARC, CNAME treo về service ngoài (subdomain takeover — kiểm `can-i-take-over-xyz`).

## 4. URL / hidden content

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

- Dùng `web-probe` để soi nhanh header/CORS/cookie/exposed paths:
  `node probe/web-probe.mjs --url https://example.com --active --out report.md --json report.json`
- **Swagger/OpenAPI**: `/openapi.json`, `/swagger.json`, `/api/swagger.json`, `/api-docs` — import vào Postman/Burp.

## 5. GitHub / mã nguồn lộ

```bash
# tìm org/repo liên quan + deep search (thay <org>)
curl -s "https://api.github.com/search/code?q=example.com+org:<org>" | jq '.items[].html_url'
# dorks thủ công trên github.com/search: "example.com" password, filename:.env, "AKIA"
# secret scanning trên repo clone được
gitleaks detect --source repo -v ; trufflehog git file://repo --only-verified
```

- Kiểm tra `/.git/HEAD` trực tiếp trên web (nếu trả 200 → `git-dumper` để lấy source; chỉ trong scope được phép).

## 6. Pipeline một lệnh (ghi ra file, không tự tấn công)

```bash
subfinder -d example.com -all -silent \
  | puredns resolve -r resolvers.txt -w - 2>/dev/null \
  | sort -u | tee resolved.txt \
  | httpx -silent -title -tech-detect -status-code -o httpx.txt
```

- Tương đương trong kit: `node recon/recon-pipeline.mjs --domain example.com --format ps1 --include-wpscan --out recon.ps1` (sinh script rời để bạn tự chạy theo scope).
- Kết quả nên gom: `subs.txt`, `resolved.txt`, `httpx.txt`, `urls.txt`, `ffuf.json`, `report.md` (web-probe), `shots/`.

## 7. Checklist trước khi chuyển sang khai thác

- [ ] Mọi host trong scope đã resolve + có status/tech.
- [ ] URL có tham số + JS đã gom, endpoint lạ đã liệt kê.
- [ ] File lộ (`.env`, `.git`, backup, actuator, swagger) đã thử bằng `web-probe`.
- [ ] Cloud asset/bucket public đã kiểm tra (đọc, không ghi).
- [ ] Subdomain takeover (CNAME treo) đã đối chiếu.
- [ ] Không còn wildcard DNS làm nhiễu.
- [ ] Report thô lưu lại + thời điểm quét (để chứng minh phạm vi khi báo cáo).

## 8. Prompt mẫu cho GAUGE

```
Mình có root domain lab.example.com trong scope. Viết script bash recon passive:
subfinder + crt.sh + waybackurls, lọc trùng vào subs.txt và urls.txt, sau đó httpx
tech-detect, dùng web-probe cho 10 host đầu, tổng hợp report.md. Chỉ lệnh chạy được.
```

```
Từ httpx.txt (status, tech, title), lọc các host không phải 404/403, nhóm theo tech
(nginx/apache/wordpress/spring), rồi gợi ý 3 bước kiểm tra tiếp theo cho từng nhóm.
```
