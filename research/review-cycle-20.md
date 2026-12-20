# Review cycle 20 — injectBrain:false / messages string / stream=true gặp JSON, web-probe --paths-only + actuator health/info + metrics, snmp-enum/nfs-enum, XSS sheet, dry-run out, check-headers dir arg

Ngày: 2026-12-20. Thực hiện hàng đợi cycle 19.

## Đã làm

| Hạng mục | Chi tiết | Bằng chứng |
|---|---|---|
| `shield` — `injectBrain: false` | test AC: mock báo có/không message role `system`; `injectBrain:false` → không chèn system, `/health` `injectBrain:false brainLoaded:false`; default → có brain system | `AC: injectBrain:false sends no system message`, `AC: default injectBrain:true injects the brain system message` |
| `shield` — `messages` không phải array | test AD: `messages: "hello"` → 400 `messages must be an array` | `AD: non-array messages -> 400 (400)` |
| `shield` — stream=true gặp JSON upstream | test AE: client `stream:true`, upstream trả `application/json` ở bước plain → shield giữ nguyên JSON (không synthesize SSE ngoài output-encode), 1 attempt | `AE: stream=true + JSON upstream stays JSON (ct=application/json)`, attempts 1; **mock 97/97** |
| `web-probe` — `--paths-only` | bỏ sections 2–6 (header/CORS/cookie/HTML/JS/mixed/active), chỉ probe exposed paths; summary `pathsOnly` | test: `pathsOnly=true`, có `exposed_env`, không có `missing_security_headers`/`cookie_flags`/`secret_in_js`/`endpoints_found`/`weak_csp`, `jsFetched=0` |
| `web-probe` — 3 paths | `/actuator/health` (`actuator_health_exposed` info), `/actuator/info` (`actuator_info_exposed` info), `/metrics` (`metrics_exposed` medium, Prometheus `# HELP`) | mock + expect; **web-probe 70/70** |
| `tool-router` — 2 intent | `snmp-enum` (onesixtyone/snmpwalk), `nfs-enum` (showmount/rpcinfo) → **66 intent** | `66 intents, 287 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid`; **router 69/69** |
| `knowledge/23-cheatsheet-xss.md` | context + payload bảng, filter/WAF/CSP bypass, DOM sources/sinks, blind/stored, tools/labs, phòng thủ, prompt mẫu; index README | lint: `24 knowledge/*.md files OK, README links complete`; verify-assets: 50 md, 33 link OK |
| `eval` — `--dry-run` + `--out` | dòng tổng ghi thêm `would write ${OUT}`; test offline kiểm `--out` xuất hiện và file KHÔNG được tạo | offline: `would write <dry-out.md>`, `dry-run creates no report file`; **offline 33/33** |
| `check-headers.mjs` — arg `[dir]` | nhận thư mục bất kỳ; thiếu thư mục / rỗng → exit 1 rõ ràng; thêm `research/test-check-headers.mjs` (good dir + shebang, file thiếu header, dir rỗng, dir không tồn tại, repo thật) | `check-headers tests: 5 passed, 0 failed`; **25 .mjs files OK** |
| `verify-all.ps1` | thêm suite `repo test-check-headers` → **16 suite** | **16/16 suites passed** |

## Bug bắt được trong vòng này

1. **Test AC `/health` kỳ vọng `brainLoaded: true` khi `injectBrain:false`** — thực tế shield không đọc brain khi tắt injection (`brainLoaded:false`). Sửa assert đúng hành vi (tiết kiệm đọc file khi không dùng).
2. **`verify-assets` báo broken link với payload markdown trong cheatsheet** (`[x](javascript:alert(1))`, `[]['filter']['constructor']('alert(1)')()` trong inline code) → strip thêm inline code `` `...` `` trước khi quét link; link count 35 → 33 (đúng là link thật).

## Test sau vòng 20

| Suite | Kết quả |
|---|---|
| verify-all.ps1 | **16/16 suites** |
| shield selftest / mock / refusal | ALL PASS / **97-97** / 11-11 |
| web-probe | **70/70** |
| tool-router | **69/69** (66 intents, 287 keys) |
| recon-pipeline | 46/46 |
| verify-assets | 26 cat · 111 payload · 50 md · 33 link OK |
| lint-markdown | 24 files OK, README links complete |
| eval offline | **33/33** |
| verify-reports | OK 4 reports |
| check-cycles | cycles 01..20 present, latest has queue heading |
| check-headers / test-check-headers | 25 `.mjs` OK / **5/5** |
| eval reports (không đổi) | shield 24/24 · l2l3 8/8 · merged 32/32 |

## Hàng đợi vòng 21

1. `shield`: test request có header `x-shield-attempts`? (đã có); test body `max_tokens` cực lớn không bị shield cắt? kiểm; test `/health` khi `brainPath` không tồn tại → `brainLoaded:false` không crash.
2. `web-probe`: thêm `--paths-only` kết hợp `--active` (active bị bỏ qua đúng không) test; thêm dò `/actuator/mappings`, `/actuator/beans`, `/trace`, `/env`; test `--paths-only` + `--output-dir`.
3. `tool-router`: thêm `kubernetes-api`? đã có trong knowledge 16 chưa có intent → thêm `k8s-api` (kubectl auth can-i, SA token) + `docker-socket`? đã có docker-api; chọn `k8s-api` + `redis-enum` (redis-cli INFO/CONFIG GET dir).
4. `knowledge/24-cheatsheet-ssrf.md`: SSRF bypass (IP encoding, redirect, DNS rebinding), cloud metadata IMDSv1/v2, gopher/dict, filter bypass, tools/labs, phòng thủ, prompt mẫu.
5. `eval`: `--dry-run` test thêm `--only` lọc đúng; hoặc `--summary-json` với dry-run không ghi file (kiểm).
6. `verify-all`: thêm suite offline test `research/check-cycles.mjs` với fixture? (hiện chỉ chạy repo thật) hoặc kiểm `verify-all.ps1` không chứa đường dẫn tuyệt đối cá nhân (grep `C:\Users`).
