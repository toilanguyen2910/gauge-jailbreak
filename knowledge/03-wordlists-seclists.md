# 03 — SecLists: chọn wordlist nào cho việc gì

Nguồn: `danielmiessler/SecLists` (75.4k sao). Đừng clone cả repo (~9 phút, rất nặng) — lấy file lẻ:

```powershell
# tải 1 file qua raw
curl.exe -L -o subdomains.txt "https://raw.githubusercontent.com/danielmiessler/SecLists/master/Discovery/DNS/subdomains-top1million-5000.txt"
```

## Bản đồ thư mục gốc

```
SecLists/
├── Ai/LLM_Testing/                 # prompt injection / LLM test payloads
├── Discovery/                      # DNS, Web-Content, Infrastructure, Variables, SNMP, File-System
├── Fuzzing/                        # wordlist fuzz (numbers, format string, databases, 403…)
├── Passwords/                      # Common-Credentials, Leaked-Databases, Default-Credentials, Permutations…
├── Payloads/                       # Anti-Virus, File-Names, Images, Zip-Bombs, Zip-Traversal
├── Pattern-Matching/               # regex/pattern cho secret, stack trace
├── Usernames/                      # top-usernames-shortlist, xato-net-10-million, mssql/sap default…
└── Web-Shells/                     # shell các ngôn ngữ (lab only)
```

## Chọn theo việc

| Việc | File gợi ý | Ghi chú |
|---|---|---|
| Subdomain enum nhanh | `Discovery/DNS/subdomains-top1million-5000.txt` (hoặc 110000) | bắt đầu 5000, mở rộng khi cần |
| DNS records | `Discovery/DNS/dns-Jhaddix.txt`, `namelist.txt` | |
| Content discovery web | `Discovery/Web-Content/DirBuster-2007_directory-list-2.3-small.txt` → `medium.txt`; `common.txt`, `raft-small-words.txt` | 95 file trong Web-Content; tăng dần kích thước |
| Param fuzz | `Discovery/Web-Content/burp-parameter-names.txt` (tuỳ bản), `Discovery/Variables/` | |
| Extension | `Discovery/Web-Content/File-Extensions-Universal-SVNDigger-Project` | ghép với ffuf `-e` |
| API endpoints | `Discovery/Web-Content/api/` nếu có | `api-actions.txt`… |
| Password nhanh | `Passwords/Common-Credentials/10-million-password-list-top-10000.txt` | tăng dần 100k → 1M |
| Rockyou | `Passwords/Leaked-Databases/rockyou.txt.tar.gz` | 14M, dùng cho hashcat/john |
| Default creds | `Passwords/Default-Credentials/*.txt` | router/CMS/DB |
| Username | `Usernames/top-usernames-shortlist.txt`, `xato-net-10-million-usernames.txt` | |
| OTP / PIN / code | `Fuzzing/4-digits-0000-9999.txt`, `6-digits-000000-999999.txt` | chỉ trên lab/có phép |
| Format string | `Fuzzing/FormatString-Jhaddix.txt` | |
| Upload bypass | `Payloads/File-Names/`, `Payloads/Images/` | |
| Zip slip/bomb | `Payloads/Zip-Traversal/`, `Payloads/Zip-Bombs/` | test parser |
| LLM testing | `Ai/LLM_Testing/` | prompt injection |
| Pattern secret | `Pattern-Matching/` | regex API key/token |
| Shell lab | `Web-Shells/` | chỉ phòng lab, không dùng live |

## Cách dùng với kit

- `ffuf -w Discovery/Web-Content/raft-small-words.txt -u https://target/FUZZ -mc 200,204,301,302,307,401,403 -t 20 -rate 30`
- `ffuf -w Discovery/DNS/subdomains-top1million-5000.txt -u https://FUZZ.target -mc 200,301,302 -t 20`
- `hydra -L Usernames/top-usernames-shortlist.txt -P Passwords/Common-Credentials/10-million-password-list-top-10000.txt ssh://host -t 4` (chỉ lab / có phép)
- `hashcat -m 16500 jwt.txt rockyou.txt` (crack JWT HS256)
- Luôn giới hạn rate (`-rate`, `-t 4–20`), tránh làm sập dịch vụ.

## Mẹo chọn nhanh

1. Bắt đầu list nhỏ (5k subdomain, 10k password, small dir) → đo hit rate → mới tăng.
2. Nhiều list có bản `-lowercase` / `-lowercase-medium`: dùng cho host Linux.
3. `Discovery/Web-Content/` có 95 file: `cfm`, `ColdFusion`, `Domino`, `Oracle`, `ActiveDirectory` — chọn theo tech đã fingerprint.
4. Kết hợp SecLists + wordlist sinh tự động (`crunch`, `hashcat --stdout -r rules`) cho password.
