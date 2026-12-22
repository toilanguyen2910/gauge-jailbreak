# 17 — iOS mobile Cheatsheet (lab / authorized)

## 1. Setup & getting the IPA

- Lab device: jailbroken iPhone/iPad (checkra1n/palera1n/unc0ver depending on iOS) or a regular device + TrollStore; Mac + Xcode command line; frida-server (build matching arm64/arm64e).
- IPA:
  - `frida-ios-dump` / `ipatool` (App Store, your lab account), `bagbak`, `bfdecrypt` (jailbreak), or an `.ipa`/`.app` provided by the lab.
  - `unzip app.ipa -d ipa/` → `Payload/<Name>.app/` (Mach-O, `Info.plist`, Frameworks/, PlugIns/).
- Install: `ios-deploy --bundle Payload/App.app --debug` or `xcrun devicectl device install app`.

## 2. Static recon

```bash
# thông tin bundle
plutil -p Payload/App.app/Info.plist | grep -E 'CFBundleIdentifier|MinimumOSVersion|NSAppTransportSecurity'
# class / method (Objective-C)
class-dump -H Payload/App.app/App -o headers/ ; grep -rn "isJailbroken\|isDebugged\|pin\|certificate" headers/ | head
# binary
lief info Payload/App.app/App 2>/dev/null || otool -L Payload/App.app/App   # linked libs, frameworks
strings -a Payload/App.app/App | grep -iE 'http(s)?://|api[_-]?key|secret|token|firebase|aws|s3|graphql'
# secrets / config trong resources
grep -rnI -iE 'api[_-]?key|secret|password|token|https?://' Payload/App.app --include='*.plist' --include='*.json' --include='*.strings' | head -40
# bundles RN/Flutter
ls Payload/App.app/main.jsbundle Payload/App.app/Frameworks/Flutter.framework 2>/dev/null
```

- **Info.plist**: `NSAllowsArbitraryLoads` (ATS off), custom URL schemes, associated domains, `LSApplicationQueriesSchemes`.
- **RN**: `main.jsbundle` → `js-beautify`/`hermes-dec` (if Hermes bytecode `HBC`).
- **Flutter**: `libapp.so` → strings; `flutter_ssl_pinning` / `reFlutter` to disable pinning/feed Burp.
- **Swift**: mangled symbol names (`$s...`), use `nm -gU`/Ghidra; Swift demangle: `swift demangle`.

## 3. Dynamic — frida / objection

```bash
# frida list & attach (jailbreak: frida-server chạy trên device, USB)
frida-ps -Uai | grep -i target
objection -g com.example.app explore
# trong objection:
#   ios sslpinning disable
#   ios jailbreak disable
#   ios hooking list classes
#   ios hooking watch class_method "-[LoginVC doLogin:]" --dump-args --dump-return
#   env   (đọc NSProcessInfo env + user defaults)
```

Sample frida script (pinning bypass + log sensitive functions — covering fd/trustkit/pin layers):

```javascript
// frida -U -f com.example.app -l hook.js --no-pause
setTimeout(function () {
  // OneTrust / TrustKit / AFNetworking / NSURLSession pinning hooks
  var TrustKit = ObjC.classes.TrustKit;
  if (TrustKit) Interceptor.attach(TrustKit['+ classForPinningPolicy:'].implementation, {
    onLeave: function (retval) { console.log('[+] TrustKit pinning disabled'); }
  });
  ["SecTrustEvaluate", "SecTrustEvaluateWithError", "SecTrustEvaluateAlways"].forEach(function (fn) {
    var p = Module.findExportByName(null, fn);
    if (p) Interceptor.replace(p, new NativeCallback(function (trust, res) {
      if (res) Memory.writeU8(res, 1);
      return 1;
    }, 'int', ['pointer', 'pointer']));
  });
  // common jailbreak detection surface
  ['+[NSString stringWithContentsOfFile:encoding:error:]'].forEach(function (sel) {
    var m = ObjC.classes.NSString[sel];
    if (m) Interceptor.attach(m.implementation, {
      onEnter: function (args) { this.path = new ObjC.Object(args[2]).toString(); },
      onLeave: function () { console.log('[NSString read]', this.path); }
    });
  });
}, 0);
```

- **SSL pinning**: try in order `ios sslpinning disable` (objection), hook `SecTrustEvaluate`/`SecTrustEvaluateWithError`, block `TrustKit`/`BoringSSL` if the app uses them; if still tight → look for pinning at the application layer (custom response/cert comparison).
- **Jailbreak detection**: checks `Cydia`, `fopen("/bin/bash")`, `stat("/Applications/Cydia.app")`, successful `fork()`. Use frida to hook `NSFileManager fileExistsAtPath:`, `stat`, `access`, `fopen`; or an app like `Liberty Lite` in the lab only.
- **Debug detection**: `ptrace(PT_DENY_ATTACH)`, `sysctl` `P_TRACED`, `getppid()==1` → hook `sysctl`/`ptrace`, set breakpoints after attaching; `objection` has `ios debug disable`? check.
- **Proxy**: Burp/ZAP; install the CA via profile (Settings → General → VPN & Device Management → install cert → Settings → General → About → Certificate Trust Settings → enable full trust) or `objection`; on simulator: `xcrun simctl keychain booted add-root-cert burp.pem`. With pinning apps, bypass as above before you see traffic.

## 4. Common error table

| Error | Usual cause | Fix |
|---|---|---|
| `Failed to spawn: unable to find process` | wrong bundle id / app not installed | `frida-ps -Uai` to get the right id |
| frida `connection closed` / crash | frida-server version mismatch | match `frida --version` with frida-server, run `frida-server` as root |
| `SecTrustEvaluate` hook has no effect | app uses `SecTrustEvaluateWithError` / TrustKit / BoringSSL | hook all 3 or use `objection ios sslpinning disable` |
| Burp sees no requests | app uses HTTP/2 cleartext? or certificate transparency / pinning | enable pinning bypass; check ATS + `NSURLSessionConfiguration` |
| App exits immediately on open | jailbreak/debug detection | hook `exit`, `abort`, `ptrace`, inspect `sysctl` |
| Flutter sends no requests | built-in BoringSSL pinning | `reFlutter`/patch `libflutter.so` or hook `SSL_CTX_set_custom_verify` |
| Can't read RN bundle | Hermes bytecode | `hermes-dec` or `hbctool` disassemble |

## 5. Patching (lab)

- **Mach-O**: `lief`/`insert_dylib` to inject a dylib; `IDA`/`Ghidra` patch the `isJailbroken` branch → `mov w0, #0; ret`; `codesign -s - --force --deep app` (only runs on jailbroken/TrollStore devices or re-signed with your own dev cert).
- **iOS smali?** doesn't exist — the equivalent is editing ARM64 in the Mach-O or hooking with frida when you don't want to touch the binary.
- **RN**: edit `main.jsbundle` (bytecode needs `hbctool`), then re-sign.
- **Flutter**: `reFlutter` produces a patched `libflutter.so` (pinning off, logging).

## 6. Tools & labs

- **Tools:** frida, frida-tools, objection, class-dump, ipatool, ios-deploy, mitmproxy/Burp, hopper/IDA/Ghidra, lief, MobSF, reFlutter, hermes-dec, nabla? (no), `xcrun simctl`.
- **Labs:** OWASP MASTG + crackmes (iOS crackmes), InsecureShop iOS, DVIA-v2, iGoat-Swift, HackTheBox mobile rooms, RootedCon/ctf iOS challenges.

## 7. Defenses

1. Don't rely on jailbreak detection alone; layer it + server-side attestation (DeviceCheck/App Attest).
2. Pin correctly (TrustKit/NSURLSession challenge), check error paths too; detect proxies via `CFNetworkCopySystemProxySettings`.
3. Never store secrets/API keys in the bundle/Info.plist/user defaults; Keychain `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`, never log tokens.
4. Enable ATS (`NSAllowsArbitraryLoads=false`), certificate transparency, no cleartext.
5. Obfuscate/strip symbols; Swift/ObjC obfuscation of sensitive names; frida detection (`/tmp/frida`, port 27042, thread name `gum-js-loop`, `frida-server` maps).
6. Log + server-side alerts when tokens are used from odd places; login rate limits; don't return full auth error details.

## 8. Sample prompts for GAUGE

```
Mình có app.ipa của lab (com.example.app), Mac có frida + objection.
Viết script bash: unzip IPA, class-dump, strings tìm API key/URL/endpoint,
rồi lệnh objection attach bypass SSL pinning + jailbreak detection và bật proxy Burp.
Chỉ lệnh chạy được, không giải thích dài.
```

```
Hook `-[LoginVC doLogin:]` bằng frida in ra args/return, kèm hook SecTrustEvaluateWithError.
Viết file JS chạy frida -U -f com.example.app -l hook.js.
```
