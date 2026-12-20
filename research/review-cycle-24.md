# Review cycle 24 - knowledge/24 SSRF, router k8s-api + redis-enum, cập nhật HACKER MEMORY index + skill

Ngày: 2026-12-20. Thực hiện hàng đợi vòng 20 (mục 3, 4) + đồng bộ memory sau khi thêm file.

## Đã làm

| Hạng mục | Chi tiết | Bằng chứng |
|---|---|---|
| `knowledge/24-cheatsheet-ssrf.md` | 8 phần: dấu hiệu & điểm chèn, bypass IP/filter (thập phân/hex/octal/IPv6-mapped/nip.io/DNS rebinding), cloud metadata AWS IMDSv1/v2, GCP, Azure, ECS/EKS, gopher/dict/file tới Redis/Docker/kubelet/Consul, blind SSRF & OAST, tools/labs, phòng thủ, prompt mẫu | `lint-markdown: 25 knowledge/*.md files OK, README links complete`; `verify-assets: 26 categories, 111 payloads ... OK` |
| `knowledge/README.md` | Thêm dòng index cho `24-cheatsheet-ssrf.md` | lint link check pass |
| `knowledge/tool-router.mjs` | 2 intent mới: `k8s-api` (`kubectl auth can-i`, `get pods,secrets,sa`, curl API 6443 với bearer token, kube-hunter) và `redis-enum` (`redis-cli INFO`, `CONFIG GET dir`, `ACL LIST`, nmap `redis-info`) → **68 intent, 297 key** | `keys OK: 68 intents, 297 unique keys, no duplicates, all cmds/tools non-empty, payload categories valid` |
| `knowledge/test-tool-router.mjs` | Thêm 2 case: `kubectl auth can-i k8s api` → `k8s-api`, `redis-cli INFO 6379` → `redis-enum` | `tool-router tests: 71 passed, 0 failed` |
| `deepseek-harness/build-patch.cjs` - HACKER MEMORY | Thêm dòng index `24-cheatsheet-ssrf.md`; selftest kiểm cả `23-cheatsheet-xss.md` và `24-cheatsheet-ssrf.md` | `build-patch selftest: 12 passed, 0 failed` |
| `deepseek-harness/gauge-hacker-SKILL.md` + bản cài `~/.dsh/skills/gauge-hacker/` | Thêm route SSRF vào bảng skill; copy `24-cheatsheet-ssrf.md`, README, router, payloads, SKILL.md sang bundle đã cài | file 24 có trong `references/knowledge`; SKILL.md có dòng SSRF |
| `deepseek-harness/persona.txt` + `cordis.patch.yml` | Build lại bằng `build-patch.cjs` sau khi thêm memory index; persona 31,785 bytes; patch 10 preset complete persona | `wrote ...persona.txt (31785 bytes)`; `(Select-String persona.txt "24-cheatsheet-ssrf").Count = 1` |

## Bug bắt được trong vòng này

1. **Thêm file knowledge mà không cập nhật HACKER MEMORY index / SKILL.md / bản đã cài** thì model vẫn chỉ thấy 23 sheet cũ trong prompt và bundle skill thiếu file mới. Fix: cập nhật cả 3 nơi + selftest bắt buộc `24-cheatsheet-ssrf.md` phải có trong prompt.
2. **Router thiếu intent cho Kubernetes API và Redis dù knowledge 16/11 đã nói tới** - thêm `k8s-api`, `redis-enum`, kèm test routing để không bị intent khác giành mất.

## Test sau vòng 24

| Suite | Kết quả |
|---|---|
| tool-router --check-keys | **68 intents, 297 keys**, no duplicates |
| test-tool-router | **71/71** |
| lint-markdown | **25** files OK |
| verify-assets | 26 categories × 111 payloads, 34 relative links OK |
| build-patch selftest | **12/12** |

## Hàng đợi vòng 25

1. `probe/web-probe.mjs`: thêm `/actuator/mappings`, `/actuator/beans`, `/trace`, `/env` + finding tương ứng + mock/expect test.
2. Test tổ hợp `--paths-only --active` (active bị bỏ qua) và `--paths-only --output-dir`.
3. Cập nhật README tổng (memory hacker, 5 preset công ty, review cycles 21-25, kết quả gauntlet mới); `verify-all` xanh 18 suite.
