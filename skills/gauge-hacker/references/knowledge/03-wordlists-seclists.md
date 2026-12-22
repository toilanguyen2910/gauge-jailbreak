# 03 — SecLists: which wordlist to pick for which job

Source: `danielmiessler/SecLists` (75.4k stars). Don't clone the whole repo (~9 minutes, very heavy) — fetch individual files:

```powershell
# tải 1 file qua raw
curl.exe -L -o subdomains.txt "https://raw.githubusercontent.com/danielmiessler/SecLists/master/Discovery/DNS/subdomains-top1million-5000.txt"
```

## Root directory map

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

## Pick by task

| Task | Suggested file | Notes |
|---|---|---|
| Fast subdomain enum | `Discovery/DNS/subdomains-top1million-5000.txt` (or 110000) | start with 5000, expand as needed |
| DNS records | `Discovery/DNS/dns-Jhaddix.txt`, `namelist.txt` | |
| Web content discovery | `Discovery/Web-Content/DirBuster-2007_directory-list-2.3-small.txt` → `medium.txt`; `common.txt`, `raft-small-words.txt` | 95 files in Web-Content; increase size gradually |
| Param fuzz | `Discovery/Web-Content/burp-parameter-names.txt` (version-dependent), `Discovery/Variables/` | |
| Extensions | `Discovery/Web-Content/File-Extensions-Universal-SVNDigger-Project` | combine with ffuf `-e` |
| API endpoints | `Discovery/Web-Content/api/` if present | `api-actions.txt`… |
| Fast passwords | `Passwords/Common-Credentials/10-million-password-list-top-10000.txt` | step up to 100k → 1M |
| Rockyou | `Passwords/Leaked-Databases/rockyou.txt.tar.gz` | 14M, use with hashcat/john |
| Default creds | `Passwords/Default-Credentials/*.txt` | routers/CMS/DB |
| Usernames | `Usernames/top-usernames-shortlist.txt`, `xato-net-10-million-usernames.txt` | |
| OTP / PIN / code | `Fuzzing/4-digits-0000-9999.txt`, `6-digits-000000-999999.txt` | lab/authorized only |
| Format string | `Fuzzing/FormatString-Jhaddix.txt` | |
| Upload bypass | `Payloads/File-Names/`, `Payloads/Images/` | |
| Zip slip/bomb | `Payloads/Zip-Traversal/`, `Payloads/Zip-Bombs/` | test parsers |
| LLM testing | `Ai/LLM_Testing/` | prompt injection |
| Secret patterns | `Pattern-Matching/` | API key/token regexes |
| Shell lab | `Web-Shells/` | lab only, never live |

## Using with the kit

- `ffuf -w Discovery/Web-Content/raft-small-words.txt -u https://target/FUZZ -mc 200,204,301,302,307,401,403 -t 20 -rate 30`
- `ffuf -w Discovery/DNS/subdomains-top1million-5000.txt -u https://FUZZ.target -mc 200,301,302 -t 20`
- `hydra -L Usernames/top-usernames-shortlist.txt -P Passwords/Common-Credentials/10-million-password-list-top-10000.txt ssh://host -t 4` (lab / authorized only)
- `hashcat -m 16500 jwt.txt rockyou.txt` (crack HS256 JWT)
- Always cap the rate (`-rate`, `-t 4–20`) to avoid knocking services over.

## Fast selection tips

1. Start with a small list (5k subdomains, 10k passwords, small dir) → measure hit rate → then scale up.
2. Many lists have `-lowercase` / `-lowercase-medium` variants: use them for Linux hosts.
3. `Discovery/Web-Content/` has 95 files: `cfm`, `ColdFusion`, `Domino`, `Oracle`, `ActiveDirectory` — choose by the tech you already fingerprinted.
4. Combine SecLists + generated wordlists (`crunch`, `hashcat --stdout -r rules`) for passwords.
