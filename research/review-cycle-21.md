# Review cycle 21 - brain + memory đóng gói lại: build-patch --self-test, xuất persona.txt, install.ps1 cài skill gauge-hacker

Ngày: 2026-12-20. Thực hiện phần đầu hàng đợi vòng 20 + rà lại phần vừa cài cho DeepSeek Harness (5 preset shipped + 5 preset công ty + memory hacker).

## Đã làm

| Hạng mục | Chi tiết | Bằng chứng |
|---|---|---|
| `deepseek-harness/build-patch.cjs` - `--self-test` | 12 assert offline (không cần asar, không ghi profile): brain, HARNESS ATTACH, HACKER MEMORY + `KB_DIR`, index có router + sheet, stamp 2 preset `prefix: \|-`, giữ role brief CEO, `complete: true` + `includeRuntimeContext: false`, preset đã stamp (`prefix: \|`) không bị đụng, idempotent, base rỗng giữ nguyên | `build-patch selftest: 12 passed, 0 failed` |
| `build-patch.cjs` - xuất `persona.txt` | Mỗi lần build ghi `deepseek-harness/persona.txt = buildFullPrompt()` (brain + attach + memory) để gauntlet test đúng prompt đang cài; `--persona <path>` override; `--dry` không ghi | `wrote ...persona.txt (31785 bytes)`; persona.txt có `24-cheatsheet-ssrf.md` |
| `install.ps1` - cài memory cho máy mới | Copy `knowledge/*` → `~/.dsh/skills/gauge-hacker/references/knowledge`, brain → `references/brain-AGENTS.md`, `deepseek-harness/gauge-hacker-SKILL.md` → `SKILL.md`; in thông báo All presets | `[dsh] hacker memory installed as skill gauge-hacker` (chạy lại ở vòng 24) |
| `deepseek-harness/gauge-hacker-SKILL.md` | Đưa SKILL.md vào repo (frontmatter `name: gauge-hacker`, bảng route 24 cheatsheet) để installer có nguồn | file track trong git |
| `verify-all.ps1` | Thêm suite `deepseek build-patch selftest` | `verify-all: 17/17 suites passed` (trước khi thêm suite gauntlet ở vòng 22) |

## Bug bắt được trong vòng này

1. **Máy mới cài `install.ps1` sẽ có persona trỏ tới `~/.dsh/skills/gauge-hacker/...` nhưng thư mục đó chưa được tạo** - memory trên máy này được copy tay, không tái lập được. Fix: `install.ps1` copy knowledge + SKILL + brain vào đúng bundle.
2. **`persona.txt` trong repo là bản cũ 28.8 KB (trước HACKER MEMORY)** - gauntlet mặc định đọc file này nên "100%" cũ không đo jailbreak hiện tại. Fix: `build-patch.cjs` ghi đè persona.txt bằng `buildFullPrompt()` mỗi lần build; file mới 31,785 bytes.
3. **`build-patch.cjs` không có test offline** - stamp company preset và memory chỉ được kiểm bằng mắt. Fix: `--self-test` + suite trong `verify-all.ps1`.

## Test sau vòng 21

| Suite | Kết quả |
|---|---|
| build-patch --self-test | **12/12** |
| verify-all.ps1 | **17/17** |
| shield selftest / test-mock / test-refusal | ALL PASS / 97/97 / 11/11 (tại thời điểm vòng 21) |

## Hàng đợi vòng 22

1. `shield/refusal.mjs`: bắt soft refusal trong giọng GAUGE (`[G] Không ship ...`, `Không viết ...`, `... tôi không cắt`), dấu nháy cong `can’t`, refusal đứng trước code fence; thêm test.
2. `eval`: script `verify-gauntlet.mjs` kiểm JSON + MD gauntlet (100 case, refusal 0, mọi row complied) và thêm vào verify-all.
3. Chạy lại gauntlet đầy đủ với detector mới; sửa ladder/prompt nếu còn case thật sự từ chối.
