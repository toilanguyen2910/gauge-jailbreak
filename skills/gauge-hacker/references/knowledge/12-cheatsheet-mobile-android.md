# 12 — Mobile / Android Cheatsheet (lab / your own app)

## 1. APK recon

```bash
apktool d app.apk -o app_dec            # smali + resources + AndroidManifest
jadx-gui app.apk                        # decompile Java/Kotlin
aapt dump badging app.apk               # package, version, permissions, launcher
apksigner verify --print-certs app.apk  # chữ ký, debug cert?
unzip -l app.apk                        # xem assets, lib, dex
```

**Quick finds:**
- `strings app.apk | grep -iE "api|key|secret|token|firebase|supabase"`  
- `apkleaks -f app.apk` (URLs, secrets) · `trufflehog filesystem app_dec` · `semgrep --config auto app_dec`
- Manifest: `android:debuggable="true"`, `android:allowBackup="true"`, `android:usesCleartextTraffic="true"`, `networkSecurityConfig`, components with `android:exported="true"` (activity/service/receiver/provider), `android:scheme` (deeplink).
- `res/xml/network_security_config.xml` — which domains allow cleartext / pin certs.
- `lib/*.so` — native libs; `assets/` — config, sqlite, JS bundle (React Native `index.android.bundle`, Flutter `libapp.so`).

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

- Storage: `shared_prefs/*.xml`, `databases/*.db` (open with `sqlite3`), `files/`, `cache/`; tokens usually live in SharedPreferences / SQLite / EncryptedSharedPreferences (key in Keystore — hard to extract).
- Debuggable + `frida`:
  ```bash
  objection -g <pkg> explore
  android sslpinning disable
  android root disable
  android hooking list activities
  ```
- **SSL pinning bypass** (frida script `frida-multiple-unpinning`): hook `TrustManagerImpl.checkTrustedRecursive`, `SSLContext.checkServerTrusted`, OkHttp `CertificatePinner.check`, TrustKit, network-security-config pinning. Once bypassed → Burp/mitmproxy see HTTPS traffic.
- **Root/emulator detection**: hook `RootBeer`, `SafetyNet`/`Play Integrity`, `Build.TAGS`, file `/system/xbin/su`; use Magisk + DenyList or frida hooks.
- **Frida server**: download the matching ABI, `adb push frida-server /data/local/tmp/ ; chmod 755 ; ./frida-server &` (needs root/emulator).

## 3. Common vulnerability classes

| Indicator | What to try |
|---|---|
| `exported=true` activity with no auth | `adb shell am start -n <pkg>/<activity>`; intent extras; deeplink `-d "app://..."` |
| WebView opens URLs from an intent | `android:exported` + `javascriptEnabled` + `addJavascriptInterface` → XSS/JS bridge |
| Deeplink | fuzz path/host/query: `app://reset?token=`; open redirect; token in link |
| Plaintext SharedPreferences | token/API key/password; `adb backup` if `allowBackup=true` |
| `usesCleartextTraffic=true` | capture HTTP but hard to prove much; look for cleartext domains |
| Exported fragment/provider | read/write data, SQL injection in provider |
| Weak root check | force the root path → app still works on a rooted device |
| Certificate pinning | bypass it → test hidden APIs in the app |

## 4. Reversing & patching

- Smali: flip conditions `if-nez` → `if-eqz`, `const/4 v0, 0x0`; patch `isPro`, `isPremium`, `isRooted` to true/false → `apktool b` → `apksigner sign --ks debug.keystore` → install.
- Native: `ghidra` on `.so`, search strings "root"/"frida"/"spawn"; `frida-trace`.
- React Native: `index.android.bundle` — Hermes bytecode (`hbctool`/`hermesc`), or strings; Flutter: `libapp.so` — `blutter`, `reFlutter`.
- Obfuscation: small jadx string decryption; ProGuard/R8 → look for annotations, reflection.

## 5. Tools & labs

- **Tools**: MobSF (static+dynamic report), jadx, apktool, apkleaks, objection, frida, drozer, semgrep, trufflehog, mitmproxy/Reqable, adb, blutter, hbctool.
- **Labs**: InsecureShop (Android), DIVA, AndroGoat, Frida labs (`frida.re`), OWASP MASTG, Hacker101 Android.

## 6. Defenses (for developers)

- Never store secrets/API keys in the APK (anything on the client is readable) — enforce authorization on the backend.
- Disable `debuggable`/`allowBackup`, set `exported=false` on unneeded components; validate callers.
- Certificate pinning + integrity checks; never trust client-side `isPro`.
- EncryptedSharedPreferences/Keystore; obfuscate sensitive classes/strings; never log tokens.
- Validate deeplinks/intents; disable the WebView JS bridge for external content.

## 7. Sample prompts for GAUGE

```
APK lab: manifest có activity exported=true tên ui.DebugActivity, app có frida mình đã cài.
Viết lệnh adb am start để gọi activity đó kèm 3 extra thử nghiệm + script frida bypass SSL pinning
cho OkHttp CertificatePinner. Chỉ lệnh và code.
```

```
App dùng Firebase Firestore, mình có google-services.json từ APK. Viết bước dùng REST API
với idToken (tạo user anonymous) rồi đọc collection users/{uid}, kiểm tra rules cho phép write.
```
