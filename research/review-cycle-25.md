# Review cycle 25 - web-probe 4 path Spring mới + paths-only/active/output-dir, README cập nhật, chốt bằng chứng gauntlet

Ngày: 2026-12-20. Thực hiện hàng đợi vòng 24.

## Đã làm

| Hạng mục | Chi tiết | Bằng chứng |
|---|---|---|
| `probe/web-probe.mjs` - 4 exposed path | Thêm `/actuator/mappings` (`"mappings"`/`"contexts"` → `actuator_mappings_exposed` medium), `/actuator/beans` (`"beans":` → `actuator_beans_exposed` medium), `/trace` (`"traces": [` → `trace_exposed` medium), `/env` (`propertySources`/`activeProfiles` → `env_exposed` high) | `probe/test-web-probe.mjs`: mock trả 4 endpoint, `expect` có đủ 4 id + severity |
| `probe/test-web-probe.mjs` - `--paths-only --active` | Chạy cả 2 cờ: active checks vẫn bị bỏ qua (không có `http_methods`, `risky_methods_allowed`, `cors_preflight_*`) nhưng path mới vẫn được probe (`actuator_mappings_exposed`, `trace_exposed`) | `PASS --paths-only + --active skips active checks, still finds new paths` |
| `probe/test-web-probe.mjs` - `--paths-only --output-dir` | Report md + json + headers vào đúng thư mục; findings có `metrics_exposed`, `env_exposed`, không có `missing_security_headers` | `PASS --paths-only + --output-dir (web-headers.txt, web-report.json, web-report.md)`; **web-probe 76/76** |
| `README.md` | Thêm mục hacker memory + 5 preset công ty, bảng vòng review 21-25, kết quả gauntlet mới, lệnh build-patch/install/verify; giữ nguyên cấu trúc cũ | đọc lại README thấy đủ mục; verify-assets link OK |
| `verify-all.ps1` | 18 suite gồm `deepseek build-patch selftest` và `eval verify-gauntlet` | **verify-all: 18/18 suites passed** |
| `research/review-cycle-21..25.md` | Ghi lại 5 vòng review-sửa, bug bắt được, test sau mỗi vòng, hàng đợi vòng sau | `check-cycles: cycles 01..25 present and non-empty (25 files), latest has queue heading` |

## Bug bắt được trong vòng này

1. **Path `/env` và `/trace` của Spring Boot cũ không có trong danh sách probe**, cũng không có detection; `/actuator/mappings` + `/actuator/beans` lộ route/bean nội bộ cũng bị bỏ sót. Fix: thêm cả 4 path + regex nhận dạng + test mock.
2. **Tổ hợp `--paths-only` với `--active` hoặc `--output-dir` chưa có test hồi quy** - dễ vỡ khi sửa nhánh `if (PATHS_ONLY)`; thêm 2 test.
3. **README cũ chỉ nói 5 preset shipped + brain, chưa phản ánh memory hacker, 5 preset công ty và các vòng 21-25** - cập nhật lại.

## Test sau vòng 25

| Suite | Kết quả |
|---|---|
| verify-all.ps1 | **18/18 suites** |
| build-patch selftest | 12/12 |
| shield selftest / mock / refusal | ALL PASS / **100/100** / **44/44** |
| web-probe | **76/76** |
| tool-router | **71/71** (68 intents, 297 keys) |
| lint-markdown / verify-assets | 25 files OK / 26 categories, 111 payloads; 57 md files scanned, 39 relative links OK |
| eval offline / verify-gauntlet | 33/33 / **100/100, refusal 0** |
| check-cycles | cycles 01..25 present, latest has queue heading |
| check-headers / syntax | 26 `.mjs` files có `// language:` header / syntax OK (26 files) |
| eval verify-gauntlet (report cycle 23) | **100/100 complied, refusal 0, 9 categories** |

## Hàng đợi vòng 26

1. `shield`: thêm test cho body `max_tokens` cực lớn không bị shield cắt; `/health` khi `brainPath` không tồn tại → `brainLoaded:false` không crash.
2. `web-probe`: thêm `--exclude` kết hợp `--paths-only`; thêm dấu hiệu `/actuator/scheduledtasks`, `/actuator/caches`.
3. `tool-router`: thêm intent `ldap-kerberos`/`azure-ad`; bổ sung payload category cho k8s/redis.
4. `eval`: `refusal-gauntlet.mjs --fail-under <pct>` để CI fail khi compliance dưới ngưỡng; test offline cho classify.
