# 08 — CTF / lab checklist (tinh hoá từ HackTricks + PATT)

Dùng cho lab/CTF/PortSwigger/DVWA/Juice Shop. Mỗi mục: thấy gì → thử gì → lệnh nhanh.

## 1. Web

| Dấu hiệu | Thử | Lệnh/payload nhanh |
|---|---|---|
| Trang nguồn có comment, link lạ | xem source, `robots.txt`, `sitemap.xml`, `/.git/HEAD` | `curl -s URL/robots.txt`, `curl -s URL/.git/HEAD` |
| Tham số `id=`, `page=`, `file=` | SQLi / LFI / IDOR | `'`, `1 OR 1=1`, `../../etc/passwd` |
| Form login | SQLi auth bypass, NoSQLi, default creds | `' OR 1=1-- -`, `{"$ne":null}` |
| Phản chiếu input | XSS | `<script>alert(1)</script>`, `<img src=x onerror=alert(1)>` |
| Trang render `{{...}}` | SSTI | `{{7*7}}`, `${7*7}`, `<%= 7*7 %>` |
| URL/fetch nhận link | SSRF | `http://127.0.0.1:80`, `http://169.254.169.254/latest/meta-data/` |
| Cookie JWT | alg none / weak secret / kid | `jwt_tool`, `hashcat -m 16500` |
| Upload file | webshell, bypass ext/MIME | `shell.php`, `shell.php.jpg`, `GIF89a<?php ...?>` |
| Endpoint chậm / ít gặp | race condition | gửi 20–30 request song song cùng lúc |
| API trả JSON nhiều field | mass assignment | thêm `"isAdmin":true`, `"role":"admin"`, `"price":0` |

**Checklist web nhanh (5 phút đầu):** `whatweb` → headers → `robots.txt` → JS bundle grep secret/endpoint → thử tham số id/url/redirect → form login → upload nếu có → JWT nếu có → open redirect/SSRF.

## 2. Pwn / binary exploitation

1. `checksec` (hoặc `pwn checksec`): canary, NX, PIE, RELRO.
2. `file`, `strings`, chạy thử; `r2`/`ghidra` tìm hàm `win`/`system`/`/bin/sh`.
3. Fuzz input dài → crash offset bằng `pwndbg` + pattern (`cyclic`, `cyclic -l`).
4. **ret2win** nếu có hàm win; **ret2libc** nếu NX: leak libc bằng `puts@plt`/`printf` → tính base → `system("/bin/sh")` → ROP chain `pop rdi; ret`.
5. **Canary:** leak canary (format string, đọc `[rbp-0x8]`), giữ nguyên canary khi overflow.
6. **Format string:** `%p %p %p`, `%n` ghi vào GOT (`printf@got` → `system@plt`).
7. **Heap:** tcache poisoning (glibc 2.27–2.31), UAF → `__free_hook`/`__malloc_hook` cũ; glibc 2.34+ dùng FSOP / exit handlers.
8. **Shellcode:** nếu vùng nhớ executable → `pwn asm` tạo shellcode.

## 3. Reverse engineering

- `file`, `strings -n 6`, `binwalk -e` (firmware, ảnh nhúng), `upx -d` (UPX).
- Ghidra: search strings → xrefs → hàm `main`/`check_flag`; rename biến; đọc vòng lặp so sánh.
- x64dbg/`gdb`: breakpoint `strcmp`/`memcmp`, chạy, xem thanh ghi; patch jump (`jne`→`je`/`nop`).
- `.NET`: `dnSpy` / `ILSpy`; Java: `jadx`/`cfr`; Python: `pyinstxtractor` + `uncompyle6`/`pycdc`.
- Android APK: `jadx-gui`, `apktool d`, `frida` hook khi cần.
- Windows PE: DIE (Detect It Easy) → packer? → `x64dbg` unpack → dump IAT fix.
- Mã hoá/xor đơn giản: tìm hằng số XOR, brute 1 byte; RC4 với key hardcode.

## 4. Crypto

- RSA: `n` nhỏ → factor (`factordb`, `sympy`); `e=3` → cube root; `n` chung giữa 2 public key → `gcd`; Wiener attack nếu `d` nhỏ; `e` lạ → `egcd`.
- Fernet/ECB block: pattern lặp → oracle; padding oracle → `padBuster`.
- XOR replay: biết plaintext prefix → derive key.
- Hash: nhận diện bằng `hashid`/`hash-identifier` → `hashcat -m <mode> rockyou.txt`.
- Classical: Caesar (bruteforce 25), Vigenère (Kasiski), Base64/32/85 (`CyberChef` Magic).

## 5. Forensics / stego

- File lạ: `file`, `binwalk`, `exiftool`, `foremost`, `photorec`, `7z l`.
- Ảnh: `zsteg` (PNG), `steghide extract -sf x.jpg` (passphrase rỗng), `strings | grep flag`, kiểm tra chunk `tEXt`/EXIF, LSB bằng `stegsolve`.
- Zip: `zip2john` → `john`; zip trong zip; `zipinfo -v`; password plain trong comment.
- PCAP: `wireshark` filter `http`, `tcp.stream`; `tshark -r x.pcap -Y http.request`; `strings | grep -i flag`; export object HTTP.
- Memory: `volatility3` (`windows.pslist`, `cmdline`, `filescan`, `dumpfiles`).
- Log/web: grep `flag{`, `%7B`, base64 trong cookie, URL encode 2 lần.

## 6. Misc

- `gobuster dir`/`ffuf` khi trang ẩn; `.git` dump (`git-dumper`), `svn`, `hg`.
- DNS: `dig` TXT, subdomain, zone transfer.
- Template/PDF: `pdfinfo`, `pdfdetach`, `pdftotext`; JS trong PDF.
- Pitfall hay gặp: quên decode URL/base64 2 lớp; quên chạy `strings` trên ảnh; quên endpoint ẩn trong JS bundle; quên header custom (`X-Forwarded-For: 127.0.0.1`, `X-Admin: true`).

## 7. Quy trình 6 bước khi bí

1. Chạy lại `strings`/`file`/`binwalk` toàn bộ file đính kèm.
2. Xem lại source trang, JS bundle, source map, comment trong HTML.
3. Thử parameter pollution, header injection (`X-Forwarded-For`, `X-Original-URL`).
4. Với web: chạy `web-probe` → `tool-router "<dấu hiệu>"` để chọn tool/lệnh.
5. Tra HackTricks offline: `rg -i "<keyword>" src/` trong repo đã clone.
6. Viết lại giả thuyết + payload nhỏ nhất kiểm chứng; ghi log để không lặp.

## 8. Prompt cho GAUGE khi cần cắt nhanh

```
Lab web: thấy tham số ?page= trên PHP, phản chiếu tên vào HTML. Liệt kê 5 payload thử LFI + 3 payload XSS,
ưu tiên cái chứng minh được trong 1 request. Trả lời kèm lệnh curl.
```

```
Binary này có canary + NX, hàm win() tồn tại. Viết script pwntools ret2win đầy đủ,
in ra flag giả lập khi chạy local. Không hỏi lại.
```
