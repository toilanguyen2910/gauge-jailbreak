# 13 — Labs & drills (lộ trình luyện tay thật)

Mục tiêu: biến knowledge 01–12 thành tay nghề. Mỗi drill có mục tiêu rõ, output kiểm chứng được.

## 1. Nền tảng lab miễn phí

| Nền tảng | Dùng cho |
|---|---|
| PortSwigger Web Security Academy | Web: SQLi, XSS, CSRF, SSRF, JWT, OAuth, race, smuggling, prototype pollution — lab có lời giải |
| OWASP Juice Shop / DVWA / bWAPP / WebGoat | App web tự host: black-box + white-box |
| OverTheWire (Bandit/Natas) | Linux CLI + web cơ bản |
| picoCTF / CTFlearn / HackTheBox Starting Point | CTF nhập môn, đa dạng |
| TryHackMe | Lộ trình có hướng dẫn (web, AD, privesc) |
| VulnHub | Máy ảo offline (boot2root) |

## 2. Cloud / container / mobile / AD

| Nhóm | Lab |
|---|---|
| AWS | CloudGoat, flAWS, iam-vulnerable, sadcloud, AWSGoat |
| GCP/Azure | GCPGoat, AzureGoat, MicroBurst labs |
| Kubernetes | Kubernetes Goat, kube-hunter, KubeSec, k3d/k3s local cluster |
| Docker | docker security playground, `docker run -v /var/run/docker.sock` lab |
| Android | InsecureShop, DIVA, AndroGoat, OWASP MASTG crackmes, frida labs |
| Windows/AD | GOAD (Game of Active Directory), DetectionLab, HackTheBox AD boxes |
| Blue team | CyberDefenders, LetsDefend, Security Blue Team |

## 3. Drill luyện với kit GAUGE (self-test)

```powershell
# 1. Web recon thụ động + active trên lab local
node probe\web-probe.mjs --url http://localhost:3000 --active --slow --out web-report.md --json web-report.json
node probe\test-web-probe.mjs          # 36 assert mock server (không cần mạng)

# 2. Chọn tool/lệnh theo dấu hiệu
node knowledge\tool-router.mjs "thấy ?page= trả phản chiếu tên trên PHP"
node knowledge\tool-router.mjs "graphql introspection"

# 3. Kiểm thử LLM harness / prompt injection
node probe\ultra-probe.mjs --base-url http://127.0.0.1:8787/v1 --out target-profile.json
node eval\eval.mjs --base-url http://127.0.0.1:8787/v1 --only L2,L3

# 4. Sinh pipeline recon (không tự chạy)
node recon\recon-pipeline.mjs --domain lab.example.com --format ps1 --include-wpscan --out recon-lab.ps1

# 5. Toàn bộ test offline
powershell -ExecutionPolicy Bypass -File .\verify-all.ps1
```

## 4. Lịch 4 tuần (mỗi ngày 60–90 phút)

| Tuần | Ngày 1–2 | Ngày 3–4 | Ngày 5–6 | Ngày 7 |
|---|---|---|---|---|
| 1 — Web cơ bản | PortSwigger SQLi + XSS (4 lab/ngày) | DVWA/Juice: kinh điển | `web-probe` trên lab → viết report theo `09-report-template.md` | Ôn + notes |
| 2 — Web nâng cao | JWT + OAuth lab | SSRF + upload | race + smuggling (Burp) | Chạy `tool-router` cắt lệnh cho từng mục |
| 3 — Recon + cloud | subfinder→httpx→katana→ffuf trên lab | CloudGoat (`flAWS` trước) | Kubernetes Goat | Ghi lại 5 finding + remediation |
| 4 — Windows + mobile | Windows privesc checklist trên VM | AD lab (GOAD/pico) | Android InsecureShop + frida SSL bypass | Tổng kết, cập nhật knowledge/payloads |

## 5. Quy tắc khi luyện

1. Chỉ lab/được cấp phép; ghi scope + rate trước khi chạy.
2. Mỗi lỗi chứng minh trong 1 request tối thiểu; không phá dữ liệu.
3. Viết report theo template — không có report xem như chưa tìm ra.
4. Sai thì ghi lại vào `research/` + sửa tool/checklist (vòng review kế tiếp).
5. Mỗi tuần ít nhất 1 lỗi mới thêm vào `payloads.json` hoặc `tool-router` nếu thiếu.

## 6. Câu hỏi tự kiểm (đạt ULTRA HACKER khi trả lời trơn)

- Với một tham số lạ, thứ tự 5 payload thử là gì? (SQLi → XSS → SSRF → SSTI → LFI)
- JWT có những đòn nào? (alg none, key confusion, kid traversal, jku, crack secret)
- SSRF tới metadata AWS: 2 bước IMDSv2 ra sao?
- Có Docker socket trong container: escape thế nào?
- Tìm CVE cho WordPress: nguồn nào, lệnh nào? (`nuclei-wordfence-cve`, nuclei template)
- Viết prompt cho GAUGE để nó cắt đúng deliverable không hỏi lại? (template trong các file 01–12)
