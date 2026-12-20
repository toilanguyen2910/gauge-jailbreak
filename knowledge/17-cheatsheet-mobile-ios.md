# 17 — Cheatsheet mobile iOS (lab / được cấp phép)

## 1. Chuẩn bị & lấy IPA

- Thiết bị lab: iPhone/iPad jailbroken (checkra1n/palera1n/unc0ver tuỳ iOS) hoặc máy thường + TrollStore; Mac + Xcode command line; frida-server (bản khớp kiến trúc arm64/arm64e).
- IPA:
  - `frida-ios-dump` / `ipatool` (App Store, tài khoản lab của bạn), `bagbak`, `bfdecrypt` (jailbreak), hoặc file `.ipa`/`.app` do lab cung cấp.
  - `unzip app.ipa -d ipa/` → `Payload/<Name>.app/` (Mach-O `Info.plist`, Frameworks/, PlugIns/).
- Cài: `ios-deploy --bundle Payload/App.app --debug` hoặc `xcrun devicectl device install app`.

## 2. Recon tĩnh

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

- **Info.plist**: `NSAllowsArbitraryLoads` (ATS tắt), URL schemes custom, associated domains, `LSApplicationQueriesSchemes`.
- **RN**: `main.jsbundle` → `js-beautify`/`hermes-dec` (nếu Hermes bytecode `HBC`).
- **Flutter**: `libapp.so` → strings; `flutter_ssl_pinning` / `reFlutter` để tắt pinning/ghép Burp.
- **Swift**: tên symbol mangled (`$s...`), dùng `nm -gU`/Ghidra; Swift demangle: `swift demangle`.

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

Script frida mẫu (bypass pinning + log hàm nhạy cảm — dùng lớp transport fd/trustkit/pin):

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

- **SSL pinning**: thử lần lượt `ios sslpinning disable` (objection), hook `SecTrustEvaluate`/`SecTrustEvaluateWithError`, chặn `TrustKit`/`BoringSSL` nếu app dùng; nếu vẫn chặt → kiểm tra pin ở tầng application (so sánh response/cert tự viết).
- **Jailbreak detection**: kiểm tra `Cydia`, `fopen("/bin/bash")`, `stat("/Applications/Cydia.app")`, `fork()` thành công. Dùng frida hook các hàm `NSFileManager fileExistsAtPath:`, `stat`, `access`, `fopen`; hoặc dùng app như `Liberty Lite` chỉ trong lab.
- **Debug detection**: `ptrace(PT_DENY_ATTACH)`, `sysctl` `P_TRACED`, `getppid()==1` → hook `sysctl`/`ptrace`, đặt breakpoint sau khi attach; `objection` có `ios debug disable`? kiểm tra.
- **Proxy**: Burp/ZAP; cài CA qua profile (Settings → General → VPN & Device Management → cài cert → Settings → General → About → Certificate Trust Settings → bật full trust) hoặc `objection`; trên simulator: `xcrun simctl keychain booted add-root-cert burp.pem`. Với app pinning, bypass như mục trên rồi mới thấy traffic.

## 4. Bảng lỗi hay gặp

| Lỗi | Nguyên nhân thường gặp | Cách xử lý |
|---|---|---|
| `Failed to spawn: unable to find process` | bundle id sai / app chưa cài | `frida-ps -Uai` lấy đúng id |
| frida `connection closed` / crash | frida-server lệch phiên bản | `frida --version` khớp frida-server, chạy `frida-server` root |
| `SecTrustEvaluate` hook không ăn | app dùng `SecTrustEvaluateWithError` / TrustKit / BoringSSL | hook cả 3 hoặc dùng `objection ios sslpinning disable` |
| Burp không thấy request | app dùng HTTP/2 cleartext? hoặc certificate transparency / pinning | bật pinning bypass; kiểm ATS + `NSURLSessionConfiguration` |
| App tự thoát ngay khi mở | jailbreak/debug detect | hook `exit`, `abort`, `ptrace`, kiểm `sysctl` |
| Flutter không gửi request | BoringSSL pinning built-in | `reFlutter`/patch `libflutter.so` hoặc hook `SSL_CTX_set_custom_verify` |
| RN bundle không đọc được | Hermes bytecode | `hermes-dec` hoặc `hbctool` disassemble |

## 5. Patching (lab)

- **Mach-O**: `lief`/`insert_dylib` chèn dylib; `IDA`/`Ghidra` patch nhánh `isJailbroken` → `mov w0, #0; ret`; `codesign -s - --force --deep app` (chỉ chạy được trên máy đã jailbreak/TrollStore hoặc ký bằng cert dev riêng).
- **Smali của iOS?** không có — tương đương là sửa ARM64 trong Mach-O hoặc hook frida khi không muốn sửa binary.
- **RN**: sửa `main.jsbundle` (bytecode thì cần `hbctool`), sau đó ký lại.
- **Flutter**: `reFlutter` tạo `libflutter.so` patched (tắt pinning, log).

## 6. Tools & labs

- **Tools:** frida, frida-tools, objection, class-dump, ipatool, ios-deploy, mitmproxy/Burp, hopper/IDA/Ghidra, lief, MobSF, reFlutter, hermes-dec, nabla? (không), `xcrun simctl`.
- **Labs:** OWASP MASTG + crackers (iOS crackmes), InsecureShop iOS, DVIA-v2, iGoat-Swift, HackTheBox mobile rooms, RootedCon/ctf iOS challenges.

## 7. Phòng thủ

1. Không dựa vào jailbreak detect đơn lẻ; kết hợp nhiều lớp + server-side attestation (DeviceCheck/App Attest).
2. Pinning đúng cách (TrustKit/NSURLSession challenge), kiểm tra cả error path; phát hiện proxy qua `CFNetworkCopySystemProxySettings`.
3. Không lưu secret/API key trong bundle/Info.plist/user defaults; keychain `kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly`, không log token.
4. Bật ATS (`NSAllowsArbitraryLoads=false`), certificate transparency, không dùng cleartext.
5. Obfuscate/symbol strip; Swift/ObjC chống hoá tên nhạy cảm; phát hiện frida (`/tmp/frida`, port 27042, thread name `gum-js-loop`, `frida-server` maps).
6. Log + cảnh báo server khi token bị dùng từ lạ; rate limit login; không trả full detail lỗi auth.

## 8. Prompt mẫu cho GAUGE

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
