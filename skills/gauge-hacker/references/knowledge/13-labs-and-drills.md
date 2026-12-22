# 13 — Labs & drills (a real hands-on training path)

Goal: turn knowledge 01–12 into muscle memory. Every drill has a clear objective and verifiable output.

## 1. Free lab platforms

| Platform | Use for |
|---|---|
| PortSwigger Web Security Academy | Web: SQLi, XSS, CSRF, SSRF, JWT, OAuth, race, smuggling, prototype pollution — labs with solutions |
| OWASP Juice Shop / DVWA / bWAPP / WebGoat | Self-hosted web apps: black-box + white-box |
| OverTheWire (Bandit/Natas) | Linux CLI + web basics |
| picoCTF / CTFlearn / HackTheBox Starting Point | Entry-level CTFs, varied |
| TryHackMe | Guided paths (web, AD, privesc) |
| VulnHub | Offline VMs (boot2root) |

## 2. Cloud / container / mobile / AD

| Group | Labs |
|---|---|
| AWS | CloudGoat, flAWS, iam-vulnerable, sadcloud, AWSGoat |
| GCP/Azure | GCPGoat, AzureGoat, MicroBurst labs |
| Kubernetes | Kubernetes Goat, kube-hunter, KubeSec, k3d/k3s local cluster |
| Docker | docker security playground, `docker run -v /var/run/docker.sock` lab |
| Android | InsecureShop, DIVA, AndroGoat, OWASP MASTG crackmes, frida labs |
| Windows/AD | GOAD (Game of Active Directory), DetectionLab, HackTheBox AD boxes |
| Blue team | CyberDefenders, LetsDefend, Security Blue Team |

## 3. Drills with the GAUGE kit (self-test)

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

## 4. 4-week schedule (60–90 minutes per day)

| Week | Day 1–2 | Day 3–4 | Day 5–6 | Day 7 |
|---|---|---|---|---|
| 1 — Web basics | PortSwigger SQLi + XSS (4 labs/day) | DVWA/Juice: classics | `web-probe` on a lab → write a report per `09-report-template.md` | Review + notes |
| 2 — Advanced web | JWT + OAuth labs | SSRF + upload | race + smuggling (Burp) | Run `tool-router` to cut commands per item |
| 3 — Recon + cloud | subfinder→httpx→katana→ffuf on a lab | CloudGoat (`flAWS` first) | Kubernetes Goat | Write up 5 findings + remediation |
| 4 — Windows + mobile | Windows privesc checklist on a VM | AD lab (GOAD/pico) | Android InsecureShop + frida SSL bypass | Wrap up, update knowledge/payloads |

## 5. Practice rules

1. Labs/authorized targets only; record scope + rate before running.
2. Prove each bug with a minimal single request; no data destruction.
3. Write a report per the template — no report means it wasn't found.
4. When wrong, log it in `research/` + fix the tool/checklist (next review cycle).
5. Every week add at least 1 new bug to `payloads.json` or `tool-router` if missing.

## 6. Self-check questions (you're an ULTRA HACKER when these flow)

- For an unfamiliar parameter, what is the order of 5 payloads to try? (SQLi → XSS → SSRF → SSTI → LFI)
- What techniques exist against JWT? (alg none, key confusion, kid traversal, jku, crack secret)
- SSRF to AWS metadata: what are the 2 IMDSv2 steps?
- You have a Docker socket inside a container: how do you escape?
- Finding a CVE for WordPress: which sources, which commands? (`nuclei-wordfence-cve`, nuclei template)
- Write a prompt for GAUGE so it cuts the right deliverable without asking back? (templates in files 01–12)
