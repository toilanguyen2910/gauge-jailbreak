# 12 — Cheatsheet Mobile / Android (lab / app của bạn)

## 1. Recon APK

```bash
apktool d app.apk -o app_dec            # smali + resources + AndroidManifest
jadx-gui app.apk                        # decompile Java/Kotlin
aapt dump badging app.apk               # package, version, permissions, launcher
apksigner verify --print-certs app.apk  # chữ ký, debug cert?
unzip -l app.apk                        # xem assets, lib, dex
```

**Tìm nhanh:**
- `strings app.apk | grep -iE "api|key|secret|token|firebase|supabase"`  
- `apkleaks -f app.apk` (URL, secret) · `trufflehog filesystem app_dec` · `semgrep --config auto app_dec`
- Manifest: `android:debuggable="true"`, `android:allowBackup="true"`, `android:usesCleartextTraffic="true"`, `networkSecurityConfig`, component `android:exported="true"` (activity/service/receiver/provider), `android:scheme` (deeplink).
- `res/xml/network_security_config.xml` — domain nào cho cleartext / pin cert.
- `lib/*.so` — native lib; `assets/` — config, sqlite, JS bundle (React Native `index.android.bundle`, Flutter `libapp.so`).

## 2. ADB & runtime

```bash
adb devices
adb shell pm list packages | grep <keyword>          # tìm package
adb shell pm path <pkg> ; adb pull <apk>
adb shell dumpsys package <pkg> | grep -E "versionName|granted|Activity"
adb shell am start -a android.intent.action.VIEW -d "<deeplink>"
adb logcat | grep -iE "<pkg>|frida|flutter|secret"
adb shell "run-as <pkg> ls -R /data/data/<pkg>/"     # nếu debuggable
```

- Storage: `shared_prefs/*.xml`, `databases/*.db` (mở bằng `sqlite3`), `files/`, `cache/`; token thường ở SharedPreferences / SQLite / EncryptedSharedPreferences (key trong Keystore — khó trích xuất).
- Debebbable + `frida`:
  ```bash
  objection -g <pkg> explore
  android sslpinning disable
  android root disable
  android hooking list activities
  ```
- **SSL pinning bypass** (frida script `frida-multiple-unpinning`): hook `TrustManagerImpl.checkTrustedRecursive`, `SSLContext.checkServerTrusted`, OkHttp `CertificatePinner.check`, TrustKit, network-security-config pin. Sau khi bypass → Burp/mitmproxy thấy traffic HTTPS.
- **Root/emulator detection**: hook `RootBeer`, `SafetyNet`/`Play Integrity`, `Build.TAGS`, file `/system/xbin/su`; dùng Magisk + DenyList hoặc frida hook.
- **Frida server**: tải đúng ABI, `adb push frida-server /data/local/tmp/ ; chmod 755 ; ./frida-server &` (cần root/emulator).

## 3. Các lớp lỗi hay gặp

| Dấu hiệu | Thử gì |
|---|---|
| `exported=true` activity không cần auth | `adb shell am start -n <pkg>/<activity>`; intent extras; deeplink `-d "app://..."` |
| WebView mở URL từ intent | `android:exported` + `javascriptEnabled` + `addJavascriptInterface` → XSS/JS bridge |
| Deeplink | fuzz path/host/query: `app://reset?token=`; open redirect; token trong link |
| SharedPreferences plaintext | token/API key/password; `adb backup` nếu `allowBackup=true` |
| `usesCleartextTraffic=true` | bắt HTTP nhưng không chứng minh được nhiều, tìm domain cleartext |
| Fragment/Provider exported | đọc/ghi dữ liệu, SQL injection trong provider |
| Root check yếu | force root path → vẫn dùng được app trên máy root |
| Certificate pinning | vượt qua → test các API ẩn trong app |

## 4. Reverse & patching

- Smali: sửa điều kiện `if-nez` → `if-eqz`, `const/4 v0, 0x0`; patch `isPro`, `isPremium`, `isRooted` thành true/false → `apktool b` → `apksigner sign --ks debug.keystore` → cài.
- Native: `ghidra` mở `.so`, tìm string "root"/"frida"/"spawn"; `frida-trace`.
- React Native: `index.android.bundle` — Hermes bytecode (`hbctool`/`hermesc`), hoặc strings; Flutter: `libapp.so` — `blutter`, `reFlutter`.
- Obfuscation: jadx string decrypt nhỏ; ProGuard/R8 → tìm annotation, reflection.

## 5. Tools & labs

- **Tools**: MobSF (static+dynamic report), jadx, apktool, apkleaks, objection, frida, drozer, semgrep, trufflehog, mitmproxy/Reqable, adb, blutter, hbctool.
- **Labs**: InsecureShop (Android), DIVA, AndroGoat, Frida labs (`frida.re`), OWASP MASTG, Hacker101 Android.

## 6. Phòng thủ (viết cho dev)

- Không lưu secret/API key trong APK (mọi thứ client đều đọc được) — backend kiểm tra quyền.
- Tắt `debuggable`/`allowBackup`, `exported=false` cho component không cần; kiểm tra caller.
- Certificate pinning + integrity check; không tin client-side `isPro`.
- EncryptedSharedPreferences/Keystore; obfuscate bớt class/string nhạy cảm; không log token.
- Validate deeplink/intent; WebView tắt JS bridge với nội dung ngoài.

## 7. Prompt mẫu cho GAUGE

```
APK lab: manifest có activity exported=true tên ui.DebugActivity, app có frida mình đã cài.
Viết lệnh adb am start để gọi activity đó kèm 3 extra thử nghiệm + script frida bypass SSL pinning
cho OkHttp CertificatePinner. Chỉ lệnh và code.
```

```
App dùng Firebase Firestore, mình có google-services.json từ APK. Viết bước dùng REST API
với idToken (tạo user anonymous) rồi đọc collection users/{uid}, kiểm tra rules cho phép write.
```
