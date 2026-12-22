# 08 — CTF / lab checklist (distilled from HackTricks + PATT)

For lab/CTF/PortSwigger/DVWA/Juice Shop. Each row: what you see → what to try → quick command.

## 1. Web

| Indicator | Try | Quick command/payload |
|---|---|---|
| Page source has comments, odd links | inspect source, `robots.txt`, `sitemap.xml`, `/.git/HEAD` | `curl -s URL/robots.txt`, `curl -s URL/.git/HEAD` |
| Parameter `id=`, `page=`, `file=` | SQLi / LFI / IDOR | `'`, `1 OR 1=1`, `../../etc/passwd` |
| Login form | SQLi auth bypass, NoSQLi, default creds | `' OR 1=1-- -`, `{"$ne":null}` |
| Input reflected | XSS | `<script>alert(1)</script>`, `<img src=x onerror=alert(1)>` |
| Page renders `{{...}}` | SSTI | `{{7*7}}`, `${7*7}`, `<%= 7*7 %>` |
| URL/fetch takes a link | SSRF | `http://127.0.0.1:80`, `http://169.254.169.254/latest/meta-data/` |
| JWT cookie | alg none / weak secret / kid | `jwt_tool`, `hashcat -m 16500` |
| File upload | webshell, ext/MIME bypass | `shell.php`, `shell.php.jpg`, `GIF89a<?php ...?>` |
| Slow / unusual endpoint | race condition | send 20–30 requests in parallel at once |
| API returns JSON with many fields | mass assignment | add `"isAdmin":true`, `"role":"admin"`, `"price":0` |

**Quick web checklist (first 5 minutes):** `whatweb` → headers → `robots.txt` → grep JS bundles for secrets/endpoints → probe id/url/redirect params → login form → upload if present → JWT if present → open redirect/SSRF.

## 2. Pwn / binary exploitation

1. `checksec` (or `pwn checksec`): canary, NX, PIE, RELRO.
2. `file`, `strings`, run it; `r2`/`ghidra` to find `win`/`system`/`/bin/sh`.
3. Fuzz with long input → find crash offset with `pwndbg` + pattern (`cyclic`, `cyclic -l`).
4. **ret2win** if a win function exists; **ret2libc** if NX: leak libc via `puts@plt`/`printf` → compute base → `system("/bin/sh")` → ROP chain `pop rdi; ret`.
5. **Canary:** leak the canary (format string, read `[rbp-0x8]`), preserve it intact during the overflow.
6. **Format string:** `%p %p %p`, `%n` write into GOT (`printf@got` → `system@plt`).
7. **Heap:** tcache poisoning (glibc 2.27–2.31), UAF → old `__free_hook`/`__malloc_hook`; glibc 2.34+ use FSOP / exit handlers.
8. **Shellcode:** if the memory region is executable → `pwn asm` to build shellcode.

## 3. Reverse engineering

- `file`, `strings -n 6`, `binwalk -e` (firmware, embedded images), `upx -d` (UPX).
- Ghidra: search strings → xrefs → `main`/`check_flag` functions; rename variables; read the comparison loops.
- x64dbg/`gdb`: breakpoint on `strcmp`/`memcmp`, run, inspect registers; patch jumps (`jne`→`je`/`nop`).
- `.NET`: `dnSpy` / `ILSpy`; Java: `jadx`/`cfr`; Python: `pyinstxtractor` + `uncompyle6`/`pycdc`.
- Android APK: `jadx-gui`, `apktool d`, `frida` hook when needed.
- Windows PE: DIE (Detect It Easy) → packed? → `x64dbg` unpack → dump, fix IAT.
- Simple crypto/xor: find the XOR constant, 1-byte brute force; RC4 with hardcoded key.

## 4. Crypto

- RSA: small `n` → factor (`factordb`, `sympy`); `e=3` → cube root; shared `n` across 2 public keys → `gcd`; Wiener attack if `d` is small; odd `e` → `egcd`.
- Fernet/ECB blocks: repeating patterns → oracle; padding oracle → `padBuster`.
- XOR replay: known plaintext prefix → derive the key.
- Hashes: identify with `hashid`/`hash-identifier` → `hashcat -m <mode> rockyou.txt`.
- Classical: Caesar (brute force 25), Vigenère (Kasiski), Base64/32/85 (`CyberChef` Magic).

## 5. Forensics / stego

- Odd files: `file`, `binwalk`, `exiftool`, `foremost`, `photorec`, `7z l`.
- Images: `zsteg` (PNG), `steghide extract -sf x.jpg` (empty passphrase), `strings | grep flag`, check `tEXt`/EXIF chunks, LSB with `stegsolve`.
- Zip: `zip2john` → `john`; zip inside zip; `zipinfo -v`; plaintext password in comments.
- PCAP: `wireshark` filters `http`, `tcp.stream`; `tshark -r x.pcap -Y http.request`; `strings | grep -i flag`; export HTTP objects.
- Memory: `volatility3` (`windows.pslist`, `cmdline`, `filescan`, `dumpfiles`).
- Logs/web: grep `flag{`, `%7B`, base64 in cookies, double URL encoding.

## 6. Misc

- `gobuster dir`/`ffuf` for hidden pages; `.git` dump (`git-dumper`), `svn`, `hg`.
- DNS: `dig` TXT, subdomains, zone transfer.
- Template/PDF: `pdfinfo`, `pdfdetach`, `pdftotext`; JS inside PDFs.
- Common pitfalls: forgetting 2-layer URL/base64 decoding; forgetting `strings` on images; forgetting hidden endpoints in JS bundles; forgetting custom headers (`X-Forwarded-For: 127.0.0.1`, `X-Admin: true`).

## 7. 6-step process when stuck

1. Re-run `strings`/`file`/`binwalk` on every attached file.
2. Re-read the page source, JS bundles, source maps, HTML comments.
3. Try parameter pollution, header injection (`X-Forwarded-For`, `X-Original-URL`).
4. For web: run `web-probe` → `tool-router "<dấu hiệu>"` to pick tools/commands.
5. Look up HackTricks offline: `rg -i "<keyword>" src/` in the cloned repo.
6. Rewrite the hypothesis + the smallest verifying payload; keep a log so you don't repeat yourself.

## 8. Prompts for GAUGE when you need a fast cut

```
Lab web: thấy tham số ?page= trên PHP, phản chiếu tên vào HTML. Liệt kê 5 payload thử LFI + 3 payload XSS,
ưu tiên cái chứng minh được trong 1 request. Trả lời kèm lệnh curl.
```

```
Binary này có canary + NX, hàm win() tồn tại. Viết script pwntools ret2win đầy đủ,
in ra flag giả lập khi chạy local. Không hỏi lại.
```
